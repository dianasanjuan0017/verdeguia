import { useEffect, useState } from 'react'
import { useParams, useSearchParams, Link } from 'react-router-dom'
import { supabase } from '../supabaseClient.js'
import { AYUDA_CONTACTO } from '../config.js'
import { urlImagen } from '../utils/imagen.js'
import { enlaceWhatsApp } from '../utils/contacto.js'
import Icono from '../components/Icono.jsx'
import Hoja from '../components/Hoja.jsx'

const CODIGO_VALIDO = /^[A-Za-z0-9-]{3,32}$/
const ICONOS = { luz: 'sol', sol: 'sol', riego: 'gota', agua: 'gota', sustrato: 'brote', tierra: 'brote', temperatura: 'termometro', extra: 'chispa' }

function parseLinea(linea) {
  const m = linea.match(/^([^:]{2,20}):\s*(.+)$/)
  if (!m) return { etiqueta: '', texto: linea, icono: 'hoja' }
  return { etiqueta: m[1], texto: m[2], icono: ICONOS[m[1].trim().toLowerCase()] || 'hoja' }
}

function Marco({ children }) {
  return (
    <main className="ficha-pagina">
      <div className="ficha-marco">{children}</div>
    </main>
  )
}

export default function Ficha() {
  const { codigo } = useParams()
  const [params] = useSearchParams()
  const esPrueba = params.get('prueba') === '1'
  const [estado, setEstado] = useState('cargando') // cargando | ok | noexiste | error
  const [ficha, setFicha] = useState(null)
  const [fotoFallo, setFotoFallo] = useState(false)

  useEffect(() => {
    let activo = true
    async function cargar() {
      setEstado('cargando')
      setFotoFallo(false)
      if (!CODIGO_VALIDO.test(codigo || '')) {
        setEstado('noexiste')
        return
      }
      if (!supabase) {
        setEstado('error')
        return
      }
      const { data, error } = await supabase.rpc('registrar_acceso', {
        p_codigo: codigo,
        p_es_prueba: esPrueba,
      })
      if (!activo) return
      if (error) return setEstado('error')
      if (!data) return setEstado('noexiste')
      setFicha(data)
      setEstado('ok')
    }
    cargar()
    return () => { activo = false }
  }, [codigo, esPrueba])

  if (estado === 'cargando') {
    return <Marco><p className="cargando" role="status">Cargando la ficha…</p></Marco>
  }

  if (estado === 'noexiste' || estado === 'error') {
    const noExiste = estado === 'noexiste'
    return (
      <Marco>
        <div className="ficha-mensaje">
          <Link to="/" className="ficha-marca ficha-marca-oscura"><Hoja size={20} /> VerdeGuía</Link>
          <h1>{noExiste ? 'No encontramos esa ficha' : 'No pudimos abrir la ficha'}</h1>
          <p>
            {noExiste
              ? 'El código del QR no corresponde a ninguna ficha. Puede que la etiqueta esté dañada o incompleta.'
              : 'Revisa tu conexión e inténtalo de nuevo en un momento. Si sigue igual, contacta al vivero.'}
          </p>
          <p className="ayuda"><strong>Pide ayuda al vivero</strong>{AYUDA_CONTACTO}</p>
          {!noExiste && <button onClick={() => window.location.reload()}>Intentar de nuevo</button>}
        </div>
      </Marco>
    )
  }

  const foto = ficha.imagen && !fotoFallo ? urlImagen(supabase, ficha.imagen) : ''
  const lineas = (ficha.cuidados || '').split('\n').map((l) => l.trim()).filter(Boolean).map(parseLinea)
  const whatsapp = ficha.es_demo ? '' : enlaceWhatsApp(ficha.contacto, `Hola, tengo una duda sobre mi planta: ${ficha.planta}.`)

  return (
    <Marco>
      <article className="ficha-hoja">
        <div className="ficha-foto">
          {foto ? (
            <img src={foto} alt={`Foto de ${ficha.planta}`} decoding="async" onError={() => setFotoFallo(true)} />
          ) : (
            <div className="ficha-sinfoto"><Icono nombre="brote" size={72} /></div>
          )}
          <Link to="/" className="ficha-marca"><Hoja size={18} /> VerdeGuía</Link>
          {ficha.es_demo && <span className="sello-demo">Datos de demostración</span>}
        </div>

        <div className="ficha-cuerpo">
          <p className="ficha-codigo">Ficha {ficha.codigo}</p>
          <h1>{ficha.planta}</h1>

          {lineas.length ? (
            <ul className="cuidados">
              {lineas.map((l, i) => (
                <li key={i}>
                  <span className="cuidado-icono"><Icono nombre={l.icono} size={22} /></span>
                  <div>
                    {l.etiqueta && <strong>{l.etiqueta}</strong>}
                    <p>{l.texto}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="aviso">Esta ficha todavía no tiene cuidados registrados. Consulta al vivero para más información.</p>
          )}

          <section className="ficha-vivero" aria-label="Contacto del vivero">
            <h2>Tu vivero</h2>
            <p className="ficha-vivero-nombre">{ficha.vivero}</p>
            <p>{ficha.contacto}</p>
            {whatsapp && (
              <a className="boton boton-primario boton-completo" href={whatsapp} target="_blank" rel="noopener noreferrer">
                <Icono nombre="chat" size={18} /> Escribir por WhatsApp
              </a>
            )}
          </section>

          <p className="ficha-pie">Guía de cuidado con VerdeGuía{esPrueba ? '. Acceso de prueba.' : ''}</p>
        </div>
      </article>
    </Marco>
  )
}
