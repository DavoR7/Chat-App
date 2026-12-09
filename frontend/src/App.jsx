import { useCallback, useState } from "react";
import AuthForm from "./components/AuthForm.jsx";
import Chat from "./components/Chat.jsx";

const sessionKey = "chat-local-session";

function readSession() {
  try {
    const session = JSON.parse(sessionStorage.getItem(sessionKey));
    return session?.token && session.user?.id ? session : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [session, setSession] = useState(readSession);
  const signOut = useCallback(() => {
    sessionStorage.removeItem(sessionKey);
    setSession(null);
  }, []);

  function signIn(value) {
    sessionStorage.setItem(sessionKey, JSON.stringify(value));
    setSession(value);
  }

  return session
    ? <Chat key={session.user.id} session={session} onUnauthorized={signOut} />
    : <AuthForm onSession={signIn} />;
}
