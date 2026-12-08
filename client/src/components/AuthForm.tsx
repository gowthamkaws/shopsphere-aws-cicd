import { useState } from "react";
import type { Credentials } from "../types";

interface AuthFormProps {
  mode: "login" | "register";
  busy: boolean;
  onSubmit: (values: Credentials) => void;
  onSwitch: () => void;
}

export default function AuthForm({ mode, busy, onSubmit, onSwitch }: AuthFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const isRegister = mode === "register";

  return (
    <section className="panel panel--narrow">
      <h1>{isRegister ? "Create your account" : "Log in"}</h1>

      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit({ name, email, password });
        }}
      >
        {isRegister && (
          <label>
            Name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              required
            />
          </label>
        )}

        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </label>

        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={isRegister ? "new-password" : "current-password"}
            minLength={isRegister ? 8 : undefined}
            required
          />
          {isRegister && <span className="hint">Use at least 8 characters.</span>}
        </label>

        <button className="btn" type="submit" disabled={busy}>
          {busy ? "Please wait…" : isRegister ? "Create account" : "Log in"}
        </button>
      </form>

      <p className="muted">
        {isRegister ? "Already have an account? " : "New here? "}
        <button className="link" onClick={onSwitch}>
          {isRegister ? "Log in" : "Create an account"}
        </button>
      </p>
    </section>
  );
}
