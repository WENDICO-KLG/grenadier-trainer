-- Grenadier Trainer – Google-Login
-- Nach 005_performance.sql im Supabase SQL Editor ausführen. Mehrfaches Ausführen ist unbedenklich.
--
-- Bei E-Mail-Registrierung setzt die App raw_user_meta_data.display_name selbst. Google liefert
-- stattdessen given_name / full_name / name. Ohne diese Migration hätten Google-Benutzer ein
-- Profil ohne Namen.
--
-- Wie bei der E-Mail-Registrierung wird nur der Vorname übernommen. Der Name wird auf die
-- 40 Zeichen von profiles_display_name_len gekürzt, weil sonst das Anlegen des Benutzers
-- fehlschlagen würde. Das Google-Profilbild wird bewusst NICHT übernommen: next/image erlaubt nur
-- Bilder aus dem Supabase-Bucket "avatars" (siehe next.config.ts).

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  first_name text;
begin
  first_name := coalesce(
    nullif(btrim(meta ->> 'display_name'), ''),
    nullif(btrim(meta ->> 'given_name'), ''),
    nullif(split_part(btrim(coalesce(meta ->> 'full_name', meta ->> 'name', '')), ' ', 1), '')
  );

  insert into public.profiles (id, display_name)
  values (new.id, left(first_name, 40))
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;
