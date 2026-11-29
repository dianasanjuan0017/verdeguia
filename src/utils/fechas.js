// Fecha local en formato AAAA-MM-DD (sirve para agrupar accesos por día).
export function claveDia(fecha) {
  return new Date(fecha).toLocaleDateString('sv-SE')
}

export function ultimosDias(n) {
  const dias = []
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date()
    d.setHours(12, 0, 0, 0)
    d.setDate(d.getDate() - i)
    dias.push({ clave: claveDia(d), dia: d.getDate(), mes: d.toLocaleDateString('es-MX', { month: 'short' }) })
  }
  return dias
}

export function formatoFechaHora(fecha) {
  return new Date(fecha).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })
}
