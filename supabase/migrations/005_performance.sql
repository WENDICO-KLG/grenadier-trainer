-- Grenadier Trainer – Performance
-- Nach 004_security_hardening.sql im Supabase SQL Editor ausführen. Mehrfaches Ausführen ist unbedenklich.
-- Ändert keine Rechte und kein Verhalten:
--   1) RLS-Policies mit (select auth.uid()) statt auth.uid() – gleiche Bedingung, wird aber nur
--      einmal pro Abfrage statt pro Zeile ausgewertet (Empfehlung des Supabase Performance Advisors).
--   2) Indizes für die tatsächlich genutzten Filter/Sortierungen.
--   3) Zwei RPCs, die je zwei aufeinanderfolgende Abfragen der App zu einer zusammenfassen.
--      Die App funktioniert auch ohne diese Migration (sie fällt dann auf die bisherigen Abfragen zurück).

begin;

-- ---------------------------------------------------------------------------
-- 1) RLS-Policies: identische Bedingungen und Rollen, nur (select auth.uid())
-- ---------------------------------------------------------------------------

-- profiles
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- user_exercises
drop policy if exists "own exercises" on public.user_exercises;
create policy "own exercises" on public.user_exercises
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- test_results
drop policy if exists "own results" on public.test_results;
create policy "own results" on public.test_results
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- friendships
drop policy if exists "see own friendships" on public.friendships;
create policy "see own friendships" on public.friendships
  for select using ((select auth.uid()) in (requester, addressee));

drop policy if exists "accept received requests" on public.friendships;
create policy "accept received requests" on public.friendships
  for update using ((select auth.uid()) = addressee)
  with check ((select auth.uid()) = addressee and status = 'accepted');

drop policy if exists "remove own friendships" on public.friendships;
create policy "remove own friendships" on public.friendships
  for delete using ((select auth.uid()) in (requester, addressee));

-- exercise_comments ("comments readable" nutzt auth.uid() nicht und bleibt unverändert)
drop policy if exists "comments insert own" on public.exercise_comments;
create policy "comments insert own" on public.exercise_comments
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (
      parent_id is null
      or exists (
        select 1 from public.exercise_comments p
        where p.id = exercise_comments.parent_id
          and p.parent_id is null
          and p.exercise = exercise_comments.exercise
      )
    )
  );

drop policy if exists "comments delete own" on public.exercise_comments;
create policy "comments delete own" on public.exercise_comments
  for delete to authenticated using (user_id = (select auth.uid()));

-- storage.objects (Bucket "avatars", nur eigener Ordner)
drop policy if exists "avatar read own folder" on storage.objects;
create policy "avatar read own folder" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "avatar upload own folder" on storage.objects;
create policy "avatar upload own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "avatar update own folder" on storage.objects;
create policy "avatar update own folder" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "avatar delete own folder" on storage.objects;
create policy "avatar delete own folder" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------------------------------------------------------------------------
-- 2) Indizes
-- ---------------------------------------------------------------------------

-- Verlauf: alle Resultate eines Benutzers, neueste zuerst (ohne Filter auf die Übung)
create index if not exists test_results_user_created_idx
  on public.test_results (user_id, created_at desc);

-- Freundschaften werden nach requester bzw. addressee gefiltert (RLS, are_friends, is_connected)
create index if not exists friendships_requester_idx on public.friendships (requester);
create index if not exists friendships_addressee_idx on public.friendships (addressee);

-- ---------------------------------------------------------------------------
-- 3) RPCs (security definer, gleiche Zugriffsregeln wie die bisherigen Abfragen)
-- ---------------------------------------------------------------------------

-- Eigene Freundschaften inkl. Profil der anderen Person, neueste zuerst.
-- Bisher: friendships (RLS "see own friendships") + profiles (RLS "connected profiles readable":
-- die andere Person einer eigenen Freundschaft ist immer "connected") = 2 Abfragen.
create or replace function public.my_friendships()
returns table (
  id bigint,
  status text,
  incoming boolean,
  friend_id uuid,
  profile_id uuid,
  display_name text,
  exam_date date,
  avatar_url text,
  friend_code text
)
language sql
stable
security definer set search_path = ''
as $$
  select f.id,
         f.status,
         f.addressee = auth.uid(),
         o.other,
         p.id,
         p.display_name,
         p.exam_date,
         p.avatar_url,
         p.friend_code
  from public.friendships f
  cross join lateral (
    select case when f.requester = auth.uid() then f.addressee else f.requester end as other
  ) o
  left join public.profiles p on p.id = o.other
  where auth.uid() is not null
    and auth.uid() in (f.requester, f.addressee)
  order by f.created_at desc;
$$;

-- Kommentare einer Übung (max. 300, neueste zuerst) inkl. Name/Bild der Autoren.
-- Bisher: exercise_comments (RLS "comments readable": alle eingeloggten) + comment_authors() = 2 Abfragen.
create or replace function public.exercise_comments_with_authors(ex text)
returns table (
  id bigint,
  user_id uuid,
  parent_id bigint,
  body text,
  created_at timestamptz,
  author_id uuid,
  author_display_name text,
  author_avatar_url text
)
language sql
stable
security definer set search_path = ''
as $$
  select c.id, c.user_id, c.parent_id, c.body, c.created_at, p.id, p.display_name, p.avatar_url
  from (
    select c.id, c.user_id, c.parent_id, c.body, c.created_at
    from public.exercise_comments c
    where c.exercise = ex
    order by c.created_at desc
    limit 300
  ) c
  left join public.profiles p on p.id = c.user_id
  where auth.uid() is not null
  order by c.created_at desc;
$$;

revoke all on function public.my_friendships() from public, anon;
revoke all on function public.exercise_comments_with_authors(text) from public, anon;
grant execute on function public.my_friendships() to authenticated;
grant execute on function public.exercise_comments_with_authors(text) to authenticated;

commit;
