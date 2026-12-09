import { useState } from "react";
import { api } from "../services/api.js";

export default function AuthForm({ onSession }) {
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      const route = register ? "/auth/register" : "/auth/login";
      onSession(await api(route, { method: "POST", body }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="brand">Chat local</div>
        <h1>{register ? "Crea tu cuenta" : "Inicia sesión"}</h1>
        <form className="grid gap-4" onSubmit={submit}>
          {register && <label>Nombre<input name="name" autoComplete="name" required minLength={2} maxLength={100} /></label>}
          <label>Correo electrónico<input name="email" type="email" autoComplete="email" required /></label>
          <label>Contraseña<input name="password" type="password" autoComplete={register ? "new-password" : "current-password"} minLength={register ? 8 : undefined} required /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="primary" disabled={busy}>{busy ? "Procesando…" : register ? "Crear cuenta" : "Entrar"}</button>
        </form>
        <button className="text-button" type="button" disabled={busy} onClick={() => { setRegister(!register); setError(""); }}>
          {register ? "Ya tengo cuenta" : "Crear una cuenta"}
        </button>
      </section>
    </main>
  );
}
