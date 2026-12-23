# TALLYMARK

Construction estimating for contractors and quantity surveyors (JMD): cost library and rate build-ups, a BQ worksheet with dimension sheets, PDF drawing takeoff, markups and GCT, and tender / sub-quote comparison.

The whole app is a single file, `index.html`, served by GitHub Pages.

## Running it
- **Online:** open the GitHub Pages link for this repository.
- **Locally:** open `index.html` in Chrome or Edge.

## Where data is saved
- **Hosted on GitHub Pages or opened locally:** estimates save in that browser only. Use **Back up everything** on the Estimates screen to keep a copy, and **Restore backup** to load it on another computer.
- **Opened as the Claude artifact:** estimates also sync to your Claude account, and AI assist is available.

Starter prices in the cost library are samples. Replace them with current supplier and labour rates.

## Cloud saving (Supabase)
Run this once in Supabase → SQL Editor → New query:

```sql
create table if not exists public.forge_docs (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  key text not null,
  d jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.forge_docs enable row level security;
create policy "forge own select" on public.forge_docs for select using (auth.uid() = user_id);
create policy "forge own insert" on public.forge_docs for insert with check (auth.uid() = user_id);
create policy "forge own update" on public.forge_docs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "forge own delete" on public.forge_docs for delete using (auth.uid() = user_id);
```

Each signed-in person can read and write only their own rows.

## Windows desktop app
Download **TALLYMARK-Setup.exe** from the [Releases page](https://github.com/fabianhotshotslewis-jpg/Tallymark/releases/latest) and install it. The desktop app checks this repository for a newer `index.html` when it opens and every 30 minutes, downloads it, and offers to reload — no reinstall needed. A new installer is only built when a version tag (`v1.0.1`, …) is pushed.

## Android app
Download **TALLYMARK.apk** from the [Releases page](https://github.com/fabianhotshotslewis-jpg/Tallymark-/releases) and open it on the phone. It opens the live page, keeps a copy for offline use and updates itself, so a new APK is only needed when `.github/workflows/build-android.yml` changes, and changing that file on `main` builds and publishes one. `android-signing/` holds a debug key for direct installs only; Google Play needs its own private key.

## Site survey
Surveys and their photos are stored in `forge_docs` (keys `v_…` and `ph_…`), so the table above is all they need.

## Saved drawings in the cloud (optional)
Drawings are always kept on the computer they were added on. To also keep them in your private Supabase storage (so they open on any computer), run once in Supabase → SQL Editor:

```sql
insert into storage.buckets (id, name, public) values ('forge-drawings', 'forge-drawings', false) on conflict (id) do nothing;
create policy "drawings own read" on storage.objects for select to authenticated using (bucket_id = 'forge-drawings' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "drawings own insert" on storage.objects for insert to authenticated with check (bucket_id = 'forge-drawings' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "drawings own update" on storage.objects for update to authenticated using (bucket_id = 'forge-drawings' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "drawings own delete" on storage.objects for delete to authenticated using (bucket_id = 'forge-drawings' and (storage.foldername(name))[1] = auth.uid()::text);
```
