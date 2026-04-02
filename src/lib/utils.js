export function normalizeUsername(value) {
  const normalized = String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[@\s-]+/g, "_")
    .replace(/[^a-z0-9_]/g, "")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 24);

  return normalized;
}

export function validateUsername(value) {
  const normalized = normalizeUsername(value);

  if (!normalized) {
    return "Add a public handle so your profile can be shared.";
  }

  if (normalized.length < 3) {
    return "Use at least 3 characters for the public handle.";
  }

  if (!/^[a-z0-9_]+$/.test(normalized)) {
    return "Handles can only use letters, numbers, and underscores.";
  }

  return "";
}

export function suggestUsername(value) {
  const base = normalizeUsername(value).slice(0, 18) || "my_corner";
  return `${base}_room`;
}

export function formatDate(value) {
  if (!value) return "";

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

export function fileExtension(name = "") {
  const parts = name.split(".");
  return parts.length > 1 ? parts.pop() : "jpg";
}

export function hashString(value = "") {
  let hash = 0;

  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index);
    hash |= 0;
  }

  return Math.abs(hash);
}
