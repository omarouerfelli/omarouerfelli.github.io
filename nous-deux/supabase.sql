-- Nous deux : à coller dans Supabase > SQL Editor, puis "Run". Une seule fois.

create table if not exists public.members (
  couple text not null,
  uid uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (couple, uid)
);

create table if not exists public.docs (
  couple text not null,
  path text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (couple, path)
);

alter table public.members enable row level security;
alter table public.docs enable row level security;
alter table public.docs replica identity full;

grant select, insert, update, delete on public.docs to authenticated;
grant select on public.members to authenticated;

-- Est-ce que la personne connectée fait partie de ce couple ?
create or replace function public.is_member(c text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where couple = c and uid = auth.uid());
$$;

-- Rejoindre (ou créer) un espace avec son code secret
create or replace function public.join_couple(c text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or c !~ '^[A-Z0-9]{10,}$' then
    return false;
  end if;
  insert into public.members (couple, uid) values (c, auth.uid()) on conflict do nothing;
  return true;
end $$;

grant execute on function public.is_member(text) to authenticated;
grant execute on function public.join_couple(text) to authenticated;

drop policy if exists "members: voir les siens" on public.members;
create policy "members: voir les siens" on public.members for select to authenticated using (uid = auth.uid());

drop policy if exists "docs: lire" on public.docs;
drop policy if exists "docs: ajouter" on public.docs;
drop policy if exists "docs: modifier" on public.docs;
drop policy if exists "docs: supprimer" on public.docs;
create policy "docs: lire" on public.docs for select to authenticated using (public.is_member(couple));
create policy "docs: ajouter" on public.docs for insert to authenticated with check (public.is_member(couple));
create policy "docs: modifier" on public.docs for update to authenticated using (public.is_member(couple)) with check (public.is_member(couple));
create policy "docs: supprimer" on public.docs for delete to authenticated using (public.is_member(couple));

-- Temps réel (messages qui arrivent tout seuls)
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null; end $$;

-- Stockage des photos, vidéos et vocaux (50 Mo max par fichier)
insert into storage.buckets (id, name, public, file_size_limit)
values ('media', 'media', true, 52428800)
on conflict (id) do update set public = true, file_size_limit = 52428800;

drop policy if exists "media: envoyer" on storage.objects;
drop policy if exists "media: supprimer" on storage.objects;
create policy "media: envoyer" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_member((storage.foldername(name))[1]));
create policy "media: supprimer" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_member((storage.foldername(name))[1]));
