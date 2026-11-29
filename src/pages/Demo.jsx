import { Link } from 'react-router-dom'
import { VERSION } from '../version.js'

const CASOS = [
  { codigo: 'DEMO-001', titulo: 'Suculenta echeveria', texto: 'Una ficha completa, con cuidados y contacto del vivero.' },
  { codigo: 'DEMO-002', titulo: 'Helecho', texto: 'Otra ficha de ejemplo, con otros cuidados.' },
  { codigo: 'DEMO-VACIA', titulo: 'Ficha sin contenido', texto: 'Cómo se ve cuando al vivero todavía le falta capturar los cuidados.' },
  { codigo: 'NO-EXISTE', titulo: 'Código que no existe', texto: 'Qué ve quien escanea una etiqueta dañada o incorrecta: una página de ayuda.' },
]

export default function Demo() {
  return (
    <main className="seccion">
      <div className="contenedor contenedor-medio">
        <h1 className="titulo-pagina">Demostración</h1>
        <p className="lead">
          Estas fichas son ficticias y sirven para probar VerdeGuía. Es una versión de evaluación ({VERSION}).
        </p>
        <ul className="casos">
          {CASOS.map((c) => (
            <li key={c.codigo}>
              <div>
                <h2>{c.titulo}</h2>
                <p>{c.texto}</p>
                <p className="codigo-chico">{c.codigo}</p>
              </div>
              <Link to={`/f/${c.codigo}?prueba=1`} className="boton boton-primario">Abrir ficha</Link>
            </li>
          ))}
        </ul>
        <p className="nota">
          Los accesos desde esta página se guardan como prueba y no cuentan como compradores.
        </p>
      </div>
    </main>
  )
}
