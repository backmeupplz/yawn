import type { CSSProperties } from 'react';

export function LogoMark({ size = 36, className, style }: { size?: number; className?: string; style?: CSSProperties }) {
  return (
    <svg
      className={className}
      style={style}
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="12.5" fill="currentColor" />
      <circle cx="20" cy="12.2" r="2.4" fill="var(--logo-cut, var(--bg))" />
      <path
        d="M9.8 23.2c3.4 0 3.4-4.2 6.8-4.2s3.4 4.2 6.8 4.2 3.4-4.2 6.8-4.2"
        stroke="var(--logo-cut, var(--bg))"
        strokeWidth="2.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Wordmark({ onClick, light = false }: { onClick?: () => void; light?: boolean }) {
  const content = (
    <>
      <LogoMark size={34} className="wordmark-mark" />
      <span className="wordmark-text">yawn</span>
    </>
  );
  if (onClick) {
    return (
      <button type="button" className={`wordmark ${light ? 'wordmark--light' : ''}`} onClick={onClick} aria-label="Yawn — go to Today">
        {content}
      </button>
    );
  }
  return <span className={`wordmark ${light ? 'wordmark--light' : ''}`}>{content}</span>;
}
