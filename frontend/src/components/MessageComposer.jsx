export default function MessageComposer({ value, onChange, onSend, disabled }) {
  return (
    <form className="composer" onSubmit={event => { event.preventDefault(); onSend(); }}>
      <label className="min-w-0">
        Mensaje
        <input className="font-normal" placeholder="Escribe un mensaje…" value={value} onChange={event => onChange(event.target.value)} maxLength={4000} />
      </label>
      <button className="primary" disabled={disabled || !value.trim()}>Enviar</button>
    </form>
  );
}
