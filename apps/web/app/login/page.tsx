"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1";

interface LoginResponse {
  accessToken?: string;
  refreshToken?: string;
  user?: { email?: string; name?: string };
  error?: { message?: string };
}

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      const response = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await response.json().catch(() => null)) as LoginResponse | null;

      if (!response.ok) {
        throw new Error(data?.error?.message ?? "Unable to sign in. Check your details and try again.");
      }
      if (!data?.accessToken || !data.refreshToken) {
        throw new Error("The sign-in response was incomplete. Please try again.");
      }

      localStorage.setItem("ledgerpulse.access", data.accessToken);
      localStorage.setItem("ledgerpulse.refresh", data.refreshToken);
      if (data.user?.email) {
        localStorage.setItem("ledgerpulse.user", data.user.email);
      }
      window.location.assign("/dashboard");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to sign in right now.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <aside className="auth-aside">
        <Link className="brand" href="/" aria-label="LedgerPulse GST home">
          <span className="brand-mark" aria-hidden="true">LP</span>
          <span>LedgerPulse GST</span>
        </Link>
        <div className="auth-aside-copy">
          <div className="eyebrow" style={{ color: "#bce9df" }}>
            <span className="eyebrow-dot" aria-hidden="true" />
            Your business, in balance
          </div>
          <h1>Everything in its right place.</h1>
          <p>
            Sign in to manage your branches, keep stock moving, and stay on top
            of every invoice.
          </p>
          <ul className="auth-points">
            <li><span className="auth-check" aria-hidden="true">✓</span> Batch-aware inventory and expiry tracking</li>
            <li><span className="auth-check" aria-hidden="true">✓</span> Clear GST invoice records</li>
            <li><span className="auth-check" aria-hidden="true">✓</span> Secure, role-based workspace access</li>
          </ul>
        </div>
        <p className="auth-footnote">LedgerPulse GST · Workspace access</p>
      </aside>

      <section className="auth-main">
        <div className="auth-card">
          <Link className="auth-back" href="/">
            <span aria-hidden="true">←</span> Back to home
          </Link>
          <h2>Welcome back</h2>
          <p>Enter your work account details to continue to your workspace.</p>

          <form onSubmit={submit}>
            <div className="form-field">
              <label htmlFor="email">Work email</label>
              <input
                autoComplete="email"
                autoCapitalize="none"
                id="email"
                name="email"
                placeholder="you@company.com"
                required
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="password">Password</label>
              <input
                autoComplete="current-password"
                id="password"
                name="password"
                placeholder="Enter your password"
                required
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button className="button button-primary auth-submit" disabled={busy} type="submit">
              {busy ? "Signing you in…" : "Sign in to workspace"}
            </button>
          </form>

          <p className="auth-footer">
            Your session is protected. Contact your workspace administrator if
            you need access.
          </p>
          <p className="auth-footer">
            New to LedgerPulse? <Link href="/signup">Create your workspace</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
