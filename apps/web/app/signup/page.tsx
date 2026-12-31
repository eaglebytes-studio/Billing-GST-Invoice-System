"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1";

interface SignupResponse {
  accessToken?: string;
  refreshToken?: string;
  user?: { email?: string };
  error?: { message?: string };
}

export default function Signup() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [legalName, setLegalName] = useState("");
  const [stateCode, setStateCode] = useState("");
  const [address, setAddress] = useState("");
  const [gstin, setGstin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`${API}/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, legalName, stateCode, address, gstin }),
      });
      const data = (await response.json().catch(() => null)) as SignupResponse | null;
      if (!response.ok) throw new Error(data?.error?.message ?? "Unable to create your workspace.");
      if (!data?.accessToken || !data.refreshToken) throw new Error("Workspace creation response was incomplete.");
      localStorage.setItem("ledgerpulse.access", data.accessToken);
      localStorage.setItem("ledgerpulse.refresh", data.refreshToken);
      if (data.user?.email) localStorage.setItem("ledgerpulse.user", data.user.email);
      window.location.assign("/dashboard");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to create your workspace.");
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
            Start your workspace
          </div>
          <h1>Your business, in one workspace.</h1>
          <p>Create a secure tenant for your shop, pharmacy, or distribution business.</p>
        </div>
        <p className="auth-footnote">LedgerPulse GST · Self-service signup</p>
      </aside>
      <section className="auth-main">
        <div className="auth-card">
          <Link className="auth-back" href="/login"><span aria-hidden="true">←</span> Back to sign in</Link>
          <h2>Create your workspace</h2>
          <p>Set up your business owner account and first branch.</p>
          <form onSubmit={submit}>
            <div className="form-field"><label htmlFor="legalName">Business name</label><input id="legalName" required value={legalName} onChange={(e) => setLegalName(e.target.value)} /></div>
            <div className="form-field"><label htmlFor="email">Owner email</label><input autoComplete="email" id="email" required type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div className="form-field"><label htmlFor="password">Owner password</label><input autoComplete="new-password" id="password" minLength={16} required type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
            <div className="form-field"><label htmlFor="stateCode">GST state code</label><input id="stateCode" inputMode="numeric" maxLength={2} minLength={2} pattern="[0-9]{2}" required value={stateCode} onChange={(e) => setStateCode(e.target.value)} /></div>
            <div className="form-field"><label htmlFor="address">Business address</label><input id="address" required value={address} onChange={(e) => setAddress(e.target.value)} /></div>
            <div className="form-field"><label htmlFor="gstin">GSTIN (optional)</label><input id="gstin" value={gstin} onChange={(e) => setGstin(e.target.value)} /></div>
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button className="button button-primary auth-submit" disabled={busy} type="submit">{busy ? "Creating workspace…" : "Create workspace"}</button>
          </form>
          <p className="auth-footer">Already have a workspace? <Link href="/login">Sign in</Link></p>
        </div>
      </section>
    </main>
  );
}
