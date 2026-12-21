"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getToken, setAuth } from "@/lib/api";

export default function AuthPage() {
  const router = useRouter();
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [goal, setGoal] = useState("Placements");
  const [level, setLevel] = useState("Beginner");
  const [preferredLanguage, setPreferredLanguage] = useState("python");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (getToken()) {
      router.replace("/dashboard");
    }
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = isSignup
        ? await api.signup({ email, name, password, goal, level, preferred_language: preferredLanguage })
        : await api.login({ email, password });
      setAuth(res.access_token, res.user);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main id="main-content" className="min-h-screen line-grid flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[var(--bg)] border border-[var(--ink)] p-7 relative space-y-6">
        <span className="absolute top-1.5 left-1.5 w-3.5 h-3.5 bg-[var(--ink)] pointer-events-none" />
        <span className="absolute top-1.5 right-1.5 w-3.5 h-3.5 bg-[var(--ink)] pointer-events-none" />
        <span className="absolute bottom-1.5 left-1.5 w-3.5 h-3.5 bg-[var(--ink)] pointer-events-none" />
        <span className="absolute bottom-1.5 right-1.5 w-3.5 h-3.5 bg-[var(--ink)] pointer-events-none" />

        <div className="space-y-1 pt-2">
          <div className="font-mono-upper text-xs text-[var(--ink-3)]">// BREADCRUMB · CSI</div>
          <h1 className="text-3xl font-medium tracking-[-0.05em] leading-none text-[var(--ink)]">
            Hints, not answers.
          </h1>
          <p className="text-sm text-[var(--ink-2)]">
            Learn DSA one small step at a time.
          </p>
        </div>

        <div className="grid grid-cols-2 border border-[var(--line)]">
          <button
            type="button"
            onClick={() => setIsSignup(false)}
            className={`py-2.5 font-mono-upper text-xs transition-colors ${
              !isSignup
                ? "bg-[var(--accent)] text-[var(--on-accent)]"
                : "bg-[var(--bg)] text-[var(--ink-2)] hover:text-[var(--ink)]"
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => setIsSignup(true)}
            className={`py-2.5 font-mono-upper text-xs border-l border-[var(--line)] transition-colors ${
              isSignup
                ? "bg-[var(--accent)] text-[var(--on-accent)]"
                : "bg-[var(--bg)] text-[var(--ink-2)] hover:text-[var(--ink)]"
            }`}
          >
            Create account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {isSignup && (
            <input
              type="text"
              required
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2.5 bg-[var(--bg-subtle)] border border-[var(--line)] text-sm text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
            />
          )}
          <input
            type="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2.5 bg-[var(--bg-subtle)] border border-[var(--line)] text-sm text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
          />
          <input
            type="password"
            required
            minLength={4}
            placeholder="Password (min 4 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2.5 bg-[var(--bg-subtle)] border border-[var(--line)] text-sm text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
          />

          {isSignup && (
            <div className="grid grid-cols-3 gap-2 pt-1">
              <select
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="px-2 py-2 bg-[var(--bg-subtle)] border border-[var(--line)] font-mono-csi text-xs text-[var(--ink)]"
              >
                <option value="Placements">Placements</option>
                <option value="Interviews">Interviews</option>
                <option value="Coursework">Coursework</option>
              </select>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="px-2 py-2 bg-[var(--bg-subtle)] border border-[var(--line)] font-mono-csi text-xs text-[var(--ink)]"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="px-2 py-2 bg-[var(--bg-subtle)] border border-[var(--line)] font-mono-csi text-xs text-[var(--ink)]"
              >
                <option value="python">Python</option>
                <option value="cpp">C++</option>
                <option value="java">Java</option>
              </select>
            </div>
          )}

          {error && <p className="font-mono-csi text-xs text-rose-600">{error}</p>}

          <button type="submit" disabled={loading} className="csi-btn-primary w-full">
            <span className="inline-block w-2 h-2 bg-current" />
            {loading ? "PLEASE WAIT..." : isSignup ? "START LEARNING" : "SIGN IN"}
          </button>
        </form>
      </div>
    </main>
  );
}
