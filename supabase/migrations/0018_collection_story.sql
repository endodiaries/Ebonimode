-- 0018: each collection carries its own story, shown in the Journal (owner, 15 Dec 2026:
-- the Journal is the collections' stories, so a new collection becomes a new story).
-- Public read is already covered by the collections policies; only admins can write.
alter table public.collections
  add column if not exists story text check (story is null or char_length(story) <= 8000);

comment on column public.collections.story is 'The collection''s story for the Journal. Blank lines separate paragraphs.';
