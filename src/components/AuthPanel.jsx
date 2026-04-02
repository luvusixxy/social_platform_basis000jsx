import React, { useEffect, useState } from "react";
import { normalizeUsername, suggestUsername, validateUsername } from "../lib/utils";
import { Banner, Button, Card, CardContent, CardHeader, CardTitle, Input, Label } from "./ui";

export function AuthPanel({ onSignIn, onSignUp, checkUsernameAvailability, disabled, authError, hasSupabaseEnv }) {
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [usernameStatus, setUsernameStatus] = useState({ state: "idle", tone: "neutral", message: "", suggestion: "" });

  const submitLabel = mode === "signin" ? "Enter your corner" : "Make your corner";

  useEffect(() => {
    let active = true;

    if (mode !== "signup") {
      setUsernameStatus({ state: "idle", tone: "neutral", message: "", suggestion: "" });
      return () => {
        active = false;
      };
    }

    const normalized = normalizeUsername(username);
    const validationError = validateUsername(username);

    if (validationError) {
      setUsernameStatus({ state: "invalid", tone: "danger", message: validationError, suggestion: "" });
      return () => {
        active = false;
      };
    }

    setUsernameStatus({ state: "checking", tone: "neutral", message: "Checking whether this public handle is free...", suggestion: "" });

    const timer = window.setTimeout(async () => {
      const result = await checkUsernameAvailability(normalized);
      if (!active) return;

      if (result.available) {
        setUsernameStatus({ state: "available", tone: "success", message: "That handle is available.", suggestion: "" });
        return;
      }

      setUsernameStatus({
        state: "taken",
        tone: "danger",
        message: "That handle is already taken.",
        suggestion: result.suggestion || suggestUsername(normalized),
      });
    }, 220);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [mode, username, checkUsernameAvailability]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (mode === "signin") {
      await onSignIn({ email, password });
      return;
    }
    await onSignUp({ email, password, username: normalizeUsername(username) });
  }

  return (
    <Card className="auth-card">
      <CardHeader>
        <CardTitle>LetterBox</CardTitle>
        <p className="muted-copy">Come back inside and keep tending the room, moving things around, and leaving new pieces behind.</p>
      </CardHeader>
      <CardContent>
        {!hasSupabaseEnv ? <Banner tone="warning">Supabase env vars are missing. The public preview still works with seeded content.</Banner> : null}
        {authError ? <Banner tone="danger">{authError}</Banner> : null}
        <form className="stack-md" onSubmit={handleSubmit}>
          {mode === "signup" ? (
            <div className="stack-xs">
              <Label htmlFor="signup-username">Choose your public handle</Label>
              <Input id="signup-username" value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="off" required />
              <div className="field-hint">This is unique and becomes your public link: /u/{normalizeUsername(username) || "your_corner"}</div>
              {usernameStatus.message ? (
                <div className={usernameStatus.tone === "danger" ? "field-error" : "field-hint"}>
                  {usernameStatus.message}
                  {usernameStatus.suggestion ? ` Try ${usernameStatus.suggestion}.` : ""}
                </div>
              ) : null}
            </div>
          ) : null}
          <div className="stack-xs">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </div>
          <div className="stack-xs">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} required />
          </div>
          <Button type="submit" disabled={disabled || !hasSupabaseEnv || (mode === "signup" && usernameStatus.state !== "available")}>
            {disabled ? "Opening..." : submitLabel}
          </Button>
        </form>
        <div className="auth-switch">
          <span>{mode === "signin" ? "Need a corner of your own?" : "Already have your corner?"}</span>
          <button
            className="text-button"
            type="button"
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
          >
            {mode === "signin" ? "Create it" : "Sign in"}
          </button>
        </div>
      </CardContent>
    </Card>
  );
}
