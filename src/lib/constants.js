export const DEFAULT_AVATAR = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><rect width="240" height="240" fill="#f4f4f5"/><circle cx="120" cy="90" r="38" fill="#a1a1aa"/><path d="M50 205c12-35 40-55 70-55s58 20 70 55" fill="#a1a1aa"/></svg>'
)}`;

export const DEFAULT_PROFILE = {
  username: "midnightletters",
  display_name: "midnightletters",
  bio: "A personal corner for thoughts, moods, visuals, and things worth keeping.",
  theme_color: "#f4f4f5",
  hero_title: "Welcome to LetterBox",
  hero_subtitle: "Part diary, part mood board, part home page.",
  favorite_things: "night drives, film photos, old websites, playlists, coffee",
  avatar_url: DEFAULT_AVATAR,
};

export const DEFAULT_POSTS = [
  {
    id: "seed-post-1",
    title: "First entry",
    body: "This is where longer thoughts live. Less feed, more journal. Less performance, more atmosphere.",
    image_url: "",
    created_at: new Date().toISOString(),
  },
  {
    id: "seed-post-2",
    title: "What this should feel like",
    body: "A profile should feel like a room someone decorated themselves. It should say something before you even read a word.",
    image_url: "",
    created_at: new Date().toISOString(),
  },
];

export const DEFAULT_PINS = [
  { id: "seed-pin-1", text: "design references", image_url: "", created_at: new Date().toISOString() },
  { id: "seed-pin-2", text: "songs on repeat", image_url: "", created_at: new Date().toISOString() },
  { id: "seed-pin-3", text: "things i want to make", image_url: "", created_at: new Date().toISOString() },
];
