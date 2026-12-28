import { io } from 'socket.io-client';

let sharedSocket = null;

export function getSocket() {
  if (!sharedSocket) {
    sharedSocket = io({
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 600
    });
  }
  return sharedSocket;
}
