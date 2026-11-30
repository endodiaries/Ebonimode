-- EBONIMODE: words shown over a collection's campaign film (run after 0010).
-- The film itself is collections.banner_video_public_id (0001). Until now the film and its
-- line lived in the homepage code; the admin Collections page now edits both.
alter table public.collections
  add column if not exists film_note text;

comment on column public.collections.film_note is
  'Optional line shown over the campaign film, after the description.';

-- Move the Eko film out of the code (no-op on a fresh database).
update public.collections
set banner_video_public_id = coalesce(banner_video_public_id, 'site/video/campaign-4'),
    film_note = coalesce(film_note, 'Inspired by the movement of Lagos’ waterways, with fluid wave patterns that pay homage to the lagoon and the Atlantic Ocean.')
where slug = 'chronicles-of-africa-eko';
