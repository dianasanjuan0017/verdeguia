import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient.js'
import Logo from '../components/Logo.jsx'
import Icono from '../components/Icono.jsx'
import Resumen from '../components/Resumen.jsx'
import Accesos from '../components/Accesos.jsx'
import Fichas from '../components/Fichas.jsx'
import QrGenerador from '../components/QrGenerador.jsx'

export default function Admin() {
  const [sesion, setSesion] = useState(null)
  const [cargandoSesion, setCargandoSesion] = useState(true)

  useEffect(() => {
    if (!supabase) return setCargandoSesion(false)
    supabase.auth.getSession().then(({ data }) => {
      setSesion(data.session)
      setCargandoSesion(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSesion(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  if (!supabase) return <div className="acceso-pagina"><p className="aviso aviso-error">Supabase no está configurado.</p></div>
  if (cargandoSesion) return <div className="acceso-pagina"><p className="cargando" role="status">Cargando…</p></div>
  return sesion ? <Panel sesion={sesion} /> : <Acceso />
}

function Acceso() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function entrar(e) {
    e?.preventDefault()
    setEnviando(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError('El correo o la contraseña no son correctos.')
    setEnviando(false)
  }

  return (
    <div className="acceso-pagina">
      <aside className="acceso-lado">
        <Logo claro={true} />
        <p className="acceso-frase">Cada planta, con su guía de cuidado.</p>
      </aside>
      <main className="acceso-formulario">
        <div className="acceso-caja">
          <h1>Acceso para viveros</h1>
          <p>Entra con el correo y la contraseña que te dio el equipo de VerdeGuía.</p>
          <div className="formulario">
            <label>Correo
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
            </label>
            <label>Contraseña
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password"
                onKeyDown={(e) => e.key === 'Enter' && entrar()} />
            </label>
            {error && <p className="aviso aviso-error" role="alert">{error}</p>}
            <button onClick={entrar} disabled={enviando || !email || !password}>{enviando ? 'Entrando…' : 'Entrar'}</button>
          </div>
          <p className="acceso-volver"><Link to="/">Volver al inicio</Link></p>
        </div>
      </main>
    </div>
  )
}

const SECCIONES = [
  { id: 'resumen', nombre: 'Resumen', icono: 'resumen' },
  { id: 'accesos', nombre: 'Accesos', icono: 'lista' },
  { id: 'fichas', nombre: 'Fichas', icono: 'etiqueta' },
  { id: 'qr', nombre: 'Códigos QR', icono: 'qr', soloEquipo: true },
]

function Panel({ sesion }) {
  const [vista, setVista] = useState('resumen')
  const [perfil, setPerfil] = useState(undefined) // undefined: cargando; null: cuenta sin asignar
  const [accesos, setAccesos] = useState([])
  const [fichas, setFichas] = useState([])
  const [viveros, setViveros] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    const [pf, a, f, v] = await Promise.all([
      supabase.from('perfiles').select('es_equipo, vivero_id').eq('user_id', sesion.user.id).maybeSingle(),
      supabase.from('accesos').select('id, codigo, fecha_hora, es_prueba').order('fecha_hora', { ascending: false }).limit(5000),
      supabase.from('fichas').select('codigo, planta'),
      supabase.from('viveros').select('id, nombre'),
    ])
    setPerfil(pf.error ? null : pf.data)
    if (a.error) setError('No se pudo leer el registro de accesos.')
    else setAccesos(a.data)
    if (!f.error) setFichas(f.data)
    if (!v.error) setViveros(v.data)
    setCargando(false)
  }, [sesion.user.id])
  useEffect(() => { cargar() }, [cargar])

  if (perfil === undefined) return <div className="acceso-pagina"><p className="cargando" role="status">Cargando…</p></div>

  if (perfil === null) {
    return (
      <div className="acceso-pagina">
        <aside className="acceso-lado">
          <Logo claro={true} />
        </aside>
        <main className="acceso-formulario">
          <div className="acceso-caja">
            <h1>Tu cuenta aún no tiene un vivero asignado</h1>
            <p>Escribe al equipo de VerdeGuía para que la active. Cuando lo hagan, vuelve a entrar.</p>
            <p className="nota">Cuenta: {sesion.user.email}</p>
            <button onClick={() => supabase.auth.signOut()}>Salir</button>
          </div>
        </main>
      </div>
    )
  }

  const esEquipo = perfil.es_equipo
  const nombres = Object.fromEntries(fichas.map((f) => [f.codigo, f.planta]))
  const secciones = SECCIONES.filter((s) => esEquipo || !s.soloEquipo)
  const rol = esEquipo ? 'Equipo VerdeGuía' : (viveros[0]?.nombre || 'Mi vivero')

  return (
    <div className="shell">
      <aside className="lateral">
        <Logo claro={true} />
        <nav className="lateral-nav" aria-label="Secciones del panel">
          {secciones.map((s) => (
            <button key={s.id} className={vista === s.id ? 'activa' : ''} onClick={() => setVista(s.id)} aria-current={vista === s.id ? 'page' : undefined}>
              <Icono nombre={s.icono} size={18} /> {s.nombre}
            </button>
          ))}
        </nav>
        <div className="lateral-pie">
          <p className="lateral-rol">{rol}</p>
          <p className="lateral-usuario" title={sesion.user.email}>{sesion.user.email}</p>
          <button className="lateral-salir" onClick={() => supabase.auth.signOut()}>
            <Icono nombre="salir" size={16} /> Salir
          </button>
        </div>
      </aside>

      <main className="shell-contenido">
        {error && <p className="aviso aviso-error" role="alert">{error}</p>}
        {vista === 'resumen' && <Resumen accesos={accesos} nombres={nombres} fichas={fichas.length} viveros={viveros.length} esEquipo={esEquipo} cargando={cargando} onIr={setVista} />}
        {vista === 'accesos' && <Accesos accesos={accesos} nombres={nombres} cargando={cargando} onActualizar={cargar} />}
        {vista === 'fichas' && <Fichas esEquipo={esEquipo} />}
        {vista === 'qr' && esEquipo && <QrGenerador />}
      </main>
    </div>
  )
}
