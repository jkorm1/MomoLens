"use client";
import { useState } from "react";
import {
  ArrowRight,
  ShieldCheck,
  LockKeyhole,
  Sparkles,
  LoaderCircle,
  Eye,
  EyeOff,
} from "lucide-react";

export function LoginGate({ onUnlock }: { onUnlock: (name: string) => void }) {
  const [code, setCode] = useState("");
  const [showCode, setShowCode] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/auth", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({ code }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Could not unlock dashboard.");
      onUnlock(data.subscriberName);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-shell">
      <div className="login-art">
        <div className="brand light-brand">
          <img
            src="/logo.png"
            alt="MoMoLens"
            className="brand-logo"
            style={{ width: "50px", height: "50px" }}
          />
          <span>
            MoMo<span className="brand-accent">Lens</span>
          </span>
        </div>
        <div className="art-content">
          <div className="eyebrow">
            <Sparkles size={14} /> FINANCIAL CLARITY, INSTANTLY
          </div>
          <h1>
            Your money has
            <br />a <span>story.</span>
          </h1>
          <p>
            Turn rigid MTN MoMo statements into a clear picture of your business
            and everyday cashflow.
          </p>
          <div className="art-stats">
            <div>
              <strong>100%</strong>
              <span>private by design</span>
            </div>
            <div>
              <strong>GHS</strong>
              <span>built for Ghana</span>
            </div>
          </div>
        </div>
        <div className="art-foot">MADE FOR THE WAY GHANA MOVES MONEY</div>
        <div className="art-orb orb-one" />
        <div className="art-orb orb-two" />
      </div>
      <section className="login-panel">
        <div className="login-card">
          <div className="mobile-brand brand">
            <img
              src="/logo.png"
              alt="MoMoLens"
              className="brand-logo"
              style={{ width: "24px", height: "24px" }}
            />
            <span>
              MoMo<span className="brand-accent">Lens</span>
            </span>
          </div>
          <div className="login-icon">
            <LockKeyhole size={21} />
          </div>
          <p className="eyebrow muted">YOUR PRIVATE WORKSPACE</p>
          <h2>Welcome back</h2>
          <p className="login-sub">
            Enter your subscriber access code to continue.
          </p>
          <form onSubmit={submit}>
            <label htmlFor="access-code">Access code</label>
            <div style={{ position: "relative" }}>
              <input
                id="access-code"
                type={showCode ? "text" : "password"}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Enter your access code"
                autoComplete="off"
                required
                style={{ paddingRight: "44px", width: "100%" }}
              />
              <button
                type="button"
                onClick={() => setShowCode((v) => !v)}
                aria-label={showCode ? "Hide access code" : "Show access code"}
                aria-pressed={showCode}
                style={{
                  position: "absolute",
                  right: "12px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  color: "inherit",
                  opacity: 0.6,
                }}
              >
                {showCode ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <button className="primary-button login-submit" disabled={busy}>
              {busy ? <LoaderCircle className="spin" size={17} /> : null}
              Unlock dashboard
              {!busy && <ArrowRight size={17} />}
            </button>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
          </form>
          <button
            type="button"
            className="demo-link"
            onClick={() => setCode("DEMO-MOMO-2026")}
          >
            Try the demo code <span>Kwekuvictus123</span>
          </button>
          <div className="privacy-note">
            <ShieldCheck size={18} />
            <p>
              <strong>100% private, always.</strong>
              <br />
              Your statement is processed in your browser and never stored on
              our servers.
            </p>
          </div>
        </div>
        <div className="login-footer">
          Secure access for your MoMoLens workspace <span>•</span> Ghana
        </div>
      </section>
    </main>
  );
}
