import { useCallback, useEffect, useReducer, useState } from "react";
import { api } from "../services/api.js";
import useChatSocket from "../hooks/useChatSocket.js";
import ConversationSidebar, { conversationName } from "./ConversationSidebar.jsx";
import ConnectionBadge from "./ConnectionBadge.jsx";
import MessageList from "./MessageList.jsx";
import MessageComposer from "./MessageComposer.jsx";

function mergeMessages(current, incoming) {
  const byId = new Map(current.map(message => [message.id, message]));
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}

function openSecondWindow() {
  const display = window.screen;
  const width = Math.ceil(display.availWidth / 2);
  const left = (display.availLeft ?? 0) + display.availWidth - width;
  const top = display.availTop ?? 0;
  window.open(window.location.href, "_blank",
    `popup,noopener,width=${width},height=${display.availHeight},left=${left},top=${top}`);
}

export default function Chat({ session: { user, token }, onUnauthorized }) {
  const [conversations, setConversations] = useState([]);
  const [users, setUsers] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messagesByChat, setMessagesByChat] = useState({});
  const [cursors, setCursors] = useState({});
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(false);
  const [olderBusy, setOlderBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [directoryVersion, refreshDirectory] = useReducer(version => version + 1, 0);

  const report = useCallback(err => {
    if (err.status === 401) onUnauthorized();
    else if (err.name !== "AbortError") setError(err.message);
  }, [onUnauthorized]);

  const store = useCallback((id, messages) => {
    setMessagesByChat(current => ({ ...current, [id]: mergeMessages(current[id] || [], messages) }));
  }, []);

  const onMessage = useCallback(message => store(message.conversationId, [message]), [store]);
  const socket = useChatSocket(token, activeId, onMessage, onUnauthorized, refreshDirectory);

  const refresh = useCallback(async signal => {
    try {
      const [directory, chats] = await Promise.all([
        api("/users", { token, signal }),
        api("/conversations", { token, signal }),
      ]);
      if (signal?.aborted) return;
      setUsers(directory.users);
      setConversations(chats.conversations);
      setActiveId(current => current || chats.conversations[0]?.id || null);
    } catch (err) {
      report(err);
    }
  }, [token, report]);

  useEffect(() => {
    const controller = new AbortController();
    refresh(controller.signal);
    return () => controller.abort();
  }, [refresh, socket.revision, directoryVersion]);

  const joined = socket.room === activeId;
  useEffect(() => {
    if (!activeId) return;
    const controller = new AbortController();
    setLoading(true);
    api(`/conversations/${activeId}/messages`, { token, signal: controller.signal })
      .then(page => {
        if (controller.signal.aborted) return;
        store(activeId, page.messages);
        setCursors(current => ({ ...current, [activeId]: current[activeId] === undefined ? page.nextCursor : current[activeId] }));
      })
      .catch(report)
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [activeId, joined, token, store, report]);

  async function loadOlder() {
    const cursor = cursors[activeId];
    if (!cursor || olderBusy) return;
    setOlderBusy(true);
    setError("");
    try {
      const page = await api(`/conversations/${activeId}/messages?before=${cursor}`, { token });
      store(activeId, page.messages);
      setCursors(current => ({ ...current, [activeId]: page.nextCursor }));
    } catch (err) {
      report(err);
    } finally {
      setOlderBusy(false);
    }
  }

  async function createConversation(memberId) {
    if (creating) return;
    setCreating(true);
    setError("");
    try {
      const { conversation } = await api("/conversations", { method: "POST", token, body: { memberIds: [memberId] } });
      setConversations(current => [conversation, ...current.filter(chat => chat.id !== conversation.id)]);
      setActiveId(conversation.id);
    } catch (err) {
      report(err);
    } finally {
      setCreating(false);
    }
  }

  async function send() {
    const draft = drafts[activeId];
    const content = draft?.trim();
    if (!content || sending || !socket.connected || !joined) return;
    setSending(true);
    setError("");
    try {
      const message = await socket.send(activeId, content);
      onMessage(message);
      setDrafts(current => current[activeId] === draft ? { ...current, [activeId]: "" } : current);
    } catch (err) {
      report(err);
    } finally {
      setSending(false);
    }
  }

  const activeChat = conversations.find(chat => chat.id === activeId);
  return (
    <main className="chat-page">
      <header className="top-bar">
        <strong className="brand">Chat local</strong>
        <div className="account">
          <ConnectionBadge connected={socket.connected} />
          <span className="account-name">{user.name}</span>
          <button type="button" className="text-button" onClick={openSecondWindow}>Abrir segunda ventana</button>
          <button className="secondary" onClick={onUnauthorized}>Cerrar sesión</button>
        </div>
      </header>
      <div className="chat-shell">
        <div className="sidebar-panel">
          <ConversationSidebar conversations={conversations} users={users} userId={user.id} activeId={activeId}
            onSelect={id => { setError(""); setActiveId(id); }} onCreate={createConversation} busy={creating} />
          <button className="text-button refresh" onClick={() => { setError(""); refreshDirectory(); }}>Actualizar lista</button>
        </div>
        <section className="chat-panel" aria-label="Chat">
          {(error || socket.socketError) && <p className="error chat-error" role="alert">{error || socket.socketError}</p>}
          {activeChat ? (
            <>
              <header className="chat-heading">
                <h1>{conversationName(activeChat, user.id)}</h1>
                <span className="send-status" role="status">{sending ? "Enviando…" : ""}</span>
              </header>
              <MessageList key={activeId} messages={messagesByChat[activeId] || []} userId={user.id} loading={loading}
                onOlder={cursors[activeId] ? loadOlder : undefined} olderBusy={olderBusy} />
              <MessageComposer value={drafts[activeId] || ""} onChange={value => setDrafts(current => ({ ...current, [activeId]: value }))}
                onSend={send} disabled={!socket.connected || !joined || sending} />
            </>
          ) : <p className="muted empty-chat">Elige una conversación o inicia un chat con un contacto.</p>}
        </section>
      </div>
    </main>
  );
}
