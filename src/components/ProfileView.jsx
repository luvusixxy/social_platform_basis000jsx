import React from "react";
import { formatDate, hashString } from "../lib/utils";
import { Banner, Button, Card, CardContent, CardHeader, CardTitle, Input } from "./ui";

const MODE_STRENGTH = {
  tidy: { x: 10, y: 8, rotate: 0.9, scale: 0.012, overlap: "layout-overlap-tidy" },
  relaxed: { x: 22, y: 16, rotate: 2.1, scale: 0.02, overlap: "layout-overlap-relaxed" },
  messy: { x: 34, y: 24, rotate: 3.2, scale: 0.028, overlap: "layout-overlap-messy" },
};

function EmptyState({ title, body }) {
  return (
    <div className="empty-state">
      <div className="empty-kicker">A quiet little spot</div>
      <h3 className="empty-title">{title}</h3>
      <p className="empty-copy">{body}</p>
    </div>
  );
}

function createPlacementStyle(id, index, kind, layoutMode) {
  const strength = MODE_STRENGTH[layoutMode] || MODE_STRENGTH.relaxed;
  const seed = hashString(`${kind}:${id}:${index}`);
  const directionX = seed % 2 === 0 ? 1 : -1;
  const directionR = seed % 3 === 0 ? 1 : -1;
  const offsetX = ((seed % 11) / 10) * strength.x * directionX;
  const offsetY = (((seed >> 1) % 7) / 10) * strength.y + index * (layoutMode === "messy" ? 3 : layoutMode === "relaxed" ? 2 : 1);
  const rotate = (((seed >> 2) % 10) / 10) * strength.rotate * directionR;
  const scale = 1 + ((((seed >> 3) % 8) / 10) * strength.scale - strength.scale / 2);
  const zIndex = 2 + (seed % 5);
  const shadow = 20 + (seed % 10);

  return {
    "--item-x": `${offsetX}px`,
    "--item-y": `${offsetY}px`,
    "--item-rotate": `${rotate}deg`,
    "--item-scale": scale,
    "--item-z": zIndex,
    "--item-shadow": `${shadow}px`,
  };
}

function BlogPostCard({ post, canEdit, onEdit, onDelete, index, layoutMode }) {
  const placementStyle = createPlacementStyle(post.id, index, "post", layoutMode);

  return (
    <article className="post-card collage-post placed-item" style={placementStyle}>
      <div className="placement-anchor" />
      {post.image_url ? <img src={post.image_url} alt={post.title || "Post image"} className="media media-post" /> : null}
      <div className="post-topline">
        <div>
          <h3 className="post-title">{post.title || "Untitled post"}</h3>
          <p className="meta-copy">{formatDate(post.created_at)}</p>
        </div>
        {canEdit ? (
          <div className="inline-actions">
            <Button variant="secondary" onClick={() => onEdit(post)}>
              Rearrange
            </Button>
            <Button variant="ghost" onClick={() => onDelete(post.id)}>
              Remove
            </Button>
          </div>
        ) : null}
      </div>
      <p className="body-copy">{post.body}</p>
    </article>
  );
}

function StickyNoteCard({ pin, canEdit, onEdit, onDelete, index, layoutMode }) {
  const placementStyle = createPlacementStyle(pin.id, index, "note", layoutMode);

  return (
    <div className="sticky-note placed-item" style={placementStyle}>
      <div className="placement-anchor placement-anchor-note" />
      {pin.image_url ? <img src={pin.image_url} alt={pin.text || "Sticky note image"} className="media media-pin" /> : null}
      {pin.text ? <p className="pin-copy">{pin.text}</p> : null}
      {canEdit ? (
        <div className="inline-actions">
          <Button variant="secondary" onClick={() => onEdit(pin)}>
            Tweak
          </Button>
          <Button variant="ghost" onClick={() => onDelete(pin.id)}>
            Remove
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function LayoutModes({ layoutMode, onLayoutModeChange }) {
  const options = ["tidy", "relaxed", "messy"];

  return (
    <div className="layout-mode-row" aria-label="Arrangement style">
      <div className="layout-mode-label">Arrangement mood</div>
      <div className="layout-mode-buttons">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            className={`layout-mode-button ${layoutMode === option ? "layout-mode-button-active" : ""}`}
            onClick={() => onLayoutModeChange(option)}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

function SearchStrip({ searchQuery, searchResults, searchLoading, searchMessage, onSearchQueryChange, onOpenProfile }) {
  return (
    <div className="search-strip">
      <div className="search-strip-copy">
        <div className="eyebrow">Find another room</div>
        <div className="search-strip-title">Look up a handle or name</div>
      </div>
      <div className="search-strip-controls">
        <Input
          value={searchQuery}
          onChange={(event) => onSearchQueryChange(event.target.value)}
          placeholder="Search for another room"
          aria-label="Search for another user"
        />
        {searchLoading ? <div className="meta-copy">Looking around...</div> : null}
        {searchMessage ? <div className="meta-copy">{searchMessage}</div> : null}
        {searchResults.length > 0 ? (
          <div className="search-results">
            {searchResults.map((result) => (
              <button key={result.id} type="button" className="search-result" onClick={() => onOpenProfile(result.username)}>
                <img src={result.avatar_url} alt={result.display_name || result.username} className="search-result-avatar" />
                <div className="search-result-copy">
                  <div className="search-result-title">{result.display_name || result.username}</div>
                  <div className="search-result-handle">@{result.username}</div>
                </div>
                <span className="search-result-link">Open</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function ProfileView({
  profile,
  posts,
  pins,
  isOwner,
  viewerIsOwner,
  showEditor,
  onToggleEditor,
  postsLoading,
  pinsLoading,
  profileLoading,
  error,
  emptyMessage,
  children,
  onEditPost,
  onDeletePost,
  onEditPin,
  onDeletePin,
  layoutMode,
  onLayoutModeChange,
  showSearch,
  searchQuery,
  searchResults,
  searchLoading,
  searchMessage,
  onSearchQueryChange,
  onOpenProfile,
  followers,
  followEnabled,
  canFollow,
  isFollowing,
  followLoading,
  onToggleFollow,
}) {
  const background = profile?.theme_color || "#f4f4f5";
  const overlapClass = MODE_STRENGTH[layoutMode]?.overlap || MODE_STRENGTH.relaxed.overlap;

  return (
    <div className="page-shell" style={{ background }}>
      <div className="page-inner">
        <div className="topbar">
          <div>
            <div className="eyebrow">Personal corner</div>
            <div className="page-handle">@{profile?.username || "profile"}</div>
          </div>
          {isOwner ? (
            <Button onClick={onToggleEditor}>{showEditor ? "Step back into the room" : "Move things around"}</Button>
          ) : null}
        </div>

        {showSearch ? (
          <SearchStrip
            searchQuery={searchQuery}
            searchResults={searchResults}
            searchLoading={searchLoading}
            searchMessage={searchMessage}
            onSearchQueryChange={onSearchQueryChange}
            onOpenProfile={onOpenProfile}
          />
        ) : null}

        {isOwner ? <LayoutModes layoutMode={layoutMode} onLayoutModeChange={onLayoutModeChange} /> : null}

        {error ? <Banner tone="danger">{error}</Banner> : null}
        {profileLoading ? <Banner>Loading this room...</Banner> : null}

        <div className={`main-grid scrapbook-grid ${overlapClass}`}>
          <div className="stack-lg scrapbook-main">
            <section className="hero-card hero-room-card">
              <div className="hero-row">
                <img src={profile?.avatar_url} alt={profile?.display_name || profile?.username} className="avatar" />
                <div className="stack-sm">
                  <h1 className="hero-title">{profile?.hero_title}</h1>
                  <p className="hero-subtitle">{profile?.hero_subtitle}</p>
                  <p className="body-copy">{profile?.bio}</p>
                  {followEnabled ? (
                    <div className="hero-social-row">
                      <div className="social-pill">
                        {followers} {followers === 1 ? "follower" : "followers"}
                      </div>
                      {canFollow ? (
                        <Button variant={isFollowing ? "secondary" : "primary"} onClick={onToggleFollow} disabled={followLoading}>
                          {followLoading ? "Holding onto this room..." : isFollowing ? "Following" : "Follow this room"}
                        </Button>
                      ) : viewerIsOwner ? (
                        <div className="meta-copy">This one is yours.</div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            </section>

            <section className="section-card scrapbook-pages">
              <div className="section-head">
                <h2 className="section-title">Pages from the room</h2>
                <div className="meta-copy">{posts.length} tucked here</div>
              </div>
              {postsLoading ? <Banner>Loading pages...</Banner> : null}
              {!postsLoading && posts.length === 0 ? (
                <EmptyState title="No pages are hanging here yet" body={emptyMessage?.posts || "No posts yet."} />
              ) : null}
              <div className="stack-md collage-posts">
                {posts.map((post, index) => (
                  <BlogPostCard key={post.id} post={post} index={index} layoutMode={layoutMode} canEdit={isOwner} onEdit={onEditPost} onDelete={onDeletePost} />
                ))}
              </div>
            </section>
          </div>

          <div className="stack-lg scrapbook-side">
            <Card className="about-card soft-card placed-panel placed-panel-about">
              <CardHeader>
                <CardTitle>A little about this place</CardTitle>
              </CardHeader>
              <CardContent className="stack-md">
                <div>
                  <div className="info-label">Handle</div>
                  <div className="info-value">@{profile?.username}</div>
                </div>
                <div>
                  <div className="info-label">Things around lately</div>
                  <div className="body-copy">{profile?.favorite_things || "Still adding details here."}</div>
                </div>
              </CardContent>
            </Card>

            <Card className="sticky-notes-card soft-card overlap-card placed-panel placed-panel-notes">
              <CardHeader>
                <CardTitle>Sticky notes on the wall</CardTitle>
              </CardHeader>
              <CardContent>
                {pinsLoading ? <Banner>Loading sticky notes...</Banner> : null}
                {!pinsLoading && pins.length === 0 ? (
                  <EmptyState title="No sticky notes are up yet" body={emptyMessage?.pins || "No sticky notes yet."} />
                ) : null}
                <div className="sticky-notes-grid">
                  {pins.map((pin, index) => (
                    <StickyNoteCard key={pin.id} pin={pin} index={index} layoutMode={layoutMode} canEdit={isOwner} onEdit={onEditPin} onDelete={onDeletePin} />
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {showEditor ? children : null}
      </div>
    </div>
  );
}
