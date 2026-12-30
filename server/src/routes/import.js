import express from 'express';
import multer from 'multer';
import { normalizeBibleJson } from '../importer.js';
import { bibleStore } from '../bibleStore.js';
import { requireAdmin } from '../auth.js';

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 30 * 1024 * 1024 }
});

function parseJsonFromReq(req) {
  if (req.file) {
    const raw = req.file.buffer.toString('utf8').replace(/^\uFEFF/, '');
    return { json: JSON.parse(raw), fileName: req.file.originalname };
  }
  if (req.body && req.body.data) {
    return {
      json: typeof req.body.data === 'string'
        ? JSON.parse(req.body.data.replace(/^\uFEFF/, ''))
        : req.body.data,
      fileName: req.body.fileName || 'uploaded.json'
    };
  }
  throw new Error('No JSON file provided.');
}

// Strict RBAC: only authenticated Administrators can preview/upload/update Bible data
router.post('/preview', requireAdmin, upload.single('file'), (req, res) => {
  try {
    const { json, fileName } = parseJsonFromReq(req);
    const language = String(req.body?.language || 'te').toLowerCase();
    const id = String(req.body?.id || (language === 'te' ? 'te' : 'custom'));
    const name = String(req.body?.name || (language === 'te' ? 'Telugu Bible' : fileName));

    const { report } = normalizeBibleJson(json, {
      id,
      language,
      name,
      source: `admin-import (${fileName})`
    });

    res.json({ ok: report.bookCount > 0 && report.verseCount > 0, report });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

router.post('/commit', requireAdmin, upload.single('file'), async (req, res) => {
  try {
    const { json, fileName } = parseJsonFromReq(req);
    const language = String(req.body?.language || 'te').toLowerCase();
    const id = String(req.body?.id || (language === 'te' ? 'te' : 'custom'));
    const name = String(req.body?.name || (language === 'te' ? 'Telugu Bible' : fileName));

    const { bible, report } = normalizeBibleJson(json, {
      id,
      language,
      name,
      source: `admin-import (${fileName})`
    });

    if (report.bookCount === 0 || report.verseCount === 0) {
      return res.status(400).json({
        ok: false,
        error: 'No valid books or verses found in this JSON file.',
        report
      });
    }

    const savedMeta = await bibleStore.saveTranslation(bible, {
      userId: req.user.id,
      isAdminReplace: true
    });

    res.json({
      ok: true,
      translation: savedMeta,
      translations: bibleStore.listTranslations(),
      backups: bibleStore.listBackups(),
      report
    });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

export default router;
