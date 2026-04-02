import React from "react";
import { Banner, Button, Card, CardContent, CardHeader, CardTitle, Input, Label, Textarea } from "./ui";

function PreviewImage({ src, alt, heightClass }) {
  if (!src) return null;

  return (
    <div className="preview-frame">
      <img src={src} alt={alt} className={`preview-image ${heightClass}`} />
    </div>
  );
}

function StatusBanner({ status }) {
  if (!status?.message) return null;
  return <Banner tone={status.tone || "neutral"}>{status.message}</Banner>;
}

export function EditorPanel({
  profileDraft,
  profileStatus,
  handleStatus,
  onProfileChange,
  onProfileImageChange,
  onSaveProfile,
  onResetProfile,
  disableProfileSave,
  savingProfile,
  postDraft,
  postStatus,
  onPostChange,
  onPostImageChange,
  onPostRemoveImage,
  onSavePost,
  onResetPost,
  savingPost,
  pinDraft,
  pinStatus,
  onPinChange,
  onPinImageChange,
  onPinRemoveImage,
  onSavePin,
  onResetPin,
  savingPin,
}) {
  const normalizedHandle = profileDraft.username;
  const hasPostImage = Boolean(postDraft.image_url);
  const hasPinImage = Boolean(pinDraft.image_url);

  return (
    <div className="editor-grid editor-scrapbook">
      <Card className="editor-card editor-card-profile">
        <CardHeader>
          <CardTitle>Tend your corner</CardTitle>
        </CardHeader>
        <CardContent className="stack-md">
          <p className="editor-intro">A few small shifts here can change the feeling of the whole room.</p>
          <StatusBanner status={profileStatus} />
          <div className="stack-xs">
            <Label htmlFor="display-name">Name on the wall</Label>
            <Input id="display-name" value={profileDraft.display_name} onChange={(event) => onProfileChange("display_name", event.target.value)} />
          </div>
          <div className="stack-xs">
            <Label htmlFor="username">Public handle</Label>
            <Input id="username" value={profileDraft.username} onChange={(event) => onProfileChange("username", event.target.value)} />
            <div className="field-hint">Public URL: /u/{normalizedHandle || "your_handle"}</div>
            <div className={handleStatus?.tone === "danger" ? "field-error" : "field-hint"}>
              {handleStatus?.message || "Keep it simple: lowercase letters, numbers, and underscores."}
              {handleStatus?.suggestion ? ` Try ${handleStatus.suggestion}.` : ""}
            </div>
          </div>
          <div className="stack-xs">
            <Label htmlFor="hero-title">Big welcome line</Label>
            <Input id="hero-title" value={profileDraft.hero_title} onChange={(event) => onProfileChange("hero_title", event.target.value)} />
          </div>
          <div className="stack-xs">
            <Label htmlFor="hero-subtitle">Smaller line underneath</Label>
            <Input id="hero-subtitle" value={profileDraft.hero_subtitle} onChange={(event) => onProfileChange("hero_subtitle", event.target.value)} />
          </div>
          <div className="stack-xs">
            <Label htmlFor="bio">About this room</Label>
            <Textarea id="bio" value={profileDraft.bio} onChange={(event) => onProfileChange("bio", event.target.value)} rows={5} />
          </div>
          <div className="stack-xs">
            <Label htmlFor="favorite-things">Things scattered around lately</Label>
            <Textarea
              id="favorite-things"
              value={profileDraft.favorite_things}
              onChange={(event) => onProfileChange("favorite_things", event.target.value)}
              rows={4}
            />
          </div>
          <div className="stack-xs">
            <Label htmlFor="theme-color">Wall color</Label>
            <Input id="theme-color" type="color" value={profileDraft.theme_color} onChange={(event) => onProfileChange("theme_color", event.target.value)} />
          </div>
          <div className="stack-xs">
            <Label htmlFor="profile-image">Profile photo</Label>
            <Input id="profile-image" type="file" accept="image/*" onChange={onProfileImageChange} />
            <PreviewImage src={profileDraft.avatar_url} alt="Avatar preview" heightClass="preview-avatar" />
          </div>
          <div className="editor-actions-row">
            <Button onClick={onSaveProfile} disabled={savingProfile || disableProfileSave}>
              {savingProfile ? "Saving your corner..." : "Keep these changes"}
            </Button>
            <Button variant="secondary" onClick={onResetProfile} disabled={savingProfile}>
              Undo these moves
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="stack-lg editor-stack">
        <Card className="editor-card editor-card-post">
        <CardHeader>
            <CardTitle>{postDraft.id ? "Rework a page" : "Add a new page"}</CardTitle>
        </CardHeader>
        <CardContent className="stack-md">
            <p className="editor-intro">Longer notes live here, like pages tucked between everything else on the wall.</p>
            <StatusBanner status={postStatus} />
            <div className="stack-xs">
              <Label htmlFor="post-title">Page title</Label>
              <Input id="post-title" value={postDraft.title} onChange={(event) => onPostChange("title", event.target.value)} />
            </div>
            <div className="stack-xs">
              <Label htmlFor="post-body">What you want to leave here</Label>
              <Textarea id="post-body" value={postDraft.body} onChange={(event) => onPostChange("body", event.target.value)} rows={8} />
            </div>
            <div className="stack-xs">
              <Label htmlFor="post-image">Photo for this page</Label>
              <Input id="post-image" type="file" accept="image/*" onChange={onPostImageChange} />
              <PreviewImage src={postDraft.image_url} alt="Post preview" heightClass="preview-media" />
              {hasPostImage ? (
                <Button variant="ghost" onClick={onPostRemoveImage} type="button">
                  Remove image
                </Button>
              ) : null}
            </div>
            <div className="editor-actions-row">
              <Button onClick={onSavePost} disabled={savingPost}>
                {savingPost ? "Saving this page..." : postDraft.id ? "Keep this version" : "Add this page"}
              </Button>
              <Button variant="secondary" onClick={onResetPost} disabled={savingPost}>
                {postDraft.id ? "Stop editing" : "Clear it"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="editor-card editor-card-note">
        <CardHeader>
            <CardTitle>{pinDraft.id ? "Shift a sticky note" : "Add a sticky note"}</CardTitle>
        </CardHeader>
        <CardContent className="stack-md">
            <p className="editor-intro">Small scraps, reminders, little moods, and quick things you want within reach.</p>
            <StatusBanner status={pinStatus} />
            <div className="stack-xs">
              <Label htmlFor="pin-text">What should it say?</Label>
              <Input id="pin-text" value={pinDraft.text} onChange={(event) => onPinChange("text", event.target.value)} />
            </div>
            <div className="stack-xs">
              <Label htmlFor="pin-image">Image for the note</Label>
              <Input id="pin-image" type="file" accept="image/*" onChange={onPinImageChange} />
              <PreviewImage src={pinDraft.image_url} alt="Sticky note preview" heightClass="preview-media" />
              {hasPinImage ? (
                <Button variant="ghost" onClick={onPinRemoveImage} type="button">
                  Remove image
                </Button>
              ) : null}
            </div>
            <div className="editor-actions-row">
              <Button onClick={onSavePin} disabled={savingPin}>
                {savingPin ? "Saving note..." : pinDraft.id ? "Keep this note" : "Put up this note"}
              </Button>
              <Button variant="secondary" onClick={onResetPin} disabled={savingPin}>
                {pinDraft.id ? "Stop editing" : "Clear it"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
