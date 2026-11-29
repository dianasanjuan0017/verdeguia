// Si el contacto del vivero trae un número de celular, arma el enlace de WhatsApp.
// Acepta 10 dígitos (México) o 12 dígitos que empiecen con 52.
export function enlaceWhatsApp(contacto, mensaje) {
  const coincidencia = String(contacto || '').match(/\+?\d[\d\s\-().]{8,}\d/)
  if (!coincidencia) return ''
  let digitos = coincidencia[0].replace(/\D/g, '')
  if (/^0+$/.test(digitos)) return ''
  if (digitos.length === 10) digitos = '52' + digitos
  else if (!(digitos.length === 12 && digitos.startsWith('52'))) return ''
  const texto = mensaje ? `?text=${encodeURIComponent(mensaje)}` : ''
  return `https://wa.me/${digitos}${texto}`
}
