import React, { useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, useNavigate, useParams } from "react-router-dom";
import { AuthPanel } from "./components/AuthPanel";
import { EditorPanel } from "./components/EditorPanel";
import { OnboardingPanel } from "./components/OnboardingPanel";
import { ProfileView } from "./components/ProfileView";
import { Banner, Button } from "./components/ui";
import { DEFAULT_PINS, DEFAULT_POSTS, DEFAULT_PROFILE } from "./lib/constants";
import { fileExtension, normalizeUsername, suggestUsername, validateUsername } from "./lib/utils";
import { hasSupabaseEnv, supabase } from "./lib/supabase";

const emptyPost = { id: "", title: "", body: "", imageFile: null, image_path: "", image_url: "", removeImage: false };
const emptyPin = { id: "", text: "", imageFile: null, image_path: "", image_url: "", removeImage: false };
const emptyStatus = { profile: null, post: null, pin: null };
const DEFAULT_LAYOUT_MODE = "relaxed";

function isMissingFollowsError(error) {
  const message = error?.message || "";
  return message.includes("follows") && (message.includes("does not exist") || message.includes("Could not find the table"));
}

function isUsernameConflictError(error) {
  const message = error?.message || "";
  return message.includes("username") && (message.includes("duplicate key") || message.includes("already taken") || message.includes("already exists"));
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRoute />} />
      <Route path="/edit" element={<EditRoute />} />
      <Route path="/u/:username" element={<PublicRoute />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function RootRoute() {
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadSession() {
      if (!supabase) {
        setAuthLoading(false);
        return;
      }

      const { data } = await supabase.auth.getSession();
      if (isMounted) {
        setSession(data.session);
        setAuthLoading(false);
      }
    }

    loadSession();

    if (!supabase) {
      return () => {
        isMounted = false;
      };
    }

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (isMounted) {
        setSession(nextSession);
        setAuthLoading(false);
      }
    });

    return () => {
      isMounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  async function handleSignIn(credentials) {
    if (!supabase) return;
    setAuthBusy(true);
    setAuthError("");
    const { error } = await supabase.auth.signInWithPassword(credentials);
    setAuthBusy(false);
    if (error) {
      setAuthError(error.message);
    }
  }

  async function handleSignUp(credentials) {
    if (!supabase) return;
    setAuthBusy(true);
    setAuthError("");
    const normalizedUsername = normalizeUsername(credentials.username);
    const validationError = validateUsername(normalizedUsername);

    if (validationError) {
      setAuthBusy(false);
      setAuthError(validationError);
      return;
    }

    const availability = await checkUsernameAvailability(normalizedUsername);
    if (!availability.available) {
      setAuthBusy(false);
      setAuthError(`That handle is already taken.${availability.suggestion ? ` Try ${availability.suggestion}.` : ""}`);
      return;
    }

    const { error } = await supabase.auth.signUp({
      email: credentials.email,
      password: credentials.password,
      options: {
        data: {
          username: normalizedUsername,
          display_name: normalizedUsername,
        },
      },
    });
    setAuthBusy(false);
    if (error) {
      setAuthError(error.message);
      return;
    }
    setAuthError("Account created. If email confirmation is enabled in Supabase, confirm your email before signing in.");
  }

  async function checkUsernameAvailability(username) {
    if (!supabase) return { available: false, suggestion: "" };
    const normalized = normalizeUsername(username);
    const validationError = validateUsername(normalized);
    if (validationError) {
      return { available: false, suggestion: "" };
    }

    const result = await supabase.from("profiles").select("id", { count: "exact", head: true }).eq("username", normalized);
    if (result.error) {
      return { available: false, suggestion: suggestUsername(normalized) };
    }

    return {
      available: (result.count || 0) === 0,
      suggestion: (result.count || 0) === 0 ? "" : suggestUsername(normalized),
    };
  }

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
  }

  if (authLoading) {
    return (
      <div className="center-shell">
        <Banner>Checking your session...</Banner>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="page-shell" style={{ background: DEFAULT_PROFILE.theme_color }}>
        <div className="page-inner home-grid-simple">
          <section className="hero-card">
            <div className="stack-sm">
              <div className="eyebrow">Personal corner</div>
              <h1 className="hero-title">{DEFAULT_PROFILE.hero_title}</h1>
              <p className="hero-subtitle">{DEFAULT_PROFILE.hero_subtitle}</p>
              <p className="body-copy">{DEFAULT_PROFILE.bio}</p>
              <div className="preview-link">Public page format: <code>/u/your-handle</code></div>
            </div>
          </section>
          <AuthPanel
            onSignIn={handleSignIn}
            onSignUp={handleSignUp}
            checkUsernameAvailability={checkUsernameAvailability}
            disabled={authBusy}
            authError={authError}
            hasSupabaseEnv={hasSupabaseEnv}
          />
        </div>
      </div>
    );
  }

  return (
    <ProfileWorkspace
      session={session}
      isPublic
      onSignOut={handleSignOut}
      onNavigatePublic={(nextUsername) => navigate(`/u/${nextUsername}`)}
      onNavigatePublicHome={() => navigate("/")}
      onNavigateEdit={() => navigate("/edit")}
    />
  );
}

function PublicRoute() {
  const navigate = useNavigate();
  const { username = "" } = useParams();
  const [session, setSession] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function loadSession() {
      if (!supabase) return;
      const { data } = await supabase.auth.getSession();
      if (isMounted) {
        setSession(data.session);
      }
    }

    loadSession();

    if (!supabase) {
      return () => {
        isMounted = false;
      };
    }

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (isMounted) {
        setSession(nextSession);
      }
    });

    return () => {
      isMounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    navigate("/");
  }

  return (
    <ProfileWorkspace
      session={session}
      username={normalizeUsername(username)}
      isPublic
      onSignOut={handleSignOut}
      onNavigatePublic={(nextUsername) => navigate(`/u/${nextUsername}`)}
      onNavigatePublicHome={() => navigate("/")}
      onNavigateEdit={() => navigate("/edit")}
    />
  );
}

function EditRoute() {
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadSession() {
      if (!supabase) {
        setAuthLoading(false);
        return;
      }

      const { data } = await supabase.auth.getSession();
      if (isMounted) {
        setSession(data.session);
        setAuthLoading(false);
      }
    }

    loadSession();

    if (!supabase) {
      return () => {
        isMounted = false;
      };
    }

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (isMounted) {
        setSession(nextSession);
        setAuthLoading(false);
      }
    });

    return () => {
      isMounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    navigate("/");
  }

  if (authLoading) {
    return (
      <div className="center-shell">
        <Banner>Checking your session...</Banner>
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/" replace />;
  }

  return (
    <ProfileWorkspace
      session={session}
      isPublic={false}
      onSignOut={handleSignOut}
      onNavigatePublic={(nextUsername) => navigate(`/u/${nextUsername}`)}
      onNavigatePublicHome={() => navigate("/")}
      onNavigateEdit={() => navigate("/edit")}
    />
  );
}

function ProfileWorkspace({ session, username, isPublic, onSignOut, onNavigatePublic, onNavigatePublicHome, onNavigateEdit }) {
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [posts, setPosts] = useState(DEFAULT_POSTS);
  const [pins, setPins] = useState(DEFAULT_PINS);
  const [loading, setLoading] = useState({ profile: true, posts: true, pins: true });
  const [error, setError] = useState("");
  const [showEditor, setShowEditor] = useState(false);
  const [saving, setSaving] = useState({ profile: false, post: false, pin: false });
  const [status, setStatus] = useState(emptyStatus);
  const [profileDraft, setProfileDraft] = useState(DEFAULT_PROFILE);
  const [postDraft, setPostDraft] = useState(emptyPost);
  const [pinDraft, setPinDraft] = useState(emptyPin);
  const [layoutMode, setLayoutMode] = useState(DEFAULT_LAYOUT_MODE);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [social, setSocial] = useState({ followers: 0, isFollowing: false, followLoading: false, followEnabled: true });
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchMessage, setSearchMessage] = useState("");
  const [profileUsernameStatus, setProfileUsernameStatus] = useState({ state: "idle", tone: "neutral", message: "", suggestion: "" });

  const ownerId = session?.user?.id || null;
  const isSignedIn = Boolean(ownerId);
  const isOwner = Boolean(ownerId && profile?.id === ownerId);
  const canManage = isOwner && !isPublic;
  const isViewingOwnPublicPage = Boolean(isPublic && isOwner);
  const isViewingAnotherPublicPage = Boolean(isPublic && isSignedIn && profile?.id && profile.id !== ownerId);
  const showEditModeAction = isViewingOwnPublicPage;
  const showReturnToCorner = isViewingAnotherPublicPage;
  const layoutStorageKey = profile?.username ? `arrangement-mode:${profile.username}` : null;

  useEffect(() => {
    if (!layoutStorageKey || typeof window === "undefined") return;
    const savedMode = window.localStorage.getItem(layoutStorageKey);
    if (savedMode === "tidy" || savedMode === "relaxed" || savedMode === "messy") {
      setLayoutMode(savedMode);
      return;
    }
    setLayoutMode(DEFAULT_LAYOUT_MODE);
  }, [layoutStorageKey]);

  function handleLayoutModeChange(nextMode) {
    setLayoutMode(nextMode);
    if (layoutStorageKey && typeof window !== "undefined") {
      window.localStorage.setItem(layoutStorageKey, nextMode);
    }
  }

  async function checkUsernameAvailability(username, excludeId) {
    if (!supabase) return { available: false, suggestion: "" };
    const normalized = normalizeUsername(username);
    const validationError = validateUsername(normalized);

    if (validationError) {
      return { available: false, suggestion: "" };
    }

    let query = supabase.from("profiles").select("id", { count: "exact", head: true }).eq("username", normalized);
    if (excludeId) {
      query = query.neq("id", excludeId);
    }

    const result = await query;
    if (result.error) {
      return { available: false, suggestion: suggestUsername(normalized) };
    }

    return {
      available: (result.count || 0) === 0,
      suggestion: (result.count || 0) === 0 ? "" : suggestUsername(normalized),
    };
  }

  useEffect(() => {
    let active = true;

    async function loadData() {
      if (!supabase) {
        setLoading({ profile: false, posts: false, pins: false });
        return;
      }

      try {
        setError("");
        setLoading({ profile: true, posts: true, pins: true });

        let resolvedProfile = null;

        if (isPublic && username) {
          const profileResult = await supabase.from("profiles").select("*").eq("username", username).single();
          if (profileResult.error) throw profileResult.error;
          resolvedProfile = profileResult.data;
        } else if (ownerId) {
          const profileResult = await supabase.from("profiles").select("*").eq("id", ownerId).maybeSingle();
          if (profileResult.error) throw profileResult.error;

          if (!profileResult.data) {
            const seededUsername = normalizeUsername(session?.user?.user_metadata?.username || "");
            const seededDisplayName = (session?.user?.user_metadata?.display_name || seededUsername || "").trim();
            const onboardingDraft = {
              id: ownerId,
              ...DEFAULT_PROFILE,
              username: seededUsername,
              display_name: seededDisplayName || seededUsername || DEFAULT_PROFILE.display_name,
            };

            if (!active) return;
            setNeedsOnboarding(true);
            setProfile(onboardingDraft);
            setProfileDraft(onboardingDraft);
            setPosts([]);
            setPins([]);
            setSocial({ followers: 0, isFollowing: false, followLoading: false, followEnabled: true });
            return;
          } else {
            resolvedProfile = profileResult.data;
          }
        }

        if (!resolvedProfile) {
          throw new Error(isPublic ? "Profile not found." : "Could not load your profile.");
        }

        const [postsResult, pinsResult] = await Promise.all([
          supabase.from("posts").select("*").eq("profile_id", resolvedProfile.id).order("created_at", { ascending: false }),
          supabase.from("pins").select("*").eq("profile_id", resolvedProfile.id).order("created_at", { ascending: false }),
        ]);

        if (postsResult.error) throw postsResult.error;
        if (pinsResult.error) throw pinsResult.error;
        if (!active) return;

        const nextProfile = { ...DEFAULT_PROFILE, ...resolvedProfile };
        setNeedsOnboarding(false);
        setProfile(nextProfile);
        setProfileDraft(nextProfile);
        setPosts(postsResult.data || []);
        setPins(pinsResult.data || []);

        let nextSocial = { followers: 0, isFollowing: false, followLoading: false, followEnabled: true };
        try {
          const followersResult = await supabase.from("follows").select("following_id", { count: "exact", head: true }).eq("following_id", resolvedProfile.id);
          if (followersResult.error) throw followersResult.error;
          nextSocial.followers = followersResult.count || 0;

          if (ownerId && ownerId !== resolvedProfile.id) {
            const followingResult = await supabase
              .from("follows")
              .select("follower_id", { count: "exact", head: true })
              .eq("follower_id", ownerId)
              .eq("following_id", resolvedProfile.id);
            if (followingResult.error) throw followingResult.error;
            nextSocial.isFollowing = (followingResult.count || 0) > 0;
          }
        } catch (socialError) {
          if (isMissingFollowsError(socialError)) {
            nextSocial = { followers: 0, isFollowing: false, followLoading: false, followEnabled: false };
          } else {
            throw socialError;
          }
        }

        setSocial(nextSocial);
      } catch (nextError) {
        if (!active) return;
        setError(nextError.message || "Something went wrong while loading this profile.");
      } finally {
        if (active) {
          setLoading({ profile: false, posts: false, pins: false });
        }
      }
    }

    loadData();

    return () => {
      active = false;
    };
  }, [isPublic, ownerId, username]);

  useEffect(() => {
    let active = true;
    const trimmedQuery = searchQuery.trim();

    if (!supabase) {
      setSearchResults([]);
      setSearchLoading(false);
      setSearchMessage("");
      return () => {
        active = false;
      };
    }

    if (trimmedQuery.length === 0) {
      setSearchResults([]);
      setSearchLoading(false);
      setSearchMessage("");
      return () => {
        active = false;
      };
    }

    if (trimmedQuery.length < 2) {
      setSearchResults([]);
      setSearchLoading(false);
      setSearchMessage("Use at least 2 letters to look for another room.");
      return () => {
        active = false;
      };
    }

    const safeQuery = trimmedQuery.replace(/[^a-zA-Z0-9_ -]/g, "").trim();
    if (!safeQuery) {
      setSearchResults([]);
      setSearchLoading(false);
      setSearchMessage("Try a handle or display name.");
      return () => {
        active = false;
      };
    }

    const timer = window.setTimeout(async () => {
      setSearchLoading(true);
      setSearchMessage("");

      const pattern = `%${safeQuery.replace(/\s+/g, "%")}%`;
      let query = supabase
        .from("profiles")
        .select("id, username, display_name, avatar_url")
        .or(`username.ilike.${pattern},display_name.ilike.${pattern}`)
        .order("username", { ascending: true })
        .limit(6);

      if (ownerId) {
        query = query.neq("id", ownerId);
      }

      const result = await query;

      if (!active) return;

      setSearchLoading(false);
      if (result.error) {
        setSearchResults([]);
        setSearchMessage(result.error.message || "Search is having a quiet moment.");
        return;
      }

      setSearchResults(result.data || []);
      setSearchMessage((result.data || []).length === 0 ? "No rooms matched that search yet." : "");
    }, 220);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [ownerId, searchQuery]);

  useEffect(() => {
    let active = true;
    const normalized = normalizeUsername(profileDraft.username);
    const validationError = validateUsername(profileDraft.username);

    if (!ownerId || isPublic) {
      setProfileUsernameStatus({ state: "idle", tone: "neutral", message: "", suggestion: "" });
      return () => {
        active = false;
      };
    }

    if (validationError) {
      setProfileUsernameStatus({ state: "invalid", tone: "danger", message: validationError, suggestion: "" });
      return () => {
        active = false;
      };
    }

    if (!needsOnboarding && normalized === profile.username) {
      setProfileUsernameStatus({
        state: "current",
        tone: "neutral",
        message: "This handle is already yours and points to your public page.",
        suggestion: "",
      });
      return () => {
        active = false;
      };
    }

    setProfileUsernameStatus({ state: "checking", tone: "neutral", message: "Checking whether this handle is free...", suggestion: "" });

    const timer = window.setTimeout(async () => {
      const result = await checkUsernameAvailability(normalized, needsOnboarding ? null : ownerId);
      if (!active) return;

      if (result.available) {
        setProfileUsernameStatus({ state: "available", tone: "success", message: "That handle is available to use.", suggestion: "" });
        return;
      }

      setProfileUsernameStatus({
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
  }, [ownerId, isPublic, needsOnboarding, profile.username, profileDraft.username]);

  const emptyMessage = useMemo(
    () => ({
      posts: canManage
        ? "Write the first page for this room. A longer note, a photo dump, or a little diary entry would all fit naturally here."
        : "No pages are hanging here yet. Check back soon for writing, photos, and small updates.",
      pins: canManage
        ? "Add a few sticky notes so the wall starts feeling lived in. Little reminders, references, and moods all work well."
        : "No sticky notes are up yet. This wall will fill out as new little scraps and images are added.",
    }),
    [canManage]
  );

  function updateStatus(section, nextStatus) {
    setStatus((current) => ({ ...current, [section]: nextStatus }));
  }

  function clearGlobalError() {
    setError("");
  }

  function resetProfileDraft() {
    setProfileDraft(profile);
    updateStatus("profile", null);
  }

  function resetPostDraft() {
    setPostDraft(emptyPost);
    updateStatus("post", null);
  }

  function resetPinDraft() {
    setPinDraft(emptyPin);
    updateStatus("pin", null);
  }

  function handleProfileChange(field, value) {
    clearGlobalError();
    updateStatus("profile", null);
    setProfileDraft((current) => ({
      ...current,
      [field]: field === "username" ? normalizeUsername(value) : value,
    }));
  }

  function handlePostChange(field, value) {
    clearGlobalError();
    updateStatus("post", null);
    setPostDraft((current) => ({ ...current, [field]: value }));
  }

  function handlePinChange(field, value) {
    clearGlobalError();
    updateStatus("pin", null);
    setPinDraft((current) => ({ ...current, [field]: value }));
  }

  function handleSearchOpen(nextUsername) {
    setSearchQuery("");
    setSearchResults([]);
    setSearchMessage("");
    onNavigatePublic?.(nextUsername);
  }

  function handleProfileImageChange(event) {
    const file = event.target.files?.[0] || null;
    clearGlobalError();
    updateStatus("profile", file ? { tone: "neutral", message: "Photo chosen. Save your corner to keep it." } : null);
    setProfileDraft((current) => ({
      ...current,
      avatarFile: file,
      avatar_url: file ? URL.createObjectURL(file) : profile.avatar_url,
    }));
  }

  function handlePostImageChange(event) {
    const file = event.target.files?.[0] || null;
    clearGlobalError();
    updateStatus("post", file ? { tone: "neutral", message: "Image chosen. Save this page to pin it in place." } : null);
    setPostDraft((current) => ({
      ...current,
      imageFile: file,
      image_url: file ? URL.createObjectURL(file) : current.image_url,
      removeImage: false,
    }));
  }

  function handlePostRemoveImage() {
    clearGlobalError();
    updateStatus("post", { tone: "neutral", message: "Image lifted out of the draft. Save this page to make it stick." });
    setPostDraft((current) => ({
      ...current,
      imageFile: null,
      image_path: "",
      image_url: "",
      removeImage: true,
    }));
  }

  function handlePinImageChange(event) {
    const file = event.target.files?.[0] || null;
    clearGlobalError();
    updateStatus("pin", file ? { tone: "neutral", message: "Image chosen. Save this sticky note to place it on the wall." } : null);
    setPinDraft((current) => ({
      ...current,
      imageFile: file,
      image_url: file ? URL.createObjectURL(file) : current.image_url,
      removeImage: false,
    }));
  }

  function handlePinRemoveImage() {
    clearGlobalError();
    updateStatus("pin", { tone: "neutral", message: "Image lifted off this sticky note. Save to keep the change." });
    setPinDraft((current) => ({
      ...current,
      imageFile: null,
      image_path: "",
      image_url: "",
      removeImage: true,
    }));
  }

  async function uploadToBucket(bucket, file, ownerKey) {
    if (!supabase || !file || !ownerKey) return { path: "", url: "" };

    const extension = fileExtension(file.name);
    const filePath = `${ownerKey}/${bucket}-${Date.now()}.${extension}`;
    const uploadResult = await supabase.storage.from(bucket).upload(filePath, file, { upsert: true });
    if (uploadResult.error) throw uploadResult.error;

    const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
    return { path: filePath, url: data.publicUrl };
  }

  async function handleSaveProfile() {
    if (!supabase || !ownerId) return;
    const validationError = validateUsername(profileDraft.username);
    if (validationError) {
      updateStatus("profile", { tone: "danger", message: validationError });
      return;
    }

    if (profileUsernameStatus.state === "taken") {
      updateStatus("profile", { tone: "danger", message: "That handle is already taken. Pick another before saving." });
      return;
    }

    if (profileUsernameStatus.state === "checking") {
      updateStatus("profile", { tone: "neutral", message: "Still checking that handle. Give it one second." });
      return;
    }

    setSaving((current) => ({ ...current, profile: true }));
    clearGlobalError();
    updateStatus("profile", { tone: "neutral", message: profileDraft.avatarFile ? "Hanging your new photo and saving this corner..." : "Saving this corner..." });

    try {
      let avatarData = { path: profile.avatar_path || "", url: profile.avatar_url || DEFAULT_PROFILE.avatar_url };

      if (profileDraft.avatarFile) {
        avatarData = await uploadToBucket("avatars", profileDraft.avatarFile, ownerId);
      }

      const payload = {
        id: ownerId,
        username: normalizeUsername(profileDraft.username || profileDraft.display_name || "profile"),
        display_name: (profileDraft.display_name || normalizeUsername(profileDraft.username) || "profile").trim(),
        bio: profileDraft.bio || "",
        theme_color: profileDraft.theme_color || DEFAULT_PROFILE.theme_color,
        hero_title: profileDraft.hero_title || "",
        hero_subtitle: profileDraft.hero_subtitle || "",
        favorite_things: profileDraft.favorite_things || "",
        avatar_path: avatarData.path,
        avatar_url: avatarData.url,
      };

      const result = await supabase.from("profiles").upsert(payload).select("*").single();
      if (result.error) throw result.error;

      const nextProfile = { ...DEFAULT_PROFILE, ...result.data };
      setNeedsOnboarding(false);
      setProfile(nextProfile);
      setProfileDraft(nextProfile);
      updateStatus("profile", { tone: "success", message: needsOnboarding ? "Your handle is claimed and your corner is ready." : "Your corner has been rearranged and saved." });
    } catch (nextError) {
      const message = isUsernameConflictError(nextError)
        ? `That handle is already taken.${suggestUsername(profileDraft.username) ? ` Try ${suggestUsername(profileDraft.username)}.` : ""}`
        : nextError.message || "Could not save your profile.";
      setError(message);
      if (isUsernameConflictError(nextError)) {
        setProfileUsernameStatus({
          state: "taken",
          tone: "danger",
          message: "That handle is already taken.",
          suggestion: suggestUsername(profileDraft.username),
        });
      }
      updateStatus("profile", { tone: "danger", message });
    } finally {
      setSaving((current) => ({ ...current, profile: false }));
    }
  }

  async function handleSavePost() {
    if (!supabase || !ownerId) return;
    if (!postDraft.title.trim() && !postDraft.body.trim()) {
      updateStatus("post", { tone: "danger", message: "Give this page a title or a few words before saving it." });
      return;
    }

    setSaving((current) => ({ ...current, post: true }));
    clearGlobalError();
    updateStatus("post", { tone: "neutral", message: postDraft.imageFile ? "Pinning in the image and saving this page..." : "Saving this page..." });

    try {
      const previousImagePath = postDraft.id ? postDraft.image_path : "";
      let image = { path: postDraft.image_path || "", url: postDraft.image_url || "" };

      if (postDraft.removeImage) {
        image = { path: "", url: "" };
      } else if (postDraft.imageFile) {
        image = await uploadToBucket("media", postDraft.imageFile, ownerId);
      }

      const payload = {
        id: postDraft.id || undefined,
        profile_id: ownerId,
        title: postDraft.title.trim(),
        body: postDraft.body.trim(),
        image_path: image.path,
        image_url: image.url,
      };

      const result = await supabase.from("posts").upsert(payload).select("*").single();
      if (result.error) throw result.error;

      if (postDraft.removeImage && previousImagePath) {
        await supabase.storage.from("media").remove([previousImagePath]);
      }

      setPosts((current) => [result.data, ...current.filter((item) => item.id !== result.data.id)]);
      updateStatus("post", { tone: "success", message: postDraft.id ? "This page has been updated." : "A new page has been added to the room." });
      setPostDraft(emptyPost);
    } catch (nextError) {
      const message = nextError.message || "Could not save the post.";
      setError(message);
      updateStatus("post", { tone: "danger", message });
    } finally {
      setSaving((current) => ({ ...current, post: false }));
    }
  }

  async function handleSavePin() {
    if (!supabase || !ownerId) return;
    if (!pinDraft.text.trim() && !pinDraft.imageFile && !pinDraft.image_url) {
      updateStatus("pin", { tone: "danger", message: "Leave a little note or image before saving it." });
      return;
    }

    setSaving((current) => ({ ...current, pin: true }));
    clearGlobalError();
    updateStatus("pin", { tone: "neutral", message: pinDraft.imageFile ? "Taping this sticky note into place..." : "Saving this sticky note..." });

    try {
      const previousImagePath = pinDraft.id ? pinDraft.image_path : "";
      let image = { path: pinDraft.image_path || "", url: pinDraft.image_url || "" };

      if (pinDraft.removeImage) {
        image = { path: "", url: "" };
      } else if (pinDraft.imageFile) {
        image = await uploadToBucket("media", pinDraft.imageFile, ownerId);
      }

      const payload = {
        id: pinDraft.id || undefined,
        profile_id: ownerId,
        text: pinDraft.text.trim(),
        image_path: image.path,
        image_url: image.url,
      };

      const result = await supabase.from("pins").upsert(payload).select("*").single();
      if (result.error) throw result.error;

      if (pinDraft.removeImage && previousImagePath) {
        await supabase.storage.from("media").remove([previousImagePath]);
      }

      setPins((current) => [result.data, ...current.filter((item) => item.id !== result.data.id)]);
      updateStatus("pin", { tone: "success", message: pinDraft.id ? "Sticky note updated." : "A new sticky note is up on the wall." });
      setPinDraft(emptyPin);
    } catch (nextError) {
      const message = nextError.message || "Could not save the pin.";
      setError(message);
      updateStatus("pin", { tone: "danger", message });
    } finally {
      setSaving((current) => ({ ...current, pin: false }));
    }
  }

  async function handleDeletePost(id) {
    if (!supabase || !ownerId) return;
    const confirmed = window.confirm("Remove this page from your room? This cannot be undone.");
    if (!confirmed) return;

    clearGlobalError();
    updateStatus("post", { tone: "neutral", message: "Taking this page down..." });
    const result = await supabase.from("posts").delete().eq("id", id).eq("profile_id", ownerId);
    if (result.error) {
      setError(result.error.message);
      updateStatus("post", { tone: "danger", message: result.error.message });
      return;
    }

    setPosts((current) => current.filter((post) => post.id !== id));
    if (postDraft.id === id) {
      setPostDraft(emptyPost);
    }
    updateStatus("post", { tone: "success", message: "That page has been removed." });
  }

  async function handleDeletePin(id) {
    if (!supabase || !ownerId) return;
    const confirmed = window.confirm("Take down this sticky note? This cannot be undone.");
    if (!confirmed) return;

    clearGlobalError();
    updateStatus("pin", { tone: "neutral", message: "Taking down the sticky note..." });
    const result = await supabase.from("pins").delete().eq("id", id).eq("profile_id", ownerId);
    if (result.error) {
      setError(result.error.message);
      updateStatus("pin", { tone: "danger", message: result.error.message });
      return;
    }

    setPins((current) => current.filter((pin) => pin.id !== id));
    if (pinDraft.id === id) {
      setPinDraft(emptyPin);
    }
    updateStatus("pin", { tone: "success", message: "Sticky note removed." });
  }

  function beginEditPost(post) {
    clearGlobalError();
    setShowEditor(true);
    setPostDraft({ ...post, imageFile: null, removeImage: false });
    updateStatus("post", { tone: "neutral", message: "You are rearranging a page from your room." });
  }

  function beginEditPin(pin) {
    clearGlobalError();
    setShowEditor(true);
    setPinDraft({ ...pin, imageFile: null, removeImage: false });
    updateStatus("pin", { tone: "neutral", message: "You are moving around a sticky note." });
  }

  async function handleToggleFollow() {
    if (!supabase || !ownerId || !profile?.id || ownerId === profile.id || !social.followEnabled) return;

    clearGlobalError();
    setSocial((current) => ({ ...current, followLoading: true }));

    try {
      if (social.isFollowing) {
        const result = await supabase.from("follows").delete().eq("follower_id", ownerId).eq("following_id", profile.id);
        if (result.error) throw result.error;
        setSocial((current) => ({
          ...current,
          followLoading: false,
          isFollowing: false,
          followers: Math.max(0, current.followers - 1),
        }));
      } else {
        const result = await supabase.from("follows").insert({ follower_id: ownerId, following_id: profile.id });
        if (result.error) throw result.error;
        setSocial((current) => ({
          ...current,
          followLoading: false,
          isFollowing: true,
          followers: current.followers + 1,
        }));
      }
    } catch (nextError) {
      setSocial((current) => ({ ...current, followLoading: false }));
      if (isMissingFollowsError(nextError)) {
        setSocial((current) => ({ ...current, followEnabled: false }));
        return;
      }
      setError(nextError.message || "Could not update the follow state.");
    }
  }

  if (needsOnboarding) {
    return (
      <OnboardingPanel
        profileDraft={profileDraft}
        usernameStatus={profileUsernameStatus}
        saving={saving.profile}
        onProfileChange={handleProfileChange}
        onSave={handleSaveProfile}
      />
    );
  }

  return (
    <div>
      {isSignedIn ? (
        <div className="owner-toolbar">
          {showEditModeAction ? (
            <>
              <Button variant="secondary" onClick={onNavigateEdit}>
                Move things around
              </Button>
              <Button variant="ghost" onClick={onSignOut}>
                Sign out
              </Button>
            </>
          ) : showReturnToCorner ? (
            <>
              <Button variant="secondary" onClick={onNavigatePublicHome}>
                Back to your corner
              </Button>
              <Button variant="ghost" onClick={onSignOut}>
                Sign out
              </Button>
            </>
          ) : !isPublic ? (
            <>
              <Button variant="secondary" onClick={onNavigatePublicHome}>
                Back to your page
              </Button>
              <Button variant="ghost" onClick={onSignOut}>
                Sign out
              </Button>
            </>
          ) : null}
        </div>
      ) : null}

      <ProfileView
        profile={profile}
        posts={posts}
        pins={pins}
        isOwner={canManage}
        viewerIsOwner={isOwner}
        showEditor={showEditor}
        onToggleEditor={() => setShowEditor((value) => !value)}
        postsLoading={loading.posts}
        pinsLoading={loading.pins}
        profileLoading={loading.profile}
        error={error}
        emptyMessage={emptyMessage}
        onEditPost={beginEditPost}
        onDeletePost={handleDeletePost}
        onEditPin={beginEditPin}
        onDeletePin={handleDeletePin}
        layoutMode={layoutMode}
        onLayoutModeChange={handleLayoutModeChange}
        showSearch={Boolean(supabase)}
        searchQuery={searchQuery}
        searchResults={searchResults}
        searchLoading={searchLoading}
        searchMessage={searchMessage}
        onSearchQueryChange={setSearchQuery}
        onOpenProfile={handleSearchOpen}
        followers={social.followers}
        followEnabled={social.followEnabled}
        canFollow={Boolean(ownerId && profile?.id && ownerId !== profile.id && social.followEnabled)}
        isFollowing={social.isFollowing}
        followLoading={social.followLoading}
        onToggleFollow={handleToggleFollow}
      >
        {canManage ? (
          <EditorPanel
            profileDraft={profileDraft}
            profileStatus={status.profile}
            handleStatus={profileUsernameStatus}
            onProfileChange={handleProfileChange}
            onProfileImageChange={handleProfileImageChange}
            onSaveProfile={handleSaveProfile}
            onResetProfile={resetProfileDraft}
            disableProfileSave={profileUsernameStatus.state === "checking" || profileUsernameStatus.state === "taken" || profileUsernameStatus.state === "invalid"}
            savingProfile={saving.profile}
            postDraft={postDraft}
            postStatus={status.post}
            onPostChange={handlePostChange}
            onPostImageChange={handlePostImageChange}
            onPostRemoveImage={handlePostRemoveImage}
            onSavePost={handleSavePost}
            onResetPost={resetPostDraft}
            savingPost={saving.post}
            pinDraft={pinDraft}
            pinStatus={status.pin}
            onPinChange={handlePinChange}
            onPinImageChange={handlePinImageChange}
            onPinRemoveImage={handlePinRemoveImage}
            onSavePin={handleSavePin}
            onResetPin={resetPinDraft}
            savingPin={saving.pin}
          />
        ) : null}
      </ProfileView>
    </div>
  );
}

export default App;
