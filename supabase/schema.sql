-- VerdeGuía v0.3.0 - Esquema de base de datos (Supabase / PostgreSQL)
-- Ejecutar completo en: Supabase > SQL Editor > New query

create table if not exists viveros (
  id        uuid primary key default gen_random_uuid(),
  nombre    text not null,
  contacto  text not null,
  es_demo   boolean not null default true
);

create table if not exists fichas (
  codigo    text primary key check (codigo ~ '^[A-Za-z0-9-]{3,32}$'),
  vivero_id uuid not null references viveros(id),
  planta    text not null,
  cuidados  text,
  imagen_path text,
  es_demo   boolean not null default true
);

-- Solo se guarda lo necesario para la métrica: código, fecha-hora y marca de prueba.
-- No se guarda IP, navegador ni datos del dispositivo.
create table if not exists accesos (
  id          bigint generated always as identity primary key,
  codigo      text not null,
  fecha_hora  timestamptz not null default now(),
  es_prueba   boolean not null default false
);
create index if not exists accesos_fecha_idx on accesos (fecha_hora desc);

-- Seguridad a nivel de fila: el público NO puede leer ni escribir tablas directamente.
alter table viveros enable row level security;
alter table fichas  enable row level security;
alter table accesos enable row level security;

drop policy if exists "equipo lee accesos" on accesos;
create policy "equipo lee accesos" on accesos
  for select to authenticated using (true);

-- Administración de viveros y fichas desde /admin (solo usuarios con sesión).
drop policy if exists "equipo lee viveros" on viveros;
drop policy if exists "equipo crea viveros" on viveros;
drop policy if exists "equipo edita viveros" on viveros;
drop policy if exists "equipo borra viveros" on viveros;
create policy "equipo lee viveros"   on viveros for select to authenticated using (true);
create policy "equipo crea viveros"  on viveros for insert to authenticated with check (true);
create policy "equipo edita viveros" on viveros for update to authenticated using (true) with check (true);
create policy "equipo borra viveros" on viveros for delete to authenticated using (true);

drop policy if exists "equipo lee fichas" on fichas;
drop policy if exists "equipo crea fichas" on fichas;
drop policy if exists "equipo edita fichas" on fichas;
drop policy if exists "equipo borra fichas" on fichas;
create policy "equipo lee fichas"   on fichas for select to authenticated using (true);
create policy "equipo crea fichas"  on fichas for insert to authenticated with check (true);
create policy "equipo edita fichas" on fichas for update to authenticated using (true) with check (true);
create policy "equipo borra fichas" on fichas for delete to authenticated using (true);

-- Única puerta pública: busca la ficha y, si existe, registra el acceso.
create or replace function registrar_acceso(p_codigo text, p_es_prueba boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v record;
begin
  if p_codigo is null or p_codigo !~ '^[A-Za-z0-9-]{3,32}$' then
    return null;
  end if;

  select f.codigo, f.planta, f.cuidados, f.imagen_path, f.es_demo, vi.nombre as vivero, vi.contacto
    into v
    from fichas f
    join viveros vi on vi.id = f.vivero_id
   where f.codigo = p_codigo;

  if not found then
    return null;  -- código inexistente: no se registra nada
  end if;

  insert into accesos (codigo, es_prueba) values (v.codigo, coalesce(p_es_prueba, false));

  return jsonb_build_object(
    'codigo',   v.codigo,
    'planta',   v.planta,
    'cuidados', v.cuidados,
    'imagen',   v.imagen_path,
    'vivero',   v.vivero,
    'contacto', v.contacto,
    'es_demo',  v.es_demo
  );
end;
$$;

revoke all on function registrar_acceso(text, boolean) from public;
grant execute on function registrar_acceso(text, boolean) to anon, authenticated;

-- Fotos de las fichas (v0.1.2)
-- Bucket público de lectura: las fotos de las plantas se ven sin iniciar sesión.
-- Límite de 2 MB y solo JPG, PNG o WebP. La app reduce la foto antes de subirla.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fichas', 'fichas', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true,
      file_size_limit = 2097152,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Solo las cuentas del equipo (con sesión) pueden subir, cambiar o borrar fotos.
drop policy if exists "equipo lee imagenes"   on storage.objects;
drop policy if exists "equipo sube imagenes"  on storage.objects;
drop policy if exists "equipo edita imagenes" on storage.objects;
drop policy if exists "equipo borra imagenes" on storage.objects;
create policy "equipo lee imagenes"   on storage.objects for select to authenticated using (bucket_id = 'fichas');
create policy "equipo sube imagenes"  on storage.objects for insert to authenticated with check (bucket_id = 'fichas');
create policy "equipo edita imagenes" on storage.objects for update to authenticated using (bucket_id = 'fichas') with check (bucket_id = 'fichas');
create policy "equipo borra imagenes" on storage.objects for delete to authenticated using (bucket_id = 'fichas');

-- ============================================================
-- Permisos por vivero (v0.3.0)
-- ============================================================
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
