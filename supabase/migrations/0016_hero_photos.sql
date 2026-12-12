-- Full-screen photo hero (owner, 12 Dec 2026; references: Balmoral, Neimil).
-- A slide with photos is shown edge to edge: on phones the first photo fills the screen; on
-- larger screens the photos stand side by side, or the wide photo is used when there is one.
-- Slides without photos keep the earlier cut-out style and are used only if no slide has photos.
alter table public.hero_slides
  add column if not exists photos text[] not null default '{}',
  add column if not exists wide_photo text,
  add column if not exists blurb text,
  add column if not exists department text;

alter table public.hero_slides
  add constraint hero_slides_photos_max check (cardinality(photos) <= 3),
  add constraint hero_slides_blurb_len check (blurb is null or char_length(blurb) <= 320),
  add constraint hero_slides_department check (department is null or department in ('women', 'men'));
