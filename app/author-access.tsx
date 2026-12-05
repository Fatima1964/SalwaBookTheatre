"use client";
import { useState, type FormEvent } from "react";

export function AuthorAccess({refresh}: {refresh: () => Promise<void>}) {
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const code = new FormData(form).get("code");
    setBusy(true);
    try {
      const response = await fetch("/api/narration/session", {
        method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify({code})
      });
      if (!response.ok) {
        setMessage(response.status === 401 ? "Check your author code and try again." : "The author studio is unavailable. Please try again.");
        return;
      }
      form.reset();
      await refresh();
    } catch { setMessage("Check your connection and try again."); }
    finally { setBusy(false); }
  }
  return <form className="author-access" onSubmit={signIn}>
    <label htmlFor="author-code">Author access code</label>
    <div><input name="code" id="author-code" type="password" autoComplete="current-password" required />
      <button className="button green" disabled={busy}>{busy ? "Opening…" : "Open studio"}</button></div>
    {message && <p className="feedback" role="status">{message}</p>}
  </form>;
}
