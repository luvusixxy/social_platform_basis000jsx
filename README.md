# Personal Blog MVP

Production-style MVP for a personal blog and living board using React, Vite, Supabase Auth, Postgres, and Storage.

## What is in this repo

- Public profile page at `/u/:username`
- Owner sign-in and sign-up flow
- Username onboarding and uniqueness checks
- Editable profile data
- CRUD for posts
- CRUD for sticky notes
- User search by handle or display name
- Follow and unfollow for public profiles
- Image uploads for avatar, posts, and pins
- Loading, error, and empty states
- Vercel-friendly client-side setup

## Local setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env` from `.env.example` and add your Supabase values.

3. In Supabase SQL editor, run [supabase/schema.sql](C:\Users\iceee\OneDrive\Documents\codex\social_platform_basis000jsx\supabase\schema.sql).
   This now includes the `follows` table and policies used by the search/follow UI.

4. Start the app:

```bash
npm run dev
```

## Deploying to Vercel

1. Import the repo into Vercel.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel project env vars.
3. Build command: `npm run build`
4. Output directory: `dist`

## Notes

- If Supabase env vars are missing, the app falls back to a seeded public preview so the UI still renders.
- New user sign-up creates the profile record during auth signup, using the chosen unique username.
