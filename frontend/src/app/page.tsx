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
    <main className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-gray-950 to-gray-900">
      <div className="w-full max-w-md bg-gray-900/90 border border-gray-800 rounded-2xl p-6 space-y-6 shadow-2xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-amber-400 font-bold text-xl">
            <span className="inline-block w-3 h-3 rounded-full bg-amber-400" />
            Breadcrumb
          </div>
          <p className="text-sm text-gray-400">
            Learn DSA one small hint at a time — never just the answer.
          </p>
        </div>

        <div className="flex rounded-lg bg-gray-950 p-1 border border-gray-800">
          <button
            type="button"
            onClick={() => setIsSignup(false)}
            className={`flex-1 py-1.5 text-sm rounded-md font-medium transition ${
              !isSignup ? "bg-amber-500 text-gray-950" : "text-gray-400 hover:text-white"
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => setIsSignup(true)}
            className={`flex-1 py-1.5 text-sm rounded-md font-medium transition ${
              isSignup ? "bg-amber-500 text-gray-950" : "text-gray-400 hover:text-white"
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
              className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-sm text-white"
            />
          )}
          <input
            type="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-sm text-white"
          />
          <input
            type="password"
            required
            minLength={4}
            placeholder="Password (min 4 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-sm text-white"
          />

          {isSignup && (
            <div className="grid grid-cols-3 gap-2 pt-1">
              <select
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="px-2 py-2 rounded-lg bg-gray-950 border border-gray-800 text-xs text-gray-200"
              >
                <option value="Placements">Placements</option>
                <option value="Interviews">Interviews</option>
                <option value="Coursework">Coursework</option>
              </select>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="px-2 py-2 rounded-lg bg-gray-950 border border-gray-800 text-xs text-gray-200"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="px-2 py-2 rounded-lg bg-gray-950 border border-gray-800 text-xs text-gray-200"
              >
                <option value="python">Python</option>
                <option value="cpp">C++</option>
                <option value="java">Java</option>
              </select>
            </div>
          )}

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-gray-950 font-semibold text-sm transition"
          >
            {loading ? "Please wait..." : isSignup ? "Start learning" : "Sign in"}
          </button>
        </form>
      </div>
    </main>
  );
}
