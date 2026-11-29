import { Link, Outlet } from 'react-router-dom'
import Logo from './Logo.jsx'
import { VERSION, FECHA_VERSION } from '../version.js'

export default function Layout() {
  return (
    <div className="sitio">
      <header className="nav">
        <div className="contenedor nav-dentro">
          <Logo claro={false} />
          <nav className="nav-enlaces" aria-label="Principal">
            <a href="/#como">Cómo funciona</a>
            <Link to="/demo">Demostración</Link>
            <Link to="/acceso" className="boton boton-borde">Acceso para viveros</Link>
          </nav>
        </div>
      </header>
      <Outlet />
      <footer className="pie-sitio">
        <div className="contenedor pie-dentro">
          <div>
            <Logo claro={true} />
            <p>Guías de cuidado con código QR para las plantas de tu vivero.</p>
          </div>
          <nav aria-label="Pie de página">
            <Link to="/">Inicio</Link>
            <Link to="/demo">Demostración</Link>
            <Link to="/acceso">Acceso para viveros</Link>
          </nav>
        </div>
        <p className="contenedor pie-version">VerdeGuía {VERSION}, {FECHA_VERSION}</p>
      </footer>
    </div>
  )
}
