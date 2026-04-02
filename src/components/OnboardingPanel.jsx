import React from "react";
import { Banner, Button, Card, CardContent, CardHeader, CardTitle, Input, Label } from "./ui";

function UsernameStatus({ status, suggestion }) {
  if (!status?.message) return null;

  return (
    <div className={status.tone === "danger" ? "field-error" : "field-hint"}>
      {status.message}
      {suggestion ? ` Try ${suggestion}.` : ""}
    </div>
  );
}

export function OnboardingPanel({
  profileDraft,
  usernameStatus,
  saving,
  onProfileChange,
  onSave,
}) {
  return (
    <div className="page-shell" style={{ background: profileDraft.theme_color }}>
      <div className="page-inner home-grid-simple">
        <Card className="hero-card">
          <CardHeader>
            <CardTitle>Claim your public handle</CardTitle>
            <p className="editor-intro">
              Your handle is unique and becomes part of your public link. Pick something that feels like yours and easy to share.
            </p>
          </CardHeader>
          <CardContent className="stack-md">
            <div className="stack-xs">
              <Label htmlFor="onboarding-display-name">Name on the wall</Label>
              <Input
                id="onboarding-display-name"
                value={profileDraft.display_name}
                onChange={(event) => onProfileChange("display_name", event.target.value)}
                placeholder="What should people call you here?"
              />
            </div>
            <div className="stack-xs">
              <Label htmlFor="onboarding-username">Public handle</Label>
              <Input
                id="onboarding-username"
                value={profileDraft.username}
                onChange={(event) => onProfileChange("username", event.target.value)}
                placeholder="your_corner"
                autoComplete="off"
              />
              <div className="field-hint">Public URL: /u/{profileDraft.username || "your_corner"}</div>
              <UsernameStatus status={usernameStatus} suggestion={usernameStatus?.suggestion} />
            </div>
            {usernameStatus?.tone === "success" ? <Banner tone="success">This handle is ready to use.</Banner> : null}
            <Button onClick={onSave} disabled={saving || usernameStatus?.state !== "available"}>
              {saving ? "Saving your corner..." : "Finish setting up my corner"}
            </Button>
          </CardContent>
        </Card>
        <Card className="auth-card">
          <CardHeader>
            <CardTitle>A small note before you begin</CardTitle>
          </CardHeader>
          <CardContent className="stack-md">
            <p className="muted-copy">
              Handles are unique across the whole platform, so no one else can use the same public link once yours is saved.
            </p>
            <p className="muted-copy">
              We automatically lowercase, trim, and tidy the handle so your public page stays clean and consistent.
            </p>
            <p className="muted-copy">
              If the one you want is already taken, we will tell you before anything finishes.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}