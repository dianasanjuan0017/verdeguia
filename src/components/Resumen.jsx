import { useMemo } from 'react'
import { claveDia, ultimosDias, formatoFechaHora } from '../utils/fechas.js'

const DIAS = 14

export default function Resumen({ accesos, nombres, fichas, viveros, esEquipo, cargando, onIr }) {
  const datos = useMemo(() => {
    const reales = accesos.filter((a) => !a.es_prueba)
    const hace7 = Date.now() - 7 * 24 * 60 * 60 * 1000
    const reales7 = reales.filter((a) => new Date(a.fecha_hora).getTime() >= hace7).length

    const dias = ultimosDias(DIAS).map((d) => ({ ...d, reales: 0, pruebas: 0 }))
    const indice = Object.fromEntries(dias.map((d, i) => [d.clave, i]))
    for (const a of accesos) {
      const i = indice[claveDia(a.fecha_hora)]
      if (i !== undefined) a.es_prueba ? dias[i].pruebas++ : dias[i].reales++
    }
    const maximo = Math.max(1, ...dias.map((d) => d.reales + d.pruebas))

    const porFicha = {}
    for (const a of accesos) {
      const f = (porFicha[a.codigo] ||= { codigo: a.codigo, reales: 0, pruebas: 0, ultimo: a.fecha_hora })
      a.es_prueba ? f.pruebas++ : f.reales++
      if (a.fecha_hora > f.ultimo) f.ultimo = a.fecha_hora
    }
    const top = Object.values(porFicha)
      .sort((x, y) => y.reales - x.reales || (y.reales + y.pruebas) - (x.reales + x.pruebas))
      .slice(0, 6)

    return { reales: reales.length, pruebas: accesos.length - reales.length, reales7, dias, maximo, top }
  }, [accesos])

  if (cargando && !accesos.length) return <p className="nota" role="status">Cargando el resumen…</p>

  return (
    <section>
      <h1 className="titulo-panel">Resumen</h1>

      <dl className="cifras">
        <div><dt>Escaneos reales</dt><dd>{datos.reales}</dd></div>
        <div><dt>Reales en los últimos 7 días</dt><dd>{datos.reales7}</dd></div>
        <div><dt>Escaneos de prueba</dt><dd>{datos.pruebas}</dd></div>
        <div><dt>Fichas</dt><dd>{fichas}</dd></div>
        {esEquipo && <div><dt>Viveros</dt><dd>{viveros}</dd></div>}
      </dl>

      {accesos.length === 0 ? (
        <div className="vacio">
          <p><strong>Todavía no hay escaneos.</strong></p>
          <p>Cuando alguien escanee un código QR, aparecerá aquí. Crea tu primera ficha en la sección Fichas.</p>
          <button onClick={() => onIr('fichas')}>Ir a Fichas</button>
        </div>
      ) : (
        <>
          <div className="bloque">
            <h2>Escaneos de los últimos {DIAS} días</h2>
            <div className="grafica" role="img" aria-label={`Escaneos por día de los últimos ${DIAS} días`}>
              {datos.dias.map((d) => {
                const total = d.reales + d.pruebas
                return (
                  <div className="barra-col" key={d.clave} title={`${d.dia} ${d.mes}: ${d.reales} reales, ${d.pruebas} de prueba`}>
                    <div className="barra-area">
                      <div className="barra-pila" style={{ height: `${(total / datos.maximo) * 100}%` }}>
                        {d.pruebas > 0 && <span className="barra-prueba" style={{ flexGrow: d.pruebas }} />}
                        {d.reales > 0 && <span className="barra-real" style={{ flexGrow: d.reales }} />}
                      </div>
                    </div>
                    <span className="barra-dia">{d.dia}</span>
                  </div>
                )
              })}
            </div>
            <p className="leyenda">
              <span className="punto punto-real" /> Reales
              <span className="punto punto-prueba" /> De prueba
            </p>
          </div>

          <div className="bloque">
            <h2>Fichas más escaneadas</h2>
            <div className="tabla-envoltura">
              <table>
                <thead><tr><th>Ficha</th><th className="num">Reales</th><th className="num">De prueba</th><th>Último escaneo</th></tr></thead>
                <tbody>
                  {datos.top.map((f) => (
                    <tr key={f.codigo}>
                      <td><strong>{nombres[f.codigo] || 'Ficha eliminada'}</strong><span className="sub">{f.codigo}</span></td>
                      <td className="num">{f.reales}</td>
                      <td className="num">{f.pruebas}</td>
                      <td>{formatoFechaHora(f.ultimo)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
      <p className="nota">Los escaneos de prueba son del equipo y no cuentan como compradores.</p>
    </section>
  )
}
