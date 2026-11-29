// Flor de cempasúchil: acento regional de la Huasteca.
export default function Cempasuchil({ size = 120 }) {
  const petalos = Array.from({ length: 16 }, (_, i) => i * 22.5)
  const interiores = Array.from({ length: 12 }, (_, i) => i * 30 + 15)
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <g transform="translate(50 50)">
        {petalos.map((a) => <ellipse key={a} cx="0" cy="-30" rx="8" ry="17" fill="#f59e0b" transform={`rotate(${a})`} />)}
        {interiores.map((a) => <ellipse key={a} cx="0" cy="-19" rx="6.5" ry="12" fill="#e07b00" transform={`rotate(${a})`} />)}
        <circle r="9" fill="#9a4a00" />
      </g>
    </svg>
  )
}
