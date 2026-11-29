import { Link } from 'react-router-dom'
import Icono from '../components/Icono.jsx'
import HeroEtiqueta from '../components/HeroEtiqueta.jsx'

const PASOS = [
  { titulo: 'Escanea', texto: 'Abre la cámara del celular y apunta al QR de la etiqueta. No necesitas instalar nada ni crear una cuenta.' },
  { titulo: 'Lee la guía', texto: 'Ves la foto de tu planta, la luz que necesita, cada cuánto regarla y qué sustrato le conviene.' },
  { titulo: 'Pregunta al vivero', texto: 'Si te queda una duda, le escribes al vivero desde la misma ficha.' },
]

const FUNCIONES = [
  { icono: 'etiqueta', titulo: 'Fichas con tu foto y tu contacto', texto: 'Capturas cada planta una sola vez: nombre, cuidados y foto. Tus clientes siempre ven tu nombre y tu número de WhatsApp.' },
  { icono: 'qr', titulo: 'QR listo para imprimir', texto: 'Cada ficha genera su propio código QR en PNG, para pegarlo en la maceta o en la etiqueta.' },
  { icono: 'grafica', titulo: 'Sabes qué se escanea', texto: 'Un registro con la fecha y la hora de cada escaneo, sin pedir datos personales a tus clientes. Lo descargas en CSV.' },
]

export default function Home() {
  return (
    <main>
      <section className="hero">
        <div className="contenedor hero-dentro">
          <div className="hero-texto">
            <h1>Cada planta sale del vivero con su guía de cuidado</h1>
            <p>
              Pega un código QR en la etiqueta. Quien compra la planta lo escanea y ve
              cuánta luz necesita, cada cuánto regarla y cómo escribirte.
            </p>
            <div className="hero-acciones">
              <Link to="/f/DEMO-001?prueba=1" className="boton boton-cempasuchil">Ver una ficha de ejemplo</Link>
              <Link to="/acceso" className="enlace-claro">Soy un vivero</Link>
            </div>
          </div>
          <HeroEtiqueta />
        </div>
      </section>

      <section className="seccion" id="como">
        <div className="contenedor">
          <h2>Cómo funciona para quien compra</h2>
          <ol className="pasos">
            {PASOS.map((p, i) => (
              <li key={p.titulo}>
                <span className="paso-numero" aria-hidden="true">{i + 1}</span>
                <h3>{p.titulo}</h3>
                <p>{p.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="seccion seccion-viveros" id="viveros">
        <div className="contenedor viveros-dentro">
          <div className="viveros-intro">
            <h2>Para viveros</h2>
            <p>Dale a cada planta una guía que se queda con el cliente, y entérate de cuántas veces se abre.</p>
            <div className="hero-acciones">
              <Link to="/acceso" className="boton boton-primario">Acceso para viveros</Link>
              <Link to="/demo" className="enlace-oscuro">Ver demostración</Link>
            </div>
          </div>
          <ul className="funciones">
            {FUNCIONES.map((f) => (
              <li key={f.titulo}>
                <span className="funcion-icono"><Icono nombre={f.icono} size={22} /></span>
                <div>
                  <h3>{f.titulo}</h3>
                  <p>{f.texto}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  )
}
