export function conversationName(conversation, userId) {
  return conversation.title || conversation.members
    .filter(member => member.userId !== userId)
    .map(member => member.user.name).join(", ") || "Conversación";
}

export default function ConversationSidebar({ conversations, users, userId, activeId, onSelect, onCreate, busy }) {
  const names = conversations.map(chat => conversationName(chat, userId));
  const nameCounts = new Map();
  for (const name of names) nameCounts.set(name, (nameCounts.get(name) || 0) + 1);

  return (
    <aside className="sidebar" aria-label="Conversaciones">
      <h2>Conversaciones</h2>
      <form className="new-chat" onSubmit={event => {
        event.preventDefault();
        const memberId = new FormData(event.currentTarget).get("memberId");
        if (memberId) onCreate(memberId);
      }}>
        <label htmlFor="chat-contact">Nuevo chat</label>
        <select id="chat-contact" name="memberId" required defaultValue="">
          <option value="" disabled>Elige un contacto</option>
          {users.map(user => <option key={user.id} value={user.id}>{user.name} ({user.email})</option>)}
        </select>
        <button className="primary" disabled={busy || !users.length}>Iniciar chat</button>
      </form>
      <ul className="conversation-list">
        {conversations.map((chat, index) => (
          <li key={chat.id}>
            <button className="conversation-button" aria-pressed={activeId === chat.id} onClick={() => onSelect(chat.id)}>
              <span>
                {names[index]}
                {nameCounts.get(names[index]) > 1 && (
                  <small className="block text-xs font-normal text-violet-200">Sala {chat.id.slice(0, 8)}</small>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
