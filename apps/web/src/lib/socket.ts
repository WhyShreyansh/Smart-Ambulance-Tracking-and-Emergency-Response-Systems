import { io, Socket } from 'socket.io-client';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

let socketInstance: Socket | null = null;

export function getSocket(token?: string): Socket {
  if (typeof window === 'undefined') {
    return {} as Socket;
  }

  const authToken = token || localStorage.getItem('ambulane_token') || '';

  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      auth: { token: authToken },
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000
    });
  } else if (authToken) {
    (socketInstance.auth as any).token = authToken;
  }

  if (!socketInstance.connected && authToken) {
    socketInstance.connect();
  }

  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
