-- A runner photo without its background, for the card. `path` stays the photo as it is (lists and older pages use it).
-- cut: null = not tried yet, '' = keep the background, else a file next to the photo: <photo>-cut-<random>.webp (or .png, from Safari)
alter table public.photo_submissions add column if not exists cut text;
alter table public.photo_submissions drop constraint if exists photo_submissions_cut_check;
alter table public.photo_submissions add constraint photo_submissions_cut_check check (
  cut is null or cut = ''
  or (starts_with(cut, regexp_replace(path, '\.[a-z]+$', '') || '-cut-') and cut ~ '-cut-[0-9a-f]{8}\.(webp|png)$')
);

-- see-through pictures are WebP or PNG; the size limit is as before
update storage.buckets set allowed_mime_types = array['image/jpeg', 'image/webp', 'image/png'] where id = 'runner-photos';

-- an admin removes the background on photos that others sent: the new file goes in the sender's folder, so it is deleted with their account
create policy "runner photos upload (admin)" on storage.objects for insert to authenticated
  with check (bucket_id = 'runner-photos' and (select public.is_admin()));

-- deleting a file asks for the right to see it as well; without this a removed photo stayed in the store
create policy "runner photos see own or admin" on storage.objects for select to authenticated
  using (bucket_id = 'runner-photos' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));
