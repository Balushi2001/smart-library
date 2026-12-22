import { useId } from 'react';

export function Icon({ name, className = 'icon-svg' }) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, '');
  const g = (suffix) => `${uid}-${suffix}`;

  const common3D = {
    className: `${className} icon-3d`.trim(),
    viewBox: '0 0 24 24',
    fill: 'none',
    'aria-hidden': 'true',
  };

  const commonUtility = {
    className: `${className} icon-3d-bevel`.trim(),
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.9',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  };

  switch (name) {
    case 'library':
      return (
        <svg {...common3D}>
          <defs>
            <linearGradient id={g('lib-l')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#9E6752" />
              <stop offset="55%" stopColor="#534145" />
              <stop offset="100%" stopColor="#20212B" />
            </linearGradient>
            <linearGradient id={g('lib-r')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4c6b82" />
              <stop offset="55%" stopColor="#2D4354" />
              <stop offset="100%" stopColor="#20212B" />
            </linearGradient>
            <linearGradient id={g('lib-p')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fffaf3" />
              <stop offset="100%" stopColor="#FED7A5" />
            </linearGradient>
          </defs>
          <ellipse cx="12" cy="21.2" rx="9.2" ry="1.8" fill="#20212B" fillOpacity="0.28" />
          <path
            d="M2.4 6.5L12 4.1l9.6 2.4v12.2L12 21l-9.6-2.3V6.5z"
            fill="#20212B"
            fillOpacity="0.4"
          />
          <path
            d="M2.5 5.2C2.5 4.1 3.4 3.3 4.5 3.6L12 5.4v14.2l-7.5-1.9c-1.1-.2-2-1-2-2.1V5.2z"
            fill={`url(#${g('lib-l')})`}
          />
          <path
            d="M21.5 5.2c0-1.1-.9-1.9-2-1.6L12 5.4v14.2l7.5-1.9c1.1-.2 2-1 2-2.1V5.2z"
            fill={`url(#${g('lib-r')})`}
          />
          <path d="M4.2 5.3l6.8 1.6v11l-6.8-1.6V5.3z" fill={`url(#${g('lib-p')})`} />
          <path d="M19.8 5.3L13 6.9v11l6.8-1.6V5.3z" fill="#faf5ee" />
          <path d="M5.6 8.3l3.9.9M5.6 11l3.5.8M5.6 13.7l2.6.6" stroke="#9E6752" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M18.4 8.3l-3.9.9M18.4 11l-3.5.8M18.4 13.7l-2.6.6" stroke="#2D4354" strokeWidth="1.3" strokeLinecap="round" />
          <rect x="11.15" y="4.9" width="1.7" height="14.9" rx="0.85" fill="#FED7A5" />
          <path d="M11.6 5.6v6" stroke="#ffffff" strokeWidth="0.7" strokeLinecap="round" />
        </svg>
      );

    case 'dashboard':
      return (
        <svg {...common3D}>
          <defs>
            <linearGradient id={g('d1')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4c6b82" />
              <stop offset="100%" stopColor="#2D4354" />
            </linearGradient>
            <linearGradient id={g('d2')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#94978a" />
              <stop offset="100%" stopColor="#73766A" />
            </linearGradient>
            <linearGradient id={g('d3')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FED7A5" />
              <stop offset="100%" stopColor="#9E6752" />
            </linearGradient>
          </defs>
          <rect x="3" y="4.2" width="8.5" height="9.2" rx="2.4" fill="#20212B" />
          <rect x="3" y="2.8" width="8.5" height="9.2" rx="2.4" fill={`url(#${g('d1')})`} />
          <path d="M4.5 4.2h5.5" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="1.1" strokeLinecap="round" />

          <rect x="13" y="4" width="8" height="5.8" rx="2" fill="#534145" />
          <rect x="13" y="2.8" width="8" height="5.6" rx="2" fill={`url(#${g('d2')})`} />
          <path d="M14.5 4h5" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1" strokeLinecap="round" />

          <rect x="13" y="11.4" width="8" height="10" rx="2.4" fill="#20212B" />
          <rect x="13" y="10" width="8" height="10" rx="2.4" fill={`url(#${g('d1')})`} />
          <path d="M14.5 11.4h5" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1" strokeLinecap="round" />

          <rect x="3" y="15.2" width="8.5" height="6.2" rx="2" fill="#534145" />
          <rect x="3" y="14" width="8.5" height="6.2" rx="2" fill={`url(#${g('d3')})`} />
          <path d="M4.5 15.2h5.5" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1" strokeLinecap="round" />
        </svg>
      );

    case 'books':
      return (
        <svg {...common3D}>
          <defs>
            <linearGradient id={g('bk1')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4c6b82" />
              <stop offset="100%" stopColor="#2D4354" />
            </linearGradient>
            <linearGradient id={g('bk2')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#94978a" />
              <stop offset="100%" stopColor="#73766A" />
            </linearGradient>
            <linearGradient id={g('bk3')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FED7A5" />
              <stop offset="100%" stopColor="#9E6752" />
            </linearGradient>
          </defs>
          <ellipse cx="12" cy="21" rx="9" ry="1.6" fill="#20212B" fillOpacity="0.24" />
          <rect x="3" y="4" width="5.2" height="16" rx="1.4" fill="#20212B" />
          <rect x="2.4" y="3.2" width="5.2" height="16" rx="1.4" fill={`url(#${g('bk1')})`} />
          <path d="M3.6 6.2h2.8M3.6 15.6h2.8" stroke="#FED7A5" strokeWidth="1.2" strokeLinecap="round" />

          <rect x="9" y="5.6" width="5.2" height="14.4" rx="1.4" fill="#534145" />
          <rect x="8.4" y="4.8" width="5.2" height="14.4" rx="1.4" fill={`url(#${g('bk2')})`} />
          <path d="M9.6 8h2.8M9.6 16h2.8" stroke="#fffaf3" strokeWidth="1.2" strokeLinecap="round" />

          <g transform="rotate(-10 17.5 12)">
            <rect x="15.2" y="4.6" width="5" height="15" rx="1.4" fill="#534145" />
            <rect x="14.6" y="3.8" width="5" height="15" rx="1.4" fill={`url(#${g('bk3')})`} />
            <path d="M15.8 7h2.6M15.8 15.2h2.6" stroke="#fffaf3" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'book-plus':
      return (
        <svg {...common3D}>
          <defs>
            <linearGradient id={g('bp-b')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4c6b82" />
              <stop offset="100%" stopColor="#2D4354" />
            </linearGradient>
            <linearGradient id={g('bp-g')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FED7A5" />
              <stop offset="100%" stopColor="#9E6752" />
            </linearGradient>
          </defs>
          <path d="M4.2 5.4A2.4 2.4 0 0 1 6.6 3H17v15.5H6.6a2.4 2.4 0 0 0-2.4 2.4V5.4z" fill="#20212B" />
          <path d="M3.5 4.6A2.4 2.4 0 0 1 5.9 2.2h10.5a1 1 0 0 1 1 1v14H5.9a2.4 2.4 0 0 0-2.4 2.4V4.6z" fill={`url(#${g('bp-b')})`} />
          <path d="M5.9 17.2h10.8v3.6H5.9a1.8 1.8 0 0 1 0-3.6z" fill="#FED7A5" />
          <path d="M6.8 6.5h6.2M6.8 9.5h4.5" stroke="#ffffff" strokeOpacity="0.82" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="17.8" cy="17.2" r="5" fill="#534145" />
          <circle cx="17.5" cy="16.5" r="5" fill={`url(#${g('bp-g')})`} />
          <path d="M17.5 14.3v4.4M15.3 16.5h4.4" stroke="#20212B" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );

    case 'users':
      return (
        <svg {...common3D}>
          <defs>
            <radialGradient id={g('u-h1')} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#6c8aa3" />
              <stop offset="100%" stopColor="#2D4354" />
            </radialGradient>
            <linearGradient id={g('u-b1')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4c6b82" />
              <stop offset="100%" stopColor="#2D4354" />
            </linearGradient>
            <radialGradient id={g('u-h2')} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FED7A5" />
              <stop offset="100%" stopColor="#9E6752" />
            </radialGradient>
          </defs>
          <circle cx="16.5" cy="8" r="3" fill={`url(#${g('u-h2')})`} />
          <path d="M13 19.2c.4-2.8 2.1-4.4 4.2-4.4 2.2 0 3.8 1.6 4.2 4.4 0 .6-.5 1-1.1 1H14.1c-.6 0-1.1-.4-1.1-1z" fill="#534145" />
          <circle cx="9.2" cy="7.5" r="4.1" fill="#20212B" />
          <circle cx="9" cy="7" r="4.1" fill={`url(#${g('u-h1')})`} />
          <circle cx="7.7" cy="5.7" r="1.1" fill="#ffffff" fillOpacity="0.45" />
          <path d="M2.4 19.8c.5-3.9 3.1-6 6.6-6s6.1 2.1 6.6 6c.1.7-.5 1.2-1.2 1.2H3.6c-.7 0-1.3-.5-1.2-1.2z" fill="#20212B" />
          <path d="M2.2 19c.5-3.8 3.1-5.8 6.8-5.8s6.3 2 6.8 5.8c.1.7-.5 1.2-1.2 1.2H3.4c-.7 0-1.3-.5-1.2-1.2z" fill={`url(#${g('u-b1')})`} />
        </svg>
      );

    case 'user':
      return (
        <svg {...common3D}>
          <defs>
            <radialGradient id={g('us-h')} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#a5b4fc" />
              <stop offset="100%" stopColor="#4338ca" />
            </radialGradient>
            <linearGradient id={g('us-b')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#818cf8" />
              <stop offset="100%" stopColor="#3730a3" />
            </linearGradient>
          </defs>
          <circle cx="12" cy="7.6" r="4.2" fill="#1e1b4b" fillOpacity="0.25" />
          <circle cx="12" cy="7" r="4.2" fill={`url(#${g('us-h')})`} />
          <circle cx="10.6" cy="5.6" r="1.2" fill="#ffffff" fillOpacity="0.45" />
          <path d="M4.5 20c.6-4 3.5-6.2 7.5-6.2s6.9 2.2 7.5 6.2c.1.8-.5 1.4-1.3 1.4H5.8c-.8 0-1.4-.6-1.3-1.4z" fill="#312e81" />
          <path d="M4.5 19.2c.6-3.9 3.5-6 7.5-6s6.9 2.1 7.5 6c.1.8-.5 1.4-1.3 1.4H5.8c-.8 0-1.4-.6-1.3-1.4z" fill={`url(#${g('us-b')})`} />
        </svg>
      );

    case 'user-plus':
      return (
        <svg {...common3D}>
          <defs>
            <radialGradient id={g('up-h')} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#5eead4" />
              <stop offset="100%" stopColor="#0f766e" />
            </radialGradient>
            <linearGradient id={g('up-b')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2dd4bf" />
              <stop offset="100%" stopColor="#0d9488" />
            </linearGradient>
            <linearGradient id={g('up-p')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#818cf8" />
              <stop offset="100%" stopColor="#4f46e5" />
            </linearGradient>
          </defs>
          <circle cx="9.2" cy="7.2" r="4" fill={`url(#${g('up-h')})`} />
          <path d="M2.5 19.4c.5-3.7 3.1-5.6 6.7-5.6s6.2 1.9 6.7 5.6c.1.7-.5 1.2-1.2 1.2H3.7c-.7 0-1.3-.5-1.2-1.2z" fill={`url(#${g('up-b')})`} />
          <circle cx="18.2" cy="11.2" r="4.4" fill="#312e81" />
          <circle cx="18" cy="10.6" r="4.4" fill={`url(#${g('up-p')})`} />
          <path d="M18 8.6v4M16 10.6h4" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'loans':
      return (
        <svg {...common3D}>
          <defs>
            <linearGradient id={g('ln-1')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FED7A5" />
              <stop offset="100%" stopColor="#9E6752" />
            </linearGradient>
            <linearGradient id={g('ln-2')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4c6b82" />
              <stop offset="100%" stopColor="#2D4354" />
            </linearGradient>
          </defs>
          <circle cx="12" cy="12" r="8.8" fill="#FED7A5" fillOpacity="0.38" />
          <path
            d="M4.2 10.8A7.8 7.8 0 0 1 17.5 6.4L19.6 8.5V3.5l-1.9 1.9"
            stroke={`url(#${g('ln-1')})`}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M19.8 13.2a7.8 7.8 0 0 1-13.3 4.4l-2.1-2.1v5l1.9-1.9"
            stroke={`url(#${g('ln-2')})`}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="2.8" fill="#fffaf3" stroke="#9E6752" strokeWidth="1.5" />
        </svg>
      );

    case 'available':
    case 'check-circle':
      return (
        <svg {...common3D}>
          <defs>
            <radialGradient id={g('av-g')} cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#6ee7b7" />
              <stop offset="55%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#047857" />
            </radialGradient>
          </defs>
          <circle cx="12" cy="13" r="9.2" fill="#065f46" fillOpacity="0.35" />
          <circle cx="12" cy="11.8" r="9.2" fill={`url(#${g('av-g')})`} />
          <ellipse cx="9.2" cy="7.5" rx="3.2" ry="1.4" transform="rotate(-24 9.2 7.5)" fill="#ffffff" fillOpacity="0.38" />
          <path
            d="M8 12l2.7 2.7L16.2 9.2"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'reports':
      return (
        <svg {...common3D}>
          <defs>
            <linearGradient id={g('rp-1')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4c6b82" />
              <stop offset="100%" stopColor="#2D4354" />
            </linearGradient>
            <linearGradient id={g('rp-2')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#c4856e" />
              <stop offset="100%" stopColor="#9E6752" />
            </linearGradient>
            <linearGradient id={g('rp-3')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FED7A5" />
              <stop offset="100%" stopColor="#73766A" />
            </linearGradient>
          </defs>
          <rect x="2.5" y="19.5" width="19" height="2.2" rx="1.1" fill="#20212B" fillOpacity="0.35" />
          <rect x="4.5" y="11" width="4.4" height="8.5" rx="1.2" fill="#20212B" />
          <rect x="4" y="10.4" width="4.4" height="8.5" rx="1.2" fill={`url(#${g('rp-1')})`} />

          <rect x="10.4" y="7" width="4.4" height="12.5" rx="1.2" fill="#534145" />
          <rect x="9.9" y="6.4" width="4.4" height="12.5" rx="1.2" fill={`url(#${g('rp-2')})`} />

          <rect x="16.3" y="3.6" width="4.4" height="15.9" rx="1.2" fill="#534145" />
          <rect x="15.8" y="3" width="4.4" height="15.9" rx="1.2" fill={`url(#${g('rp-3')})`} />
        </svg>
      );

    case 'settings':
      return (
        <svg {...common3D}>
          <defs>
            <linearGradient id={g('st-g')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FED7A5" />
              <stop offset="55%" stopColor="#73766A" />
              <stop offset="100%" stopColor="#534145" />
            </linearGradient>
            <radialGradient id={g('st-c')} cx="35%" cy="35%" r="70%">
              <stop offset="0%" stopColor="#9E6752" />
              <stop offset="100%" stopColor="#2D4354" />
            </radialGradient>
          </defs>
          <path
            d="M19.8 14.8a1.5 1.5 0 0 0 .3 1.7l.1.1a1.8 1.8 0 1 1-2.5 2.5l-.1-.1a1.5 1.5 0 0 0-1.7-.3 1.5 1.5 0 0 0-.9 1.4v.2a1.8 1.8 0 1 1-3.6 0v-.1a1.5 1.5 0 0 0-.9-1.4 1.5 1.5 0 0 0-1.7.3l-.1.1a1.8 1.8 0 1 1-2.5-2.5l.1-.1a1.5 1.5 0 0 0 .3-1.7 1.5 1.5 0 0 0-1.4-.9H4a1.8 1.8 0 1 1 0-3.6h.1a1.5 1.5 0 0 0 1.4-.9 1.5 1.5 0 0 0-.3-1.7l-.1-.1a1.8 1.8 0 1 1 2.5-2.5l.1.1a1.5 1.5 0 0 0 1.7.3h.1a1.5 1.5 0 0 0 .9-1.4V4a1.8 1.8 0 1 1 3.6 0v.1a1.5 1.5 0 0 0 .9 1.4 1.5 1.5 0 0 0 1.7-.3l.1-.1a1.8 1.8 0 1 1 2.5 2.5l-.1.1a1.5 1.5 0 0 0-.3 1.7v.1a1.5 1.5 0 0 0 1.4.9h.2a1.8 1.8 0 1 1 0 3.6h-.1a1.5 1.5 0 0 0-1.4.9z"
            transform="translate(0.5 0.9)"
            fill="#1e293b"
            fillOpacity="0.35"
          />
          <path
            d="M19.8 14.8a1.5 1.5 0 0 0 .3 1.7l.1.1a1.8 1.8 0 1 1-2.5 2.5l-.1-.1a1.5 1.5 0 0 0-1.7-.3 1.5 1.5 0 0 0-.9 1.4v.2a1.8 1.8 0 1 1-3.6 0v-.1a1.5 1.5 0 0 0-.9-1.4 1.5 1.5 0 0 0-1.7.3l-.1.1a1.8 1.8 0 1 1-2.5-2.5l.1-.1a1.5 1.5 0 0 0 .3-1.7 1.5 1.5 0 0 0-1.4-.9H4a1.8 1.8 0 1 1 0-3.6h.1a1.5 1.5 0 0 0 1.4-.9 1.5 1.5 0 0 0-.3-1.7l-.1-.1a1.8 1.8 0 1 1 2.5-2.5l.1.1a1.5 1.5 0 0 0 1.7.3h.1a1.5 1.5 0 0 0 .9-1.4V4a1.8 1.8 0 1 1 3.6 0v.1a1.5 1.5 0 0 0 .9 1.4 1.5 1.5 0 0 0 1.7-.3l.1-.1a1.8 1.8 0 1 1 2.5 2.5l-.1.1a1.5 1.5 0 0 0-.3 1.7v.1a1.5 1.5 0 0 0 1.4.9h.2a1.8 1.8 0 1 1 0 3.6h-.1a1.5 1.5 0 0 0-1.4.9z"
            fill={`url(#${g('st-g')})`}
          />
          <circle cx="12" cy="12" r="3.8" fill={`url(#${g('st-c')})`} />
          <circle cx="12" cy="12" r="1.4" fill="#ffffff" fillOpacity="0.7" />
        </svg>
      );

    case 'shield':
      return (
        <svg {...common3D}>
          <defs>
            <linearGradient id={g('sh-g')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4c6b82" />
              <stop offset="100%" stopColor="#2D4354" />
            </linearGradient>
          </defs>
          <path d="M12 22.4s8.2-4 8.2-10V5.6L12 2.6 3.8 5.6v6.8c0 6 8.2 10 8.2 10z" fill="#20212B" fillOpacity="0.35" />
          <path d="M12 21.6s8-3.8 8-9.8V5.1L12 2.2 4 5.1v6.7c0 6 8 9.8 8 9.8z" fill={`url(#${g('sh-g')})`} />
          <path d="M12 2.2v19.4c0 0 8-3.8 8-9.8V5.1L12 2.2z" fill="#ffffff" fillOpacity="0.14" />
          <path d="M8.8 12l2.3 2.3 4.3-4.3" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'crown':
      return (
        <svg {...common3D}>
          <defs>
            <linearGradient id={g('cr-g')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          <path d="M3.2 18.6h17.6l-1.3-9.5-4.4 3.8L12 7l-3.1 5.9-4.4-3.8-1.3 9.5z" fill="#78350f" fillOpacity="0.35" />
          <path d="M3.2 17.6h17.6l-1.3-9.5-4.4 3.8L12 6l-3.1 5.9-4.4-3.8-1.3 9.5z" fill={`url(#${g('cr-g')})`} />
          <rect x="4" y="19.2" width="16" height="2" rx="1" fill="#d97706" />
          <circle cx="12" cy="5.2" r="1.3" fill="#fef08a" />
          <circle cx="4.4" cy="8.2" r="1.1" fill="#fde047" />
          <circle cx="19.6" cy="8.2" r="1.1" fill="#fde047" />
        </svg>
      );

    case 'lock':
      return (
        <svg {...common3D}>
          <defs>
            <linearGradient id={g('lk-g')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#9E6752" />
              <stop offset="100%" stopColor="#534145" />
            </linearGradient>
          </defs>
          <path d="M7.5 11V7.5a4.5 4.5 0 0 1 9 0V11" stroke="#73766A" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="4.5" y="11" width="15" height="10.8" rx="3" fill="#20212B" />
          <rect x="4.5" y="10" width="15" height="10.4" rx="3" fill={`url(#${g('lk-g')})`} />
          <circle cx="12" cy="14.5" r="1.5" fill="#ffffff" />
          <path d="M12 15.6v2.2" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    case 'key':
      return (
        <svg {...common3D}>
          <defs>
            <linearGradient id={g('ky-g')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
          </defs>
          <path d="M11.6 13.4l8.8-8.8 1.8 1.8-1.8 1.8 1.6 1.6-2 2-1.6-1.6-5.2 5.2" stroke={`url(#${g('ky-g')})`} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="7.8" cy="16" r="5" fill="#92400e" />
          <circle cx="7.5" cy="15.3" r="5" fill={`url(#${g('ky-g')})`} />
          <circle cx="6.8" cy="14.6" r="1.7" fill="#fffbeb" />
        </svg>
      );

    case 'sparkles':
      return (
        <svg {...common3D}>
          <defs>
            <linearGradient id={g('sp-g')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#ea580c" />
            </linearGradient>
          </defs>
          <path d="M12 2.5l2.1 5.2 5.2 2.1-5.2 2.1L12 17.1l-2.1-5.2-5.2-2.1 5.2-2.1L12 2.5z" fill={`url(#${g('sp-g')})`} />
          <path d="M19 14.6l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1 1-2.4z" fill="#38bdf8" />
          <path d="M5.2 15.8l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7.7-1.6z" fill="#a78bfa" />
        </svg>
      );

    case 'calendar':
      return (
        <svg {...common3D}>
          <defs>
            <linearGradient id={g('cl-t')} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#0ea5e9" />
            </linearGradient>
          </defs>
          <rect x="3" y="5" width="18" height="16.5" rx="3.2" fill="#cbd5e1" />
          <rect x="3" y="4.2" width="18" height="16" rx="3.2" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
          <path d="M3 7.4A3.2 3.2 0 0 1 6.2 4.2h11.6A3.2 3.2 0 0 1 21 7.4v2.4H3V7.4z" fill={`url(#${g('cl-t')})`} />
          <rect x="7" y="2.2" width="2" height="3.6" rx="1" fill="#475569" />
          <rect x="15" y="2.2" width="2" height="3.6" rx="1" fill="#475569" />
          <rect x="6.5" y="12.5" width="3" height="2.6" rx="0.8" fill="#6366f1" />
          <rect x="10.8" y="12.5" width="3" height="2.6" rx="0.8" fill="#0d9488" />
          <rect x="15" y="12.5" width="2.6" height="2.6" rx="0.8" fill="#94a3b8" />
        </svg>
      );

    case 'award':
      return (
        <svg {...common3D}>
          <defs>
            <radialGradient id={g('aw-g')} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#d97706" />
            </radialGradient>
          </defs>
          <path d="M9 13.4L7.2 22l4.8-2.6L16.8 22 15 13.4" fill="#4f46e5" />
          <circle cx="12" cy="9" r="6" fill="#92400e" />
          <circle cx="12" cy="8.4" r="6" fill={`url(#${g('aw-g')})`} />
          <circle cx="12" cy="8.4" r="3.4" fill="#fef3c7" fillOpacity="0.45" />
        </svg>
      );

    case 'bookmark':
      return (
        <svg {...common3D}>
          <defs>
            <linearGradient id={g('bm-g')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#a78bfa" />
              <stop offset="100%" stopColor="#4f46e5" />
            </linearGradient>
          </defs>
          <path d="M6.5 3.8A2 2 0 0 1 8.5 1.8h8a2 2 0 0 1 2 2v17.4l-6-4-6 4V3.8z" fill="#312e81" />
          <path d="M5.8 3.2A2 2 0 0 1 7.8 1.2h8a2 2 0 0 1 2 2v17.2l-6-4-6 4V3.2z" fill={`url(#${g('bm-g')})`} />
          <path d="M8.5 5.2h6.4" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );

    case 'info':
      return (
        <svg {...common3D}>
          <defs>
            <radialGradient id={g('in-g')} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#7dd3fc" />
              <stop offset="100%" stopColor="#0284c7" />
            </radialGradient>
          </defs>
          <circle cx="12" cy="12.8" r="9.2" fill="#075985" fillOpacity="0.35" />
          <circle cx="12" cy="11.8" r="9.2" fill={`url(#${g('in-g')})`} />
          <path d="M12 10.6v5.2" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="12" cy="7.6" r="1.2" fill="#ffffff" />
        </svg>
      );

    case 'alert-triangle':
      return (
        <svg {...common3D}>
          <defs>
            <linearGradient id={g('al-g')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#dc2626" />
            </linearGradient>
          </defs>
          <path d="M10.4 4.2L2.1 18.5a2 2 0 0 0 1.7 3h16.4a2 2 0 0 0 1.7-3L13.6 4.2a2 2 0 0 0-3.2 0z" fill="#7f1d1d" fillOpacity="0.35" />
          <path d="M10.4 3.4L2.1 17.7a2 2 0 0 0 1.7 3h16.4a2 2 0 0 0 1.7-3L13.6 3.4a2 2 0 0 0-3.2 0z" fill={`url(#${g('al-g')})`} />
          <path d="M12 9v4.6" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="12" cy="16.8" r="1.15" fill="#ffffff" />
        </svg>
      );

    case 'search':
      return (
        <svg {...commonUtility}>
          <circle cx="11" cy="11" r="7" fill="currentColor" fillOpacity="0.16" />
          <path d="M8.5 8.5a3.5 3.5 0 0 1 4-0.8" strokeOpacity="0.7" />
          <path d="M21 21l-4.35-4.35" strokeWidth="2.3" />
        </svg>
      );

    case 'menu':
      return (
        <svg {...commonUtility}>
          <path d="M4 6h16" />
          <path d="M4 12h16" />
          <path d="M4 18h10" />
        </svg>
      );

    case 'close':
      return (
        <svg {...commonUtility}>
          <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.1" stroke="none" />
          <path d="M17 7L7 17" />
          <path d="M7 7l10 10" />
        </svg>
      );

    case 'plus':
      return (
        <svg {...common3D}>
          <circle cx="12" cy="12.6" r="9.2" fill="currentColor" fillOpacity="0.22" />
          <circle cx="12" cy="11.8" r="9.2" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.7" />
          <path d="M12 7.5v8.6M7.7 11.8h8.6" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
        </svg>
      );

    case 'refresh':
      return (
        <svg {...common3D}>
          <circle cx="12" cy="12.5" r="9" fill="currentColor" fillOpacity="0.14" />
          <path d="M20.5 12a8.5 8.5 0 1 1-2.5-6" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M20.8 4.2v4.6h-4.6" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'save':
      return (
        <svg {...common3D}>
          <rect x="3.5" y="4" width="17" height="17.5" rx="3" fill="currentColor" fillOpacity="0.18" />
          <path d="M18.5 21H5.5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h10.2L20 7.3V19a2 2 0 0 1-1.5 2z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="7" y="13" width="10" height="7.5" rx="1.4" fill="#FED7A5" fillOpacity="0.65" stroke="currentColor" strokeWidth="1.4" />
          <rect x="7.5" y="3.5" width="7" height="4.2" rx="1" fill="#ffffff" fillOpacity="0.7" />
        </svg>
      );

    case 'reset':
      return (
        <svg {...common3D}>
          <circle cx="12" cy="12.4" r="9" fill="currentColor" fillOpacity="0.14" />
          <path d="M3.5 12a8.5 8.5 0 1 0 2.7-6.2L3.5 8.2" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="3.5 3.4 3.5 8.2 8.3 8.2" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'edit':
      return (
        <svg {...common3D}>
          <rect x="3.5" y="18.6" width="17" height="2.4" rx="1.2" fill="currentColor" fillOpacity="0.28" />
          <path d="M16.4 3.6a2.2 2.2 0 0 1 3.1 3.1L8.4 17.8l-4.2 1.1 1.1-4.2L16.4 3.6z" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M14.2 5.8l3.1 3.1" stroke="#FED7A5" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'trash':
      return (
        <svg {...common3D}>
          <rect x="4" y="5.2" width="16" height="2.6" rx="1.3" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="1.6" />
          <path d="M9 5.2V3.8A1.3 1.3 0 0 1 10.3 2.5h3.4A1.3 1.3 0 0 1 15 3.8v1.4" stroke="currentColor" strokeWidth="1.8" />
          <path d="M6.2 7.8l1 11.7a2 2 0 0 0 2 1.8h5.6a2 2 0 0 0 2-1.8l1-11.7H6.2z" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M10.2 11v6.2M13.8 11v6.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'check':
      return (
        <svg {...common3D}>
          <circle cx="12" cy="12.6" r="9.2" fill="currentColor" fillOpacity="0.22" />
          <circle cx="12" cy="11.8" r="9.2" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.7" />
          <path d="M8 12l2.7 2.8 5.4-5.4" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'power':
      return (
        <svg {...common3D}>
          <circle cx="12" cy="12.4" r="9.2" fill="currentColor" fillOpacity="0.18" />
          <path d="M12 4v7.5" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M7.1 6.8a7.2 7.2 0 1 0 9.8 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'clock':
      return (
        <svg {...common3D}>
          <defs>
            <linearGradient id={g('ck-g')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FED7A5" />
              <stop offset="100%" stopColor="#9E6752" />
            </linearGradient>
          </defs>
          <circle cx="12" cy="12.8" r="9.2" fill="#534145" fillOpacity="0.3" />
          <circle cx="12" cy="11.8" r="9.2" fill={`url(#${g('ck-g')})`} />
          <circle cx="12" cy="11.8" r="6.4" fill="#fffaf3" fillOpacity="0.25" />
          <path d="M12 7.5v4.5l3.2 2" stroke="#20212B" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'download':
      return (
        <svg {...common3D}>
          <rect x="3" y="14.5" width="18" height="6.2" rx="2.4" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.7" />
          <path d="M12 3.5v10.5m0 0l-4-4m4 4l4-4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'printer':
      return (
        <svg {...common3D}>
          <rect x="6" y="3" width="12" height="6" rx="1.4" fill="#FED7A5" fillOpacity="0.45" stroke="currentColor" strokeWidth="1.7" />
          <rect x="2.5" y="8.5" width="19" height="9" rx="2.6" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.8" />
          <rect x="6.5" y="13.5" width="11" height="7.8" rx="1.5" fill="#fffaf3" fillOpacity="0.9" stroke="currentColor" strokeWidth="1.6" />
          <line x1="9" y1="16.4" x2="15" y2="16.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="9" y1="18.8" x2="13" y2="18.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case 'eye':
      return (
        <svg {...common3D}>
          <path d="M1.8 12s3.9-7 10.2-7 10.2 7 10.2 7-3.9 7-10.2 7S1.8 12 1.8 12z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="3.6" fill="currentColor" fillOpacity="0.42" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="11" cy="11" r="1.1" fill="#ffffff" />
        </svg>
      );

    case 'eye-off':
      return (
        <svg {...commonUtility}>
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
          <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </svg>
      );

    case 'sun':
      return (
        <svg {...common3D}>
          <defs>
            <radialGradient id={g('sun-core')} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#d97706" />
            </radialGradient>
          </defs>
          <circle cx="12" cy="12" r="9.5" fill="#fbbf24" fillOpacity="0.18" />
          <g stroke="#f59e0b" strokeWidth="2.1" strokeLinecap="round">
            <line x1="12" y1="2.2" x2="12" y2="4.2" />
            <line x1="12" y1="19.8" x2="12" y2="21.8" />
            <line x1="2.2" y1="12" x2="4.2" y2="12" />
            <line x1="19.8" y1="12" x2="21.8" y2="12" />
            <line x1="5.1" y1="5.1" x2="6.5" y2="6.5" />
            <line x1="17.5" y1="17.5" x2="18.9" y2="18.9" />
            <line x1="18.9" y1="5.1" x2="17.5" y2="6.5" />
            <line x1="6.5" y1="17.5" x2="5.1" y2="18.9" />
          </g>
          <circle cx="12" cy="12.6" r="5.2" fill="#b45309" fillOpacity="0.32" />
          <circle cx="12" cy="12" r="5.2" fill={`url(#${g('sun-core')})`} />
          <ellipse cx="10.4" cy="10.2" rx="1.9" ry="1" transform="rotate(-28 10.4 10.2)" fill="#ffffff" fillOpacity="0.55" />
        </svg>
      );

    case 'moon':
      return (
        <svg {...common3D}>
          <defs>
            <linearGradient id={g('mn-g')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e0e7ff" />
              <stop offset="50%" stopColor="#818cf8" />
              <stop offset="100%" stopColor="#4338ca" />
            </linearGradient>
          </defs>
          <circle cx="12" cy="12" r="9.5" fill="#6366f1" fillOpacity="0.16" />
          <path
            d="M20.2 14.3A8.2 8.2 0 0 1 9.7 3.8a8.4 8.4 0 1 0 10.5 10.5z"
            transform="translate(0.5 0.8)"
            fill="#1e1b4b"
            fillOpacity="0.35"
          />
          <path
            d="M20.2 14.1A8.2 8.2 0 0 1 9.9 3.8a8.4 8.4 0 1 0 10.3 10.3z"
            fill={`url(#${g('mn-g')})`}
          />
          <path
            d="M17.8 5.2l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8.8-1.9z"
            fill="#fde047"
          />
          <circle cx="14.5" cy="9.5" r="0.85" fill="#5eead4" />
        </svg>
      );

    case 'globe':
      return (
        <svg {...common3D}>
          <defs>
            <radialGradient id={g('gl-s')} cx="35%" cy="30%" r="72%">
              <stop offset="0%" stopColor="#FED7A5" />
              <stop offset="52%" stopColor="#9E6752" />
              <stop offset="100%" stopColor="#2D4354" />
            </radialGradient>
          </defs>
          <circle cx="12" cy="12.7" r="9.2" fill="#20212B" fillOpacity="0.28" />
          <circle cx="12" cy="11.8" r="9.2" fill={`url(#${g('gl-s')})`} />
          <ellipse
            cx="12"
            cy="11.8"
            rx="4.2"
            ry="9.1"
            stroke="#ffffff"
            strokeOpacity="0.6"
            strokeWidth="1.35"
          />
          <path
            d="M3.4 9h17.2M3.4 14.6h17.2"
            stroke="#ffffff"
            strokeOpacity="0.6"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <ellipse
            cx="9.2"
            cy="7.4"
            rx="3.1"
            ry="1.2"
            transform="rotate(-24 9.2 7.4)"
            fill="#ffffff"
            fillOpacity="0.35"
          />
        </svg>
      );

    case 'login':
      return (
        <svg {...commonUtility}>
          <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
          <polyline points="10 17 15 12 10 7" />
          <line x1="15" y1="12" x2="3" y2="12" />
        </svg>
      );

    case 'logout':
      return (
        <svg {...commonUtility}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
      );

    case 'upload':
      return (
        <svg {...commonUtility}>
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
      );

    case 'file-pdf':
      return (
        <svg {...commonUtility}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill="currentColor" fillOpacity="0.14" />
          <polyline points="14 2 14 8 20 8" />
          <path d="M8 14h2.5a1.5 1.5 0 0 0 0-3H8v5" />
          <path d="M14.5 11v5" />
          <path d="M14.5 13.5h2" />
        </svg>
      );

    case 'paperclip':
      return (
        <svg {...commonUtility}>
          <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
        </svg>
      );

    case 'external-link':
      return (
        <svg {...commonUtility}>
          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
          <polyline points="15 3 21 3 21 9" />
          <line x1="10" y1="14" x2="21" y2="3" />
        </svg>
      );

    case 'bell':
      return (
        <svg {...common3D}>
          <defs>
            <linearGradient id={g('bl-g')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FED7A5" />
              <stop offset="55%" stopColor="#9E6752" />
              <stop offset="100%" stopColor="#534145" />
            </linearGradient>
          </defs>
          <path
            d="M18 8.5a6 6 0 1 0-12 0c0 6.5-2.8 8.2-2.8 8.2h17.6S18 15 18 8.5z"
            transform="translate(0.5 1)"
            fill="#20212B"
            fillOpacity="0.28"
          />
          <path
            d="M18 8.2a6 6 0 1 0-12 0c0 6.5-2.8 8.2-2.8 8.2h17.6S18 14.7 18 8.2z"
            fill={`url(#${g('bl-g')})`}
          />
          <path d="M9.7 18.2a2.5 2.5 0 0 0 4.6 0" stroke="#9E6752" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="12" cy="2.6" r="1.1" fill="#FED7A5" />
        </svg>
      );

    case 'activity':
      return (
        <svg {...common3D}>
          <defs>
            <linearGradient id={g('act-g')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FED7A5" />
              <stop offset="100%" stopColor="#9E6752" />
            </linearGradient>
          </defs>
          <rect x="4" y="3.8" width="16" height="17.2" rx="3.2" fill="#20212B" fillOpacity="0.3" />
          <rect x="3.5" y="2.6" width="16.5" height="17.5" rx="3.2" fill={`url(#${g('act-g')})`} />
          <path d="M6.5 11.4h2.5l1.6-3.4 2.4 6.2 1.6-2.8h2.4" stroke="#20212B" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M7.5 6.4h8.5" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );

    case 'qr':
      return (
        <svg {...common3D}>
          <rect x="3" y="3" width="7.5" height="7.5" rx="1.6" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.8" />
          <rect x="5.4" y="5.4" width="2.7" height="2.7" rx="0.6" fill="currentColor" />
          <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.6" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.8" />
          <rect x="15.9" y="5.4" width="2.7" height="2.7" rx="0.6" fill="currentColor" />
          <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.6" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.8" />
          <rect x="5.4" y="15.9" width="2.7" height="2.7" rx="0.6" fill="currentColor" />
          <path d="M14 14h3v3h-3zM18 14h3v2.2M14 18.5h2.5V21M18.5 18.5H21V21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    default:
      return null;
  }
}
