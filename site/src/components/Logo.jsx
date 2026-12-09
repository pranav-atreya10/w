// The Cobalt mark: a thick C with a dot in its opening
export function LogoMark({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="logo-mark">
      <path
        fillRule="evenodd"
        fill="#2665f5"
        d="M12 2a10 10 0 1 0 6.6 17.5A6.6 6.6 0 0 1 18.6 4.5 10 10 0 0 0 12 2Z"
      />
      <circle cx="19.6" cy="12" r="2" fill="#2665f5" />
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
