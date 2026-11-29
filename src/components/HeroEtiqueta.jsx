import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import Cempasuchil from './Cempasuchil.jsx'

// Etiqueta de planta con un QR real: apunta a la ficha de ejemplo.
export default function HeroEtiqueta() {
  const [qr, setQr] = useState('')
  const enlace = `${window.location.origin}/f/DEMO-001?prueba=1`

  useEffect(() => {
    QRCode.toDataURL(enlace, { width: 360, margin: 1, color: { dark: '#0f3b2e', light: '#ffffff' } })
      .then(setQr)
      .catch(() => setQr(''))
  }, [enlace])

  return (
    <figure className="hero-etiqueta">
      <span className="hero-flor"><Cempasuchil size={130} /></span>
      <div className="etiqueta-objeto">
        <span className="etiqueta-hueco" aria-hidden="true" />
        <p className="etiqueta-nombre">Suculenta echeveria</p>
        <p className="etiqueta-guia">Escanea para ver cómo cuidarla</p>
        <div className="etiqueta-qr">
          {qr ? <img src={qr} alt="Código QR que abre una ficha de ejemplo" width="180" height="180" /> : <span className="etiqueta-qr-vacio" />}
        </div>
        <p className="etiqueta-codigo">DEMO-001</p>
      </div>
      <figcaption>Pruébalo con tu celular: este QR abre una ficha de ejemplo.</figcaption>
    </figure>
  )
}
