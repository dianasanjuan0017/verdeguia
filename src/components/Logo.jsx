import { Link } from 'react-router-dom'
import Hoja from './Hoja.jsx'

export default function Logo({ claro = true }) {
  return (
    <Link to="/" className={`logo ${claro ? 'logo-claro' : 'logo-oscuro'}`} aria-label="VerdeGuía, ir al inicio">
      <span className="logo-icono"><Hoja size={20} /></span>
      <span className="logo-texto">VerdeGuía</span>
    </Link>
  )
}
