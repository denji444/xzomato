"use client";

import { Suspense, SyntheticEvent, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [signup, setSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const requestedNext = searchParams.get("next");
  const next = requestedNext?.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/orders";

  async function submit(event: SyntheticEvent, details?: { email: string; password: string }) {
    event.preventDefault();
    setBusy(true); setError("");
    const data = details ?? { email, password };
    try {
      const response = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...data, name, action: signup ? "signup" : "login" }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not sign in.");
      router.push(next); router.refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not sign in."); }
    finally { setBusy(false); }
  }

  return <main className="auth-wrap"><section className="auth-card">
    <span className="eyebrow">{signup ? "A seat at the table" : "Welcome back"}</span><h1>{signup ? "Create your account" : "Sign in to xzomato"}</h1><p className="muted" style={{ marginTop: 0 }}>{signup ? "Save your favourites and track every delivery." : "Your next great meal is just around the corner."}</p>
    <div className="demo-box"><b>Try the demo</b><br />Customer: demo@xzomato.com / Demo@1234<br />Admin: admin@xzomato.com / Admin@1234</div>
    <div className="demo-actions"><button className="btn-outline" disabled={busy} onClick={(event) => void submit(event, { email: "demo@xzomato.com", password: "Demo@1234" })}>One-click demo login</button><button className="btn-outline" disabled={busy} onClick={(event) => void submit(event, { email: "admin@xzomato.com", password: "Admin@1234" })}>Demo admin</button></div>
    <form onSubmit={(event) => void submit(event)}>
      {signup && <div className="form-field"><label htmlFor="name" className="label">Your name</label><input className="input" id="name" value={name} onChange={(event) => setName(event.target.value)} required /></div>}
      <div className="form-field"><label htmlFor="email" className="label">Email address</label><input className="input" id="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
      <div className="form-field"><label htmlFor="password" className="label">Password</label><input className="input" id="password" type="password" autoComplete={signup ? "new-password" : "current-password"} minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required /></div>
      {error && <p className="error-box">{error}</p>}<button className="btn" style={{ width: "100%" }} disabled={busy}>{busy ? "One moment..." : signup ? "Create account" : "Sign in"}</button>
    </form>
    <p className="auth-switch">{signup ? "Already have an account?" : "New to xzomato?"} <button onClick={() => { setSignup(!signup); setError(""); }}>{signup ? "Sign in" : "Create an account"}</button></p>
    <Link href="/" className="back-home">← Back to restaurants</Link>
  </section></main>;
}

export default function LoginPage() {
  return <Suspense fallback={<main className="auth-wrap"><div className="auth-card">Loading sign in...</div></main>}><LoginForm /></Suspense>;
}
