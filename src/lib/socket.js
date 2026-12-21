import { io } from "socket.io-client";

const SOCKET_URL =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_SOCKET_URL ||
  "https://ping-backend-f4fe.onrender.com";

const getAuthToken = () => {
  try {
    return localStorage.getItem("token") || "";
  } catch {
    return "";
  }
};

const socket = io(SOCKET_URL, {
  autoConnect: false,
  // Optional auth; backend may use socket.handshake.auth.token. Setup emit also sends token for compatibility.
  auth: (cb) => cb({ token: getAuthToken() }),
});

export default socket;