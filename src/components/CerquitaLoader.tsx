import './cerquita-loader.css'

const CENTER = 100

/** Anillo ondulado del logo: un círculo con 8 ondas. */
const WAVY_RING = Array.from({ length: 97 }, (_, i) => {
  const angle = (i / 96) * Math.PI * 2
  const radius = 61 + 3.5 * Math.sin(angle * 8)
  const x = CENTER + radius * Math.cos(angle)
  const y = CENTER + radius * Math.sin(angle)
  return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`
}).join(' ') + ' Z'

/** Puntitos que van en los huecos del anillo punteado (dasharray 7 3 sobre pathLength 80). */
const DOTS = Array.from({ length: 8 }, (_, i) => {
  const angle = ((38.25 + i * 45) * Math.PI) / 180
  return { x: CENTER + 78 * Math.cos(angle), y: CENTER + 78 * Math.sin(angle) }
})

type Props = {
  /** Texto que se lee y se muestra debajo, por ejemplo "Cargando negocio…". */
  label: string
  size?: number
  className?: string
}

/** Logo animado de Cerquita para los estados de carga. */
export function CerquitaLoader({ label, size = 120, className }: Props) {
  return (
    <div className={['cerquita-loader', className].filter(Boolean).join(' ')} role="status">
      <svg viewBox="0 0 200 200" width={size} height={size} aria-hidden="true" focusable="false">
        <g className="cl-ring cl-ring-4"><circle cx={CENTER} cy={CENTER} r="97" /></g>
        <g className="cl-ring cl-ring-3"><circle cx={CENTER} cy={CENTER} r="89" /></g>
        <g className="cl-ring cl-ring-2">
          <circle className="cl-dashed" cx={CENTER} cy={CENTER} r="78" pathLength="80" />
          {DOTS.map((dot, i) => <circle key={i} className="cl-dot" cx={dot.x} cy={dot.y} r="3" />)}
        </g>
        <g className="cl-ring cl-ring-1"><path className="cl-wavy" d={WAVY_RING} /></g>

        <ellipse className="cl-shadow" cx={CENTER} cy="141" rx="16" ry="3.5" />
        <g className="cl-pin">
          <path className="cl-pin-body" d="M100 135 C89.6 120.7 70.1 106.4 70.1 86.9 A29.9 29.9 0 1 1 129.9 86.9 C129.9 106.4 110.4 120.7 100 135 Z" />
          <path className="cl-heart" d="M100 99.9 C88.3 92.1 84.4 85.6 86.35 80.4 C88.3 74.55 96.1 73.9 100 79.75 C103.9 73.9 111.7 74.55 113.65 80.4 C115.6 85.6 111.7 92.1 100 99.9 Z" />
        </g>
      </svg>
      <span className="cerquita-loader-label">{label}</span>
    </div>
  )
}
