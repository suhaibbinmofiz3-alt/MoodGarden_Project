# Mood Garden backend (Supabase)

There is no custom server. The backend is a Supabase project: PostgreSQL database, authentication, private image storage, security rules and database functions. The React app in `frontend/` talks to it directly through `@supabase/supabase-js`.

## Set it up
1. Create a project at supabase.com.
2. SQL Editor: run `supabase/schema.sql`, then `supabase/migrations/002_community.sql`.
3. Authentication: email sign-in is on by default. Add Google if you want it. Under URL Configuration, add your site address (the Vercel link and `http://localhost:5173`).
4. Open your project, click Connect (or Project Settings, API Keys) and copy the project URL and the publishable key. Paste them into the app's first-run screen, or into `frontend/.env`.
5. For quick testing, turn off "Confirm email" under Authentication, Providers, Email so new accounts can sign in at once.

## What is in it
| Part | Where |
|---|---|
| Tables: `profiles`, `entries`, `reports` | `schema.sql`, `002_community.sql` |
| Row Level Security (each user sees only their own rows) | `schema.sql` |
| Functions: `plant_mood`, `current_streak`, `garden_summary`, `public_feed`, `report_entry` | both files |
| Private photo bucket `garden-photos` and its rules | both files |
