import { io } from "socket.io-client";
import readline from "node:readline";

const [token, conversationId] = process.argv.slice(2);
if (!token || !conversationId) {
  console.log("Uso: bun scripts/chat-client.js <TOKEN> <CONVERSATION_ID>");
  process.exit(1);
}

const socket = io(process.env.URL ?? "http://localhost:3100", {
  auth: { token },
});

socket.on("connect_error", (error) => {
  console.log("Error de conexión:", error.message);
  process.exit(1);
});

socket.on("connect", () => {
  socket.emit("conversation:join", conversationId, (res) => {
    if (!res.ok) {
      console.log("No se pudo entrar a la conversación:", res.error);
      process.exit(1);
    }
    console.log("Conectado. Escribe un mensaje y pulsa Enter.");
  });
});

socket.on("message:new", (message) => {
  console.log(`[${message.sender.name}] ${message.content}`);
});

socket.on("disconnect", (reason) => {
  console.log("Desconectado:", reason);
});

const rl = readline.createInterface({ input: process.stdin });
rl.on("line", (line) => {
  const content = line.trim();
  if (!content) return;
  socket.emit("message:send", { conversationId, content }, (res) => {
    if (!res.ok) console.log("Error:", res.error);
  });
});