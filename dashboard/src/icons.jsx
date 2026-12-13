export default function Icon({ name, size = 20 }) {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  }
  switch (name) {
    case 'overview':
      return (
        <svg {...props}>
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.6" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1.6" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.6" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1.6" />
        </svg>
      )
    case 'video':
      return (
        <svg {...props}>
          <rect x="3" y="6" width="13" height="12" rx="2" />
          <path d="M16 10.5 21 8v8l-5-2.5z" />
        </svg>
      )
    case 'receipt':
      return (
        <svg {...props}>
          <path d="M6 3.5h12v17l-2-1.2-2 1.2-2-1.2-2 1.2-2-1.2-2 1.2z" />
          <path d="M9 8h6M9 12h6M9 16h3" />
        </svg>
      )
    case 'users':
      return (
        <svg {...props}>
          <circle cx="9" cy="8" r="3" />
          <path d="M3.5 19c.6-2.8 2.7-4.2 5.5-4.2s4.9 1.4 5.5 4.2" />
          <circle cx="17" cy="9" r="2.2" />
          <path d="M16.2 14.8c1.8.3 3.2 1.4 3.8 3.2" />
        </svg>
      )
    case 'chat':
      return (
        <svg {...props}>
          <path d="M5 6.5h14v9H8l-3 2.5z" />
        </svg>
      )
    case 'calendar':
      return (
        <svg {...props}>
          <rect x="3.5" y="5" width="17" height="15" rx="2" />
          <path d="M8 3.5v3M16 3.5v3M3.5 10h17" />
        </svg>
      )
    case 'search':
      return (
        <svg {...props}>
          <circle cx="11" cy="11" r="6" />
          <path d="M15.5 15.5 20 20" />
        </svg>
      )
    case 'gear':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M5.8 5.8l1.4 1.4M16.8 16.8l1.4 1.4M18.2 5.8l-1.4 1.4M7.2 16.8l-1.4 1.4" />
        </svg>
      )
    case 'sun':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="3.5" />
          <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
        </svg>
      )
    case 'moon':
      return (
        <svg {...props}>
          <path d="M16 3.5A8 8 0 1 0 20.5 14 6.2 6.2 0 0 1 16 3.5z" />
        </svg>
      )
    case 'logout':
      return (
        <svg {...props}>
          <path d="M10 6.5H6.5v11H10" />
          <path d="M10.5 12H20M16.5 8.5 20 12l-3.5 3.5" />
        </svg>
      )
    case 'close':
      return (
        <svg {...props}>
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      )
    case 'menu':
      return (
        <svg {...props}>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      )
    case 'phone':
      return (
        <svg {...props}>
          <path d="M8 4.5h2.2l1.2 3-1.6 1a12 12 0 0 0 5.5 5.5l1-1.6 3 1.2V17a1.5 1.5 0 0 1-1.6 1.5A14.5 14.5 0 0 1 6.5 6.1 1.5 1.5 0 0 1 8 4.5z" />
        </svg>
      )
    case 'reviews':
      return (
        <svg {...props}>
          <rect x="3" y="5" width="12" height="14" rx="2" />
          <path d="M8 9.2v5.6l4.6-2.8z" />
          <path d="M17.5 8.5h3.2M17.5 12h3.2M17.5 15.5h3.2" />
        </svg>
      )
    case 'play':
      return (
        <svg {...props} fill="currentColor" stroke="none">
          <path d="M8 5.2v13.6L19 12z" />
        </svg>
      )
    case 'pause':
      return (
        <svg {...props}>
          <path d="M7 5.5v13M17 5.5v13" />
        </svg>
      )
    case 'volume':
      return (
        <svg {...props}>
          <path d="M4 10h3.2L12 6.5v11L7.2 14H4z" />
          <path d="M15.5 9.5a3.2 3.2 0 0 1 0 5" />
        </svg>
      )
    case 'mute':
      return (
        <svg {...props}>
          <path d="M4 10h3.2L12 6.5v11L7.2 14H4zM16 10l4 4M20 10l-4 4" />
        </svg>
      )
    case 'expand':
      return (
        <svg {...props}>
          <path d="M4 9V4.5h4.5M20 9V4.5h-4.5M4 15v4.5h4.5M20 15v4.5h-4.5" />
        </svg>
      )
    default:
      return null
  }
}
