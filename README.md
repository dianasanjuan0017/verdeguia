# VerdeGuía v0.3.0

Producto Mínimo Viable de VerdeGuía: al abrir el enlace de un QR (`/f/<código>`) se muestra la ficha de cuidado de la planta y se registra el acceso (código, fecha-hora y marca de prueba). El equipo consulta y exporta esos accesos a CSV en `/admin`, y desde ahí también crea las fichas de los viveros y descarga sus QR.

**Stack:** React + Vite (JavaScript), React Router, Supabase (PostgreSQL, Auth y Storage). Las fuentes (Fraunces y Figtree) van incluidas en la app: no se piden a servidores externos.

## Rutas
| Ruta | Para quién | Qué muestra |
|---|---|---|
| `/` | Todos | Portada de presentación |
| `/demo` | Docente y equipo | Fichas ficticias para probar el recorrido, con la versión visible |
| `/f/<código>` | Compradores | La ficha de la planta; registra el acceso |
| `/acceso` o `/admin` | Viveros y equipo | Acceso con correo y contraseña, y panel (Resumen, Accesos, Fichas, Códigos QR) |

## Qué hace el software y qué hace el equipo a mano
Ver `docs/software-vs-manual.md`.

## 1. Configurar Supabase
1. Crea un proyecto en https://supabase.com.
2. En **SQL Editor**, ejecuta completo `supabase/schema.sql`. (Si ya tenías una versión anterior, ejecuta solo las migraciones que falten, en orden: `supabase/migracion_v0.1.1_fichas_admin.sql`, `supabase/migracion_v0.1.2_imagenes.sql` y `supabase/migracion_v0.3.0_permisos_por_vivero.sql`.)
3. Ejecuta `supabase/seed_demo.sql` (datos ficticios etiquetados como DEMO).
4. En **Authentication > Users**, crea el usuario del equipo (correo y contraseña). En **Authentication > Providers > Email**, desactiva el registro abierto ("Allow new users to sign up").
5. En **Project Settings > API**, copia la URL del proyecto y la clave `anon public`.

## 2. Ejecutar en tu computadora
```bash
npm install
cp .env.example .env.local     # completa las 3 variables
npm run dev                    # abre http://localhost:5173
```

## 3. Comprobar que funciona
1. En la portada entra a **Demostración** (`/demo`) y abre **DEMO-001**: debe verse la ficha con el sello "Datos de demostración".
2. Entra a `/acceso` con el usuario del equipo: en **Accesos** debe aparecer un escaneo de `DEMO-001` marcado como `Prueba`, con su fecha y hora; **Resumen** muestra las cifras y la gráfica.
3. Pulsa **Exportar CSV**: se descarga un archivo con `codigo, fecha_hora, es_prueba`.
4. En `/demo` abre **Código que no existe** (o `/f/NO-EXISTE`): debe verse la página de ayuda con el contacto (sin error técnico) y no debe crearse ningún acceso.
5. En `/demo` abre **Ficha sin contenido** (`/f/DEMO-VACIA`): debe verse el mensaje de ficha sin contenido.
6. Sin iniciar sesión, `/admin` solo muestra el formulario de entrada y no revela datos.

## 4. Fichas y códigos QR
El QR solo contiene el enlace a la ficha: `https://TU-DOMINIO/f/<código>`. Al escanearlo, el celular abre ese enlace y la app registra el acceso.
- En `/admin > Fichas` el equipo crea viveros (nombre y contacto) y fichas (planta y cuidados). Al guardar una ficha nueva se muestra su QR para descargarlo en PNG e imprimirlo.
- Si el contacto del vivero incluye un número de celular (10 dígitos o 12 con 52), la ficha muestra un botón para escribir por WhatsApp. No aparece en las fichas de demostración.
- Cada ficha puede llevar una **foto** de la planta (opcional): se elige desde el formulario, se reduce sola a 1200 px antes de subirse y se muestra arriba de la etiqueta al escanear. Se guarda en Supabase Storage (bucket público `fichas`, máx. 2 MB). Solo fotos de plantas, sin personas.
- Cada cuidado se escribe en una línea con el formato `Luz: texto`, `Riego: texto`, etc.
- El código de una ficha no se puede cambiar después, porque puede estar impreso en un QR. Si se elimina una ficha, su QR deja de funcionar; los accesos ya registrados se conservan.
- Genera los QR definitivos **desde la URL publicada**, no desde localhost.
- En `/admin > Códigos QR` hay un generador libre. Marca "QR de prueba" solo para pruebas del equipo; los QR de compradores van sin esa marca.
- **Permisos por vivero (v0.3.0).** Cada cuenta se liga a un vivero en la tabla `perfiles`. Un vivero ve y edita solo sus fichas, sus fotos y los accesos de sus fichas, y puede cambiar su propio nombre y contacto; no puede crear ni borrar viveros ni ver los de otros. Las cuentas del equipo (`es_equipo = true`) ven todo. Una cuenta sin perfil no ve nada y el panel le avisa que aún no tiene vivero asignado.
- **Dar acceso a un vivero:** crea su usuario en Authentication > Users (Auto Confirm User) y ejecuta en el SQL Editor:
  ```sql
  insert into perfiles (user_id, vivero_id)
  select u.id, v.id from auth.users u, viveros v
  where u.email = 'correo-del-dueno@ejemplo.com' and v.nombre = 'Nombre exacto del vivero';
  ```
- **Agregar otra cuenta de equipo:** `insert into perfiles (user_id, es_equipo) select id, true from auth.users where email = 'correo@ejemplo.com';`
- **Quitar acceso:** `delete from perfiles where user_id = (select id from auth.users where email = 'correo@ejemplo.com');`
- Al ejecutar la migración v0.3.0 por primera vez, las cuentas que ya existían quedan como equipo para no perder acceso. Volver a ejecutarla no cambia los perfiles.

## 5. Publicar (HTTPS)
**Vercel o Netlify** (conectando el repositorio):
- Build command: `npm run build`, carpeta de salida: `dist`.
- Variables de entorno: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_CONTACTO_AYUDA`.
- `vercel.json` y `public/_redirects` ya resuelven las rutas como `/f/<código>`.
- Pon la URL publicada en la portada de la memoria, junto con la versión `v0.1.0` y su fecha.

Los QR deben apuntar a `https://TU-DOMINIO/f/<código>`. Para accesos del equipo agrega `?prueba=1` y quedarán marcados como prueba.

## 6. Errores tratados
| Caso | Resultado |
|---|---|
| Código inexistente o con formato inválido | Página de ayuda con contacto; no se registra nada |
| Ficha sin cuidados | Mensaje claro de ficha sin contenido |
| Error de red o de Supabase | Mensaje amable, sin detalles técnicos |
| Login incorrecto | "Correo o contraseña incorrectos", sin revelar cuál falló |
| Visitante sin sesión | No puede leer la tabla `accesos` (RLS) |
| Vivero que intenta ver o editar fichas, fotos o accesos de otro | La base de datos no devuelve ni modifica nada |
| Cuenta sin vivero asignado | Pantalla que pide activarla; no ve ningún dato |
| Foto que no carga o ficha sin foto | La ficha se muestra igual, sin la foto |
| Archivo que no es imagen o es muy pesado | Mensaje claro en el formulario; no se guarda nada |

## 7. Seguridad y privacidad
- Ningún secreto en el código: las claves van en variables de entorno. La clave `anon` es pública por diseño; la protección está en RLS y en la función `registrar_acceso`.
- Las fotos son públicas por diseño (se ven al escanear). Solo las cuentas del equipo pueden subirlas, cambiarlas o borrarlas.
- Las cuentas del equipo se crean a mano y el registro abierto está desactivado; solo ellas pueden leer `accesos` y administrar fichas.
- La tabla `accesos` solo guarda código, fecha-hora y marca de prueba. No guarda IP ni datos del dispositivo.
- Los datos de demostración son ficticios. No se publican datos de participantes.
- No subas `.env.local`, `node_modules` ni `dist` al ZIP.

## 8. Límites conocidos
- Los proyectos gratuitos de Supabase pueden pausarse por inactividad: verifica el límite vigente, abre la app antes de la revisión y exporta el CSV con frecuencia.
- Sin PWA, modo sin conexión ni catálogo: quedan fuera del PMV (la consigna exige el recorrido, no la PWA).
- Las fotos son públicas por diseño. Un vivero con cuenta podría subir archivos a la carpeta de otra ficha, pero no puede cambiar ni borrar los ya existentes ni asignarlos a una ficha ajena.
- Este PMV no prueba demanda, retención ni disposición a pagar.
