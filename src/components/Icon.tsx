import type { SVGProps } from 'react'

export type IconName =
  | 'search'
  | 'filter'
  | 'star'
  | 'pin'
  | 'whatsapp'
  | 'phone'
  | 'instagram'
  | 'globe'
  | 'card'
  | 'delivery'
  | 'check'
  | 'check-circle'
  | 'arrow-left'
  | 'arrow-right'
  | 'chevron-down'
  | 'x'
  | 'plus'
  | 'minus'
  | 'locate'
  | 'share'
  | 'clock'
  | 'storefront'
  | 'logout'
  | 'utensils'
  | 'palette'
  | 'shirt'
  | 'sparkles'
  | 'plant'
  | 'home'
  | 'camera'
  | 'trash'
  | 'pencil'
  | 'upload'
  | 'info'
  | 'shield'
  | 'google'
  | 'message'
  | 'list'
  | 'map'
  | 'image'
  | 'tag'
  | 'calendar'
  | 'mail'
  | 'lock'
  | 'eye'
  | 'eye-off'

type IconProps = SVGProps<SVGSVGElement> & {
  name: IconName
  size?: number
}

/** Iconos de línea (trazo) inspirados en el set que usa Figma para Cerquita. */
export function Icon({ name, size = 20, ...props }: IconProps) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    ...props,
  }

  switch (name) {
    case 'search':
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="7" />
          <path d="m16.5 16.5 4.5 4.5" />
        </svg>
      )
    case 'filter':
      return (
        <svg {...common}>
          <path d="M4 6h16M4 12h16M4 18h16" />
          <circle cx="9" cy="6" r="2" fill="currentColor" stroke="none" />
          <circle cx="15" cy="12" r="2" fill="currentColor" stroke="none" />
          <circle cx="8" cy="18" r="2" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'star':
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.4-5.8-3-5.8 3 1.1-6.4L2.6 9.4l6.5-.9L12 2.6Z" />
        </svg>
      )
    case 'pin':
      return (
        <svg {...common}>
          <path d="M12 21s7-5.7 7-11a7 7 0 1 0-14 0c0 5.3 7 11 7 11Z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
      )
    case 'whatsapp':
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <path d="M12 2a9.9 9.9 0 0 0-8.5 15L2 22l5.2-1.4A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3.1.8.8-3-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.1-.2 0-.4.1-.5l.4-.5c.1-.2.1-.3 0-.5l-.8-1.8c-.2-.4-.4-.4-.5-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.8 11.8 0 0 0 4.5 4c1.6.6 2.2.5 2.6.4a2.4 2.4 0 0 0 1.6-1.1 2 2 0 0 0 .1-1.1c0-.1-.2-.2-.3-.2Z" />
        </svg>
      )
    case 'phone':
      return (
        <svg {...common}>
          <path d="M6.6 3.5c.5-.2 1 .1 1.2.5l1.3 2.9c.2.4 0 .9-.3 1.2l-1 .9a12.4 12.4 0 0 0 5.9 5.9l.9-1c.3-.4.8-.5 1.2-.3l2.9 1.3c.4.2.7.7.5 1.2l-.8 2.2a2 2 0 0 1-2.1 1.3C10.6 18.7 5.3 13.4 4.3 6.4a2 2 0 0 1 1.3-2.1l1-.8Z" />
        </svg>
      )
    case 'instagram':
      return (
        <svg {...common}>
          <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'globe':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.4 2.5 3.6 5.5 3.6 9s-1.2 6.5-3.6 9c-2.4-2.5-3.6-5.5-3.6-9S9.6 5.5 12 3Z" />
        </svg>
      )
    case 'card':
      return (
        <svg {...common}>
          <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
          <path d="M2.5 10h19M6 15h3" />
        </svg>
      )
    case 'delivery':
      return (
        <svg {...common}>
          <path d="M3 6h11v10H3zM14 9h4l3 3v4h-7z" />
          <circle cx="7" cy="18" r="1.6" />
          <circle cx="17.5" cy="18" r="1.6" />
        </svg>
      )
    case 'check':
      return (
        <svg {...common}>
          <path d="m5 12.5 4.2 4.2L19 6.8" />
        </svg>
      )
    case 'check-circle':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12.3 2.6 2.6L16.5 9" />
        </svg>
      )
    case 'arrow-left':
      return (
        <svg {...common}>
          <path d="M20 12H4M10 6l-6 6 6 6" />
        </svg>
      )
    case 'arrow-right':
      return (
        <svg {...common}>
          <path d="M4 12h16M14 6l6 6-6 6" />
        </svg>
      )
    case 'chevron-down':
      return (
        <svg {...common}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      )
    case 'x':
      return (
        <svg {...common}>
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      )
    case 'plus':
      return (
        <svg {...common}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      )
    case 'minus':
      return (
        <svg {...common}>
          <path d="M5 12h14" />
        </svg>
      )
    case 'locate':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3.5" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
        </svg>
      )
    case 'share':
      return (
        <svg {...common}>
          <circle cx="18" cy="5.5" r="2.5" />
          <circle cx="6" cy="12" r="2.5" />
          <circle cx="18" cy="18.5" r="2.5" />
          <path d="m8.2 10.8 7.6-4M8.2 13.2l7.6 4" />
        </svg>
      )
    case 'clock':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5.2l3.2 1.9" />
        </svg>
      )
    case 'logout':
      return (
        <svg {...common}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="m16 17 5-5-5-5M21 12H9" />
        </svg>
      )
    case 'storefront':
      return (
        <svg {...common}>
          <path d="M3 9.5 4.8 4h14.4L21 9.5" />
          <path d="M4 9.5V20h16V9.5" />
          <path d="M3 9.5a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
          <path d="M9 20v-5h6v5" />
        </svg>
      )
    case 'utensils':
      return (
        <svg {...common}>
          <path d="M7 3v7a2 2 0 0 0 4 0V3M9 10v11" />
          <path d="M17 3c-1.7 1.6-2.5 3.6-2.5 6 0 1.7 1 2.6 2.5 2.6s2.5-.9 2.5-2.6c0-2.4-.8-4.4-2.5-6ZM17 11.6V21" />
        </svg>
      )
    case 'palette':
      return (
        <svg {...common}>
          <path d="M12 3a9 9 0 1 0 0 18h1.2a2 2 0 0 0 0-4H12a2 2 0 0 1 0-4h4.5A4.5 4.5 0 0 0 21 8.5C21 5.4 17 3 12 3Z" />
          <circle cx="7.5" cy="9" r="1" fill="currentColor" stroke="none" />
          <circle cx="10" cy="6.5" r="1" fill="currentColor" stroke="none" />
          <circle cx="14.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'shirt':
      return (
        <svg {...common}>
          <path d="M8 3 4 5l2 5 2-1v12h8V9l2 1 2-5-4-2a4 4 0 0 1-8 0Z" />
        </svg>
      )
    case 'sparkles':
      return (
        <svg {...common}>
          <path d="m12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z" />
          <path d="m19 14 .8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14Z" />
          <path d="m5 14 .6 1.4L7 16l-1.4.6L5 18l-.6-1.4L3 16l1.4-.6L5 14Z" />
        </svg>
      )
    case 'plant':
      return (
        <svg {...common}>
          <path d="M12 21v-7" />
          <path d="M12 14c-4 0-7-2.5-7-6 4 0 7 2.5 7 6Z" />
          <path d="M12 14c4 0 7-2.5 7-6-4 0-7 2.5-7 6Z" />
          <path d="M8 21h8" />
        </svg>
      )
    case 'home':
      return (
        <svg {...common}>
          <path d="m3 11 9-8 9 8" />
          <path d="M5 10v11h14V10M9 21v-7h6v7" />
        </svg>
      )
    case 'camera':
      return (
        <svg {...common}>
          <path d="M4 7h3l1.5-2h7L17 7h3v12H4z" />
          <circle cx="12" cy="13" r="3.5" />
        </svg>
      )
    case 'pencil':
      return <svg {...common}><path d="m14 6 4 4M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z" /></svg>
    case 'trash':
      return (
        <svg {...common}>
          <path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6" />
        </svg>
      )
    case 'upload':
      return (
        <svg {...common}>
          <path d="M12 16V4M7 9l5-5 5 5" />
          <path d="M5 16v4h14v-4" />
        </svg>
      )
    case 'info':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v6M12 7.5v.5" />
        </svg>
      )
    case 'shield':
      return (
        <svg {...common}>
          <path d="M12 3 5 6v5c0 4.3 2.9 7.7 7 10 4.1-2.3 7-5.7 7-10V6l-7-3Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      )
    case 'google':
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <path d="M12 10.2v3.9h5.4c-.2 1.3-1.6 3.8-5.4 3.8a5.9 5.9 0 0 1 0-11.8c1.7 0 2.9.7 3.5 1.3l2.4-2.3A9 9 0 0 0 12 3a9 9 0 1 0 0 18c5.2 0 8.7-3.7 8.7-8.8 0-.6-.1-1.1-.2-1.6H12Z" />
        </svg>
      )
    case 'message':
      return (
        <svg {...common}>
          <path d="M4 5h16v11H9l-5 4V5Z" />
          <path d="M8 9h8M8 12h5" />
        </svg>
      )
    case 'list':
      return (
        <svg {...common}>
          <path d="M8 6h13M8 12h13M8 18h13" />
          <circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" />
          <circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" />
          <circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'map':
      return (
        <svg {...common}>
          <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z" />
          <path d="M9 3v15M15 6v15" />
        </svg>
      )
    case 'image':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="8.5" cy="9" r="1.5" />
          <path d="m4 17 5-5 4 4 3-3 4 4" />
        </svg>
      )
    case 'tag':
      return (
        <svg {...common}>
          <path d="M3 12V4h8l9 9-7 7-9-9Z" />
          <circle cx="7.5" cy="7.5" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'calendar':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M3 10h18M8 3v4M16 3v4" />
        </svg>
      )
    case 'mail':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <path d="m3.5 7 8.5 6 8.5-6" />
        </svg>
      )
    case 'lock':
      return (
        <svg {...common}>
          <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
          <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
        </svg>
      )
    case 'eye':
      return (
        <svg {...common}>
          <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
          <circle cx="12" cy="12" r="2.6" />
        </svg>
      )
    case 'eye-off':
      return (
        <svg {...common}>
          <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
          <circle cx="12" cy="12" r="2.6" />
          <path d="M4 4l16 16" />
        </svg>
      )
    default:
      return null
  }
}
