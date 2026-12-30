/**
 * Socket.IO real-time sync handler between /control, /voice, /remote, and /display.
 * Now includes automatic spoken Telugu/English Bible verse text detection!
 */
import { roomManager, normalizeRoomCode } from './roomManager.js';
import { bibleStore } from './bibleStore.js';
import { parseVoiceInput } from '../../shared/parser.js';

export function attachSocketHandlers(io) {
  io.on('connection', (socket) => {
    let activeRoom = null;
    let activeRole = 'control';

    const broadcastState = (roomCode) => {
      const state = roomManager.getPublicState(roomCode);
      io.to(roomCode).emit('room:state', state);
      return state;
    };

    socket.on('room:join', ({ roomCode, role = 'control' } = {}, ack) => {
      const code = normalizeRoomCode(roomCode);
      if (activeRoom && activeRoom !== code) {
        socket.leave(activeRoom);
        roomManager.removeClient(activeRoom, socket.id);
        broadcastState(activeRoom);
      }

      activeRoom = code;
      activeRole = role;
      socket.join(code);
      const state = roomManager.addClient(code, socket.id, role);
      io.to(code).emit('room:state', state);
      if (typeof ack === 'function') ack({ ok: true, state });
    });

    socket.on('verse:set', (versePayload) => {
      if (!activeRoom || !versePayload) return;
      let canonical = versePayload;
      if (versePayload.reference?.bookId && versePayload.reference?.chapter) {
        const refreshed = bibleStore.getVersePayload(
          versePayload.reference.bookId,
          versePayload.reference.chapter,
          versePayload.reference.verseStart || 1,
          versePayload.reference.verseEnd || versePayload.reference.verseStart || 1
        );
        if (refreshed) canonical = refreshed;
      }
      roomManager.setVerse(activeRoom, canonical);
      broadcastState(activeRoom);
    });

    socket.on('verse:step', ({ delta = 1 } = {}) => {
      if (!activeRoom) return;
      const room = roomManager.getOrCreate(activeRoom);
      const nextVerse = bibleStore.stepVerse(room.verse?.reference || null, delta >= 0 ? 1 : -1);
      if (nextVerse) {
        roomManager.setVerse(activeRoom, nextVerse);
        broadcastState(activeRoom);
      }
    });

    socket.on('display:clear', ({ cleared = true } = {}) => {
      if (!activeRoom) return;
      roomManager.setCleared(activeRoom, cleared);
      broadcastState(activeRoom);
    });

    socket.on('display:mode', ({ mode } = {}) => {
      if (!activeRoom || !mode) return;
      roomManager.setDisplayMode(activeRoom, mode);
      broadcastState(activeRoom);
    });

    socket.on('theme:update', (patch = {}) => {
      if (!activeRoom) return;
      roomManager.updateTheme(activeRoom, patch);
      broadcastState(activeRoom);
    });

    socket.on('fav:toggle', (versePayload) => {
      if (!activeRoom || !versePayload) return;
      roomManager.toggleFavourite(activeRoom, versePayload);
      broadcastState(activeRoom);
    });

    socket.on('history:clear', () => {
      if (!activeRoom) return;
      roomManager.clearHistory(activeRoom);
      broadcastState(activeRoom);
    });

    /**
     * Handles voice utterances from /control, /voice, or /remote:
     *  1. Navigation commands ("next verse", "తర్వాత వచనం", "clear")
     *  2. Explicit references ("John 3 16", "యోహాను 3 16")
     *  3. Automatic spoken verse text matching ("యెహోవా నా కాపరి నాకు లేమి కలుగదు")
     * On low confidence or invalid reference: shows suggestions/alternatives and leaves /display unchanged.
     */
    socket.on('voice:utterance', ({ transcript, confidence = 1, source = activeRole, language = 'auto' } = {}, ack) => {
      if (!activeRoom) {
        if (typeof ack === 'function') ack({ ok: false, error: 'Not joined to a room' });
        return;
      }

      const parsed = parseVoiceInput(transcript, {
        speechConfidence: typeof confidence === 'number' ? confidence : 1,
        getVerseCount: (bookId, ch) => bibleStore.getVerseCount(bookId, ch)
      });

      let feedback = {
        ...parsed,
        source,
        applied: false,
        at: Date.now()
      };

      if (parsed.type === 'command') {
        const room = roomManager.getOrCreate(activeRoom);
        if (parsed.command === 'next') {
          const next = bibleStore.stepVerse(room.verse?.reference || null, 1);
          if (next) {
            roomManager.setVerse(activeRoom, next);
            feedback.applied = true;
            feedback.label = next.label;
          }
        } else if (parsed.command === 'previous') {
          const prev = bibleStore.stepVerse(room.verse?.reference || null, -1);
          if (prev) {
            roomManager.setVerse(activeRoom, prev);
            feedback.applied = true;
            feedback.label = prev.label;
          }
        } else if (parsed.command === 'clear') {
          roomManager.setCleared(activeRoom, true);
          feedback.applied = true;
          feedback.label = 'Display Cleared';
        }
        roomManager.setLastEvent(activeRoom, feedback);
        broadcastState(activeRoom);
      } else if (parsed.type === 'reference') {
        const payload = bibleStore.getVersePayload(
          parsed.reference.bookId,
          parsed.reference.chapter,
          parsed.reference.verseStart,
          parsed.reference.verseEnd
        );
        if (payload) {
          roomManager.setVerse(activeRoom, payload);
          feedback.applied = true;
          feedback.verse = payload;
          feedback.label = payload.label;
          feedback.teLabel = payload.teLabel;
          roomManager.setLastEvent(activeRoom, feedback);
          broadcastState(activeRoom);
        } else {
          feedback.type = 'not_found';
          feedback.reason = 'Verse not available in loaded Bible data.';
        }
      } else if (parsed.type === 'not_found' && !parsed.reference) {
        // No explicit book/chapter reference was spoken -> try automatic SPOKEN VERSE TEXT matching!
        const matched = bibleStore.matchSpokenVerse(transcript, { language });
        if (matched.best) {
          const autoApply = matched.matchType === 'exact' || (matched.matchType === 'partial' && matched.confidence >= 0.72);
          feedback = {
            type: autoApply ? 'verse_match' : 'ambiguous',
            matchType: matched.matchType,
            raw: transcript,
            source,
            confidence: matched.confidence,
            applied: autoApply,
            verse: matched.best,
            label: matched.best.label,
            teLabel: matched.best.teLabel,
            reason: autoApply
              ? `Matched ${matched.best.teLabel || matched.best.label}`
              : `Possible match: ${matched.best.teLabel || matched.best.label} (${Math.round(matched.confidence * 100)}%). Confirm to display.`,
            suggestions: [
              { reference: matched.best.reference, label: matched.best.label, teLabel: matched.best.teLabel, score: matched.confidence },
              ...matched.alternatives.map((a) => ({
                reference: a.reference, label: a.label, teLabel: a.teLabel, score: a.score
              }))
            ],
            alternatives: matched.alternatives,
            at: Date.now()
          };

          if (autoApply) {
            roomManager.setVerse(activeRoom, matched.best);
            roomManager.setLastEvent(activeRoom, feedback);
            broadcastState(activeRoom);
          }
        }
      }

      io.to(activeRoom).emit('voice:feedback', feedback);
      if (typeof ack === 'function') ack({ ok: true, feedback });
    });

    socket.on('disconnect', () => {
      if (activeRoom) {
        roomManager.removeClient(activeRoom, socket.id);
        broadcastState(activeRoom);
      }
    });
  });
}
