'use client';

import { io, type Socket } from 'socket.io-client';
import { tokens } from './api';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

let socket: Socket | null = null;
let currentToken: string | null = null;

export function getSocket(): Socket | null {
  if (typeof window === 'undefined') return null;
  const token = tokens.access;
  if (!token) {
    if (socket) {
      socket.disconnect();
      socket = null;
      currentToken = null;
    }
    return null;
  }

  if (socket && currentToken === token) return socket;

  if (socket) socket.disconnect();
  currentToken = token;
  socket = io(`${API_URL}/ws`, {
    transports: ['websocket'],
    auth: { token },
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
    currentToken = null;
  }
}
