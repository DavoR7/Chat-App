import {
  createConversation,
  listConversations,
} from "../services/conversation.service.js";
import { createMessage, listMessages } from "../services/message.service.js";
import { createConversationSchema, uuidSchema } from "../validators/schemas.js";
import { broadcastMessage } from "../sockets/broadcast.js";

export async function postConversation(req, res) {
  const data = createConversationSchema.parse(req.body);
  const { conversation, created } = await createConversation(req.userId, data);
  if (created) {
    const recipients = conversation.members.map(member => `user:${member.userId}`);
    req.app.get("io")?.to(recipients).emit("directory:changed");
  }
  res.status(created ? 201 : 200).json({ conversation });
}


export async function getConversations(req, res) {
  const conversations = await listConversations(req.userId);
  res.json({ conversations });
}

export async function getMessages(req, res) {
  const result = await listMessages(req.userId, req.params.id, req.query);
  res.json(result);
}

export async function postMessage(req, res) {
  const conversationId = uuidSchema.parse(req.params.id);
  const message = await createMessage(req.userId, {
    conversationId,
    content: req.body.content,
  });

  // El mensaje ya está guardado: un fallo al emitir no debe invalidar la respuesta.
  try {
    broadcastMessage(req.app.get("io"), message);
  } catch (error) {
    console.error("Falló la emisión del mensaje", error);
  }

  res.status(201).json({ message });
}
