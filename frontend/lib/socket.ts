import { io, Socket } from "socket.io-client";

// The socket connects straight to the backend (websockets do not go through the Next.js proxy).
// Cookies for "localhost" are shared between ports 3000 and 3001, so the login cookie goes along.
const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:3000";

export function createSocket(): Socket {
  return io(SOCKET_URL, { withCredentials: true });
}
