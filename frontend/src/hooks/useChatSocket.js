import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { backendUrl } from "../services/api.js";

export default function useChatSocket(token, conversationId, onMessage, onUnauthorized, onDirectoryChange) {
  const socketRef = useRef(null);
  const [connection, setConnection] = useState({ connected: false, room: null, revision: 0 });
  const [socketError, setSocketError] = useState("");

  useEffect(() => {
    const socket = io(backendUrl, { auth: { token }, autoConnect: false });
    socketRef.current = socket;
    socket.on("connect", () => {
      setSocketError("");
      setConnection(current => ({ connected: true, room: null, revision: current.revision + 1 }));
    });
    socket.on("disconnect", () => setConnection(current => ({ ...current, connected: false, room: null })));
    socket.on("connect_error", error => {
      if (error.message === "Token inválido o vencido" || error.message === "Usuario no existe") onUnauthorized();
      else setSocketError("La conexión en tiempo real no está disponible.");
    });
    socket.on("message:new", onMessage);
    if (onDirectoryChange) socket.on("directory:changed", onDirectoryChange);
    socket.connect();
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, onMessage, onUnauthorized, onDirectoryChange]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!conversationId || !connection.connected || !socket?.connected) return;
    let active = true;
    setSocketError("");
    socket.timeout(5000).emit("conversation:join", conversationId, (error, result) => {
      if (!active) return;
      if (error || !result?.ok) {
        setSocketError(result?.error || "No se pudo conectar a la conversación.");
        return;
      }
      setConnection(current => ({ ...current, room: conversationId }));
    });
    return () => {
      active = false;
      if (socket.connected) socket.emit("conversation:leave", conversationId);
      setConnection(current => current.room === conversationId ? { ...current, room: null } : current);
    };
  }, [conversationId, connection.connected, connection.revision]);

  const send = useCallback(async (id, content) => {
    const socket = socketRef.current;
    if (!socket?.connected || connection.room !== id) throw new Error("Espera a que se conecte la conversación.");
    let result;
    try {
      result = await socket.timeout(5000).emitWithAck("message:send", { conversationId: id, content });
    } catch {
      throw new Error("No se confirmó el envío. Revisa el historial antes de reenviar.");
    }
    if (!result?.ok) throw new Error(result?.error || "No se pudo enviar el mensaje.");
    return result.message;
  }, [connection.room]);

  return { ...connection, socketError, send };
}
