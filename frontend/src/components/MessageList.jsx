import { useLayoutEffect, useRef } from "react";

const time = new Intl.DateTimeFormat("es", { hour: "2-digit", minute: "2-digit" });

export default function MessageList({ messages, userId, loading, onOlder, olderBusy }) {
  const list = useRef(null);
  const previous = useRef(null);
  const first = messages[0]?.id;
  const last = messages.at(-1)?.id;

  useLayoutEffect(() => {
    const box = list.current;
    const old = previous.current;
    if (old?.last && old.last === last && old.first !== first) {
      box.scrollTop = old.top + box.scrollHeight - old.height;
    } else if (old?.last !== last) {
      box.scrollTop = box.scrollHeight;
    }
    previous.current = { first, last, top: box.scrollTop, height: box.scrollHeight };
  }, [first, last]);

  return (
    <div className="history" ref={list} onScroll={event => {
      if (previous.current) previous.current.top = event.currentTarget.scrollTop;
    }}>
      {onOlder && <button className="text-button older" onClick={onOlder} disabled={olderBusy}>{olderBusy ? "Cargando…" : "Cargar anteriores"}</button>}
      {loading && <p className="muted" role="status">Cargando historial…</p>}
      {!loading && !messages.length && <p className="muted">Aún no hay mensajes.</p>}
      <ol className="message-list" aria-label="Historial de mensajes">
        {messages.map(message => (
          <li key={message.id} className="message" data-own={message.senderId === userId}>
            <div className="message-meta">
              <strong>{message.sender?.name || (message.senderId === userId ? "Tú" : "Usuario")}</strong>
              <time dateTime={message.createdAt}>{time.format(new Date(message.createdAt))}</time>
            </div>
            <p>{message.content}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
