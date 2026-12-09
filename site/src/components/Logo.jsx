export function LogoMark({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="logo-mark">
      <defs>
        <linearGradient id="cobalt-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8aa6ff" />
          <stop offset="1" stopColor="#2a4fe0" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="22" height="22" rx="6" fill="url(#cobalt-mark)" />
      <path d="M6.5 8h4M6.5 16h4M10.5 8v8M10.5 12h4.5M15 12h2.5" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export default function Logo({ href = '/', onClick }) {
  return (
    <a href={href} className="logo" onClick={onClick} aria-label="Cobalt home">
      <LogoMark />
      <span>Cobalt</span>
    </a>
  );
}
