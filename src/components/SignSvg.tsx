/* oxlint-disable react/only-export-components */
import { useMemo } from 'react'
import QRCode from 'qrcode'
import { TriangleAlert } from 'lucide-react'
import { FAMILY_INFO, type SafetySign, type SignFamily } from '../data/signs'
import { assetUrl } from '../lib/assets'
import { SIGN_ICONS as ICONS } from '../lib/signIcons'

/** URL pública de una ficha del generador (lo que abre el QR). */
export function fichaUrl(params: string): string {
  return `${window.location.origin}${assetUrl('')}#/senales?${params}`
}

/** QR dibujado como un único path SVG (sin dependencias de canvas). */
export function QrPath({ text, x, y, size, color = '#000' }: { text: string; x: number; y: number; size: number; color?: string }) {
  const qr = useMemo(() => QRCode.create(text, { errorCorrectionLevel: 'M' }), [text])
  const count = qr.modules.size
  const cell = size / (count + 2)
  let d = ''
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.modules.get(row, col)) d += `M${(col + 1) * cell} ${(row + 1) * cell}h${cell}v${cell}h-${cell}z`
    }
  }
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={size} height={size} fill="#fff" />
      <path d={d} fill={color} shapeRendering="crispEdges" />
    </g>
  )
}

export function Pictogram({ family, icon }: { family: SignFamily; icon: string }) {
  const Icon = ICONS[icon] ?? TriangleAlert
  const info = FAMILY_INFO[family]
  if (family === 'prohibicion')
    return (
      <g>
        <circle cx="100" cy="100" r="84" fill="#fff" stroke={info.bg} strokeWidth="16" />
        <Icon x={48} y={48} size={104} color="#111" strokeWidth={1.8} />
        <line x1="42" y1="42" x2="158" y2="158" stroke={info.bg} strokeWidth="15" />
      </g>
    )
  if (family === 'obligacion')
    return (
      <g>
        <circle cx="100" cy="100" r="92" fill={info.bg} />
        <Icon x={46} y={46} size={108} color="#fff" strokeWidth={1.8} />
      </g>
    )
  if (family === 'advertencia')
    return (
      <g>
        <path d="M100 10 L192 176 H8 Z" fill={info.bg} stroke="#111" strokeWidth="10" strokeLinejoin="round" />
        <Icon x={58} y={72} size={84} color="#111" strokeWidth={2} />
      </g>
    )
  return (
    <g>
      <rect x="6" y="6" width="188" height="188" rx="10" fill={info.bg} />
      <Icon x={40} y={40} size={120} color="#fff" strokeWidth={1.8} />
    </g>
  )
}

/** Señal completa: pictograma + panel de texto a todo el ancho + franja de QR con leyenda (opcional). */
export function SignSvg({ sign, qr, svgRef }: { sign: SafetySign; qr: boolean; svgRef?: React.Ref<SVGSVGElement> }) {
  const info = FAMILY_INFO[sign.family]
  const panelBg = sign.family === 'prohibicion' ? '#fff' : info.bg
  const panelFg = sign.family === 'prohibicion' ? info.bg : info.fg
  const lines: string[] = []
  for (const word of sign.text.split(' ')) {
    const last = lines[lines.length - 1]
    if (last && `${last} ${word}`.length <= 20) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  const fontSize = lines.length > 3 ? 11.5 : lines.length > 2 ? 13 : 15
  const panelH = Math.max(56, lines.length * fontSize * 1.2 + 18)
  const panelY = 202
  const qrY = panelY + panelH + 6
  const height = qr ? qrY + 72 : panelY + panelH + 6
  return (
    <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 200 ${height}`} className="sign-svg" role="img" aria-label={sign.text}>
      <rect width="200" height={height} fill="#fff" />
      <Pictogram family={sign.family} icon={sign.icon} />
      <rect x="6" y={panelY} width="188" height={panelH} rx="8" fill={panelBg} stroke={info.bg} strokeWidth="3" />
      <text
        x="100"
        y={panelY + panelH / 2 - ((lines.length - 1) * fontSize * 1.2) / 2 + fontSize * 0.36}
        textAnchor="middle"
        fontFamily="Arial, Helvetica, sans-serif"
        fontWeight="700"
        fontSize={fontSize}
        fill={panelFg}
      >
        {lines.map((line, index) => (
          <tspan key={index} x="100" dy={index === 0 ? 0 : fontSize * 1.2}>{line}</tspan>
        ))}
      </text>
      {qr && (
        <g>
          <rect x="6" y={qrY} width="188" height="66" rx="8" fill="#fff" stroke="#c9ced6" strokeWidth="1.5" />
          <QrPath text={fichaUrl(`s=${sign.id}`)} x={10} y={qrY + 3} size={60} />
          <text x="76" y={qrY + 22} fontFamily="Arial" fontWeight="700" fontSize="9.5" fill="#111">ESCANEE PARA VER</text>
          <text x="76" y={qrY + 35} fontFamily="Arial" fontSize="8.5" fill="#333">peligro, controles,</text>
          <text x="76" y={qrY + 46} fontFamily="Arial" fontSize="8.5" fill="#333">EPP y norma</text>
          <text x="76" y={qrY + 58} fontFamily="Arial" fontSize="7.5" fill="#666">{sign.iso ? `Ref. ISO 7010 ${sign.iso}` : 'NTP 399.010-1'}</text>
        </g>
      )}
    </svg>
  )
}
