import { Link } from 'react-router-dom'
import { AYUDA_CONTACTO } from '../config.js'

export default function NoEncontrada() {
  return (
    <main className="seccion">
      <div className="contenedor contenedor-angosto mensaje-pagina">
        <h1>Esta página no existe</h1>
        <p>Revisa el enlace o vuelve a escanear el código QR de tu planta.</p>
        <p className="ayuda"><strong>Pide ayuda al vivero</strong>{AYUDA_CONTACTO}</p>
        <p><Link to="/" className="boton boton-primario">Ir al inicio</Link></p>
      </div>
    </main>
  )
}
