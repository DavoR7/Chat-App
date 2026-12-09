export function broadcastMessage(io, message) {
  io.to(`conversation:${message.conversationId}`).emit("message:new", message);
}