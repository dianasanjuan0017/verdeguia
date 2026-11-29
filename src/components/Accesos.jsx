import { useMemo, useState } from 'react'
import Icono from './Icono.jsx'
import { formatoFechaHora } from '../utils/fechas.js'

function aCSV(filas) {
  const esc = (v) => `"${String(v).replace(/"/g, '""')}"`
  const encabezado = ['codigo', 'fecha_hora', 'es_prueba']
  const cuerpo = filas.map((f) => [f.codigo, f.fecha_hora, f.es_prueba ? 'prueba' : 'real'].map(esc).join(','))
  return '\uFEFF' + [encabezado.join(','), ...cuerpo].join('\n')
}

export default function Accesos({ accesos, nombres, cargando, onActualizar }) {
  const [tipo, setTipo] = useState('todos')
  const [periodo, setPeriodo] = useState('todo')
  const [busca, setBusca] = useState('')

  const visibles = useMemo(() => {
    const desde = periodo === 'hoy' ? new Date().setHours(0, 0, 0, 0)
      : periodo === '7' ? Date.now() - 7 * 24 * 60 * 60 * 1000 : 0
    const q = busca.trim().toLowerCase()
    return accesos.filter((a) =>
      (tipo === 'todos' || (tipo === 'reales' ? !a.es_prueba : a.es_prueba)) &&
      new Date(a.fecha_hora).getTime() >= desde &&
      (!q || `${a.codigo} ${nombres[a.codigo] || ''}`.toLowerCase().includes(q))
    )
  }, [accesos, nombres, tipo, periodo, busca])

  function exportar() {
    const blob = new Blob([aCSV(visibles)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `accesos-verdeguia-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section>
      <h1 className="titulo-panel">Accesos</h1>
      <p className="lead-panel">Cada fila es un escaneo de un código QR. Mostrando {visibles.length} de {accesos.length}.</p>

      <div className="filtros">
        <label>Tipo
          <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="todos">Todos</option>
            <option value="reales">Reales</option>
            <option value="pruebas">De prueba</option>
          </select>
        </label>
        <label>Periodo
          <select value={periodo} onChange={(e) => setPeriodo(e.target.value)}>
            <option value="todo">Todo</option>
            <option value="7">Últimos 7 días</option>
            <option value="hoy">Hoy</option>
          </select>
        </label>
        <label className="filtro-busqueda">Buscar ficha
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Planta o código" />
        </label>
        <div className="filtros-acciones">
          <button className="secundario" onClick={onActualizar}>Actualizar</button>
          <button onClick={exportar} disabled={!visibles.length}><Icono nombre="descargar" size={16} /> Exportar CSV</button>
        </div>
      </div>

      {cargando && !accesos.length ? <p className="nota" role="status">Cargando…</p> : visibles.length === 0 ? (
        <div className="vacio">
          <p><strong>No hay accesos con estos filtros.</strong></p>
          <p>Cambia los filtros o escanea un código QR para generar uno.</p>
        </div>
      ) : (
        <div className="tabla-envoltura">
          <table>
            <thead><tr><th>Ficha</th><th>Fecha y hora</th><th>Tipo</th></tr></thead>
            <tbody>
              {visibles.slice(0, 500).map((a) => (
                <tr key={a.id}>
                  <td><strong>{nombres[a.codigo] || 'Ficha eliminada'}</strong><span className="sub">{a.codigo}</span></td>
                  <td>{formatoFechaHora(a.fecha_hora)}</td>
                  <td><span className={`insignia ${a.es_prueba ? 'insignia-prueba' : 'insignia-real'}`}>{a.es_prueba ? 'Prueba' : 'Real'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {visibles.length > 500 && <p className="nota">Se muestran los 500 más recientes. El CSV incluye todos los accesos filtrados.</p>}
    </section>
  )
}
