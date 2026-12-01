-- VerdeGuía v0.3.0 - Permisos por vivero.
-- Cada cuenta queda ligada a UN vivero y solo ve y edita sus fichas, sus fotos y sus accesos.
-- Las cuentas del equipo (es_equipo = true) siguen viendo todo.
--
-- IMPORTANTE: al ejecutar este archivo, TODAS las cuentas que existan ahora pasan a ser "equipo"
-- (así no pierdes acceso). Las cuentas que crees después NO ven nada hasta que las asignes a un vivero
-- (ver instrucciones al final).

-- 1) Perfiles: quién es equipo y a qué vivero pertenece cada cuenta
create table if not exists perfiles (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  vivero_id  uuid references viveros(id) on delete cascade,
  es_equipo  boolean not null default false,
  check (es_equipo or vivero_id is not null)
);
alter table perfiles enable row level security;
drop policy if exists "ver mi perfil" on perfiles;
create policy "ver mi perfil" on perfiles for select to authenticated using (user_id = auth.uid());

-- 2) Funciones de apoyo (leen perfiles sin exponerlos)
create or replace function es_equipo() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select p.es_equipo from perfiles p where p.user_id = auth.uid()), false)
$$;

create or replace function mi_vivero() returns uuid
language sql stable security definer set search_path = public as $$
  select p.vivero_id from perfiles p where p.user_id = auth.uid()
$$;

create or replace function mis_codigos() returns setof text
language sql stable security definer set search_path = public as $$
  select f.codigo from fichas f where f.vivero_id = mi_vivero()
$$;

revoke all on function es_equipo(), mi_vivero(), mis_codigos() from public;
grant execute on function es_equipo(), mi_vivero(), mis_codigos() to authenticated;

-- 3) Las cuentas que ya existen (las de ustedes, desarrolladoras) quedan como equipo.
--    Solo ocurre la primera vez (si ya hay perfiles, no se toca a nadie): así puedes volver a
--    ejecutar este archivo sin darle permisos a cuentas nuevas.
insert into perfiles (user_id, es_equipo)
select id, true from auth.users
where not exists (select 1 from perfiles)
on conflict (user_id) do nothing;

-- 4) Políticas nuevas (reemplazan las anteriores, que dejaban ver todo a cualquier cuenta)
drop policy if exists "equipo lee viveros"   on viveros;
drop policy if exists "equipo crea viveros"  on viveros;
drop policy if exists "equipo edita viveros" on viveros;
drop policy if exists "equipo borra viveros" on viveros;
drop policy if exists "viveros: ver" on viveros;
drop policy if exists "viveros: crear" on viveros;
drop policy if exists "viveros: editar" on viveros;
drop policy if exists "viveros: borrar" on viveros;
create policy "viveros: ver"      on viveros for select to authenticated using (es_equipo() or id = mi_vivero());
create policy "viveros: crear"    on viveros for insert to authenticated with check (es_equipo());
create policy "viveros: editar"   on viveros for update to authenticated using (es_equipo() or id = mi_vivero()) with check (es_equipo() or id = mi_vivero());
create policy "viveros: borrar"   on viveros for delete to authenticated using (es_equipo());

drop policy if exists "equipo lee fichas"   on fichas;
drop policy if exists "equipo crea fichas"  on fichas;
drop policy if exists "equipo edita fichas" on fichas;
drop policy if exists "equipo borra fichas" on fichas;
drop policy if exists "fichas: ver" on fichas;
drop policy if exists "fichas: crear" on fichas;
drop policy if exists "fichas: editar" on fichas;
drop policy if exists "fichas: borrar" on fichas;
create policy "fichas: ver"     on fichas for select to authenticated using (es_equipo() or vivero_id = mi_vivero());
create policy "fichas: crear"   on fichas for insert to authenticated with check (es_equipo() or vivero_id = mi_vivero());
create policy "fichas: editar"  on fichas for update to authenticated using (es_equipo() or vivero_id = mi_vivero()) with check (es_equipo() or vivero_id = mi_vivero());
create policy "fichas: borrar"  on fichas for delete to authenticated using (es_equipo() or vivero_id = mi_vivero());

drop policy if exists "equipo lee accesos" on accesos;
drop policy if exists "accesos: ver" on accesos;
create policy "accesos: ver" on accesos for select to authenticated
  using (es_equipo() or codigo in (select mis_codigos()));

-- Fotos (Storage): la carpeta de cada foto es el código de su ficha
drop policy if exists "equipo lee imagenes"   on storage.objects;
drop policy if exists "equipo sube imagenes"  on storage.objects;
drop policy if exists "equipo edita imagenes" on storage.objects;
drop policy if exists "equipo borra imagenes" on storage.objects;
drop policy if exists "imagenes: ver"    on storage.objects;
drop policy if exists "imagenes: subir"  on storage.objects;
drop policy if exists "imagenes: editar" on storage.objects;
drop policy if exists "imagenes: borrar" on storage.objects;
create policy "imagenes: ver" on storage.objects for select to authenticated
  using (bucket_id = 'fichas' and (es_equipo() or (storage.foldername(name))[1] in (select mis_codigos())));
create policy "imagenes: subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'fichas' and (es_equipo() or mi_vivero() is not null));
create policy "imagenes: editar" on storage.objects for update to authenticated
  using (bucket_id = 'fichas' and (es_equipo() or (storage.foldername(name))[1] in (select mis_codigos())))
  with check (bucket_id = 'fichas' and (es_equipo() or (storage.foldername(name))[1] in (select mis_codigos())));
create policy "imagenes: borrar" on storage.objects for delete to authenticated
  using (bucket_id = 'fichas' and (es_equipo() or (storage.foldername(name))[1] in (select mis_codigos())));

-- ============================================================
-- CÓMO DAR ACCESO A UN VIVERO (después de crear su usuario en Authentication > Users):
--
--   insert into perfiles (user_id, vivero_id)
--   select u.id, v.id
--   from auth.users u, viveros v
--   where u.email = 'correo-del-dueno@ejemplo.com'
--     and v.nombre = 'Nombre exacto del vivero';
--
-- CÓMO AGREGAR OTRA CUENTA DE EQUIPO:
--
--   insert into perfiles (user_id, es_equipo)
--   select id, true from auth.users where email = 'correo@ejemplo.com';
--
-- CÓMO QUITAR EL ACCESO A UNA CUENTA:
--
--   delete from perfiles where user_id = (select id from auth.users where email = 'correo@ejemplo.com');
-- ============================================================
