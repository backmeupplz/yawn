const line = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const ICONS = {
  play: <path d="M8.5 5.8v12.4L18.2 12z" {...line} fill="currentColor" strokeWidth="2.6" />,
  pause: <path d="M8 6.5v11M16 6.5v11" {...line} strokeWidth="4.4" />,
  down: <path d="m5 9 7 7 7-7" {...line} strokeWidth="2.4" />,
  close: <path d="m6.5 6.5 11 11m0-11-11 11" {...line} strokeWidth="2.4" />,
  moon: <path d="M20 14.2A8.4 8.4 0 0 1 9.8 4a8.4 8.4 0 1 0 10.2 10.2z" fill="currentColor" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4.4" fill="currentColor" />
      <path d="M12 2.6v1.8m0 15.2v1.8M2.6 12h1.8m15.2 0h1.8M5.4 5.4l1.2 1.2m10.8 10.8 1.2 1.2m0-13.2-1.2 1.2M6.6 17.4l-1.2 1.2" {...line} strokeWidth="2.2" />
    </>
  ),
  back: <Fifteen d="M11.5 5.5H16A11 11 0 1 1 5.6 13M15.5 1.5l-4 4 4 4" />,
  ahead: <Fifteen d="M20.5 5.5H16A11 11 0 1 0 26.4 13M16.5 1.5l4 4-4 4" />,
};

function Fifteen({ d }: { d: string }) {
  return (
    <g transform="scale(.75)">
      <path d={d} {...line} strokeWidth="2.2" />
      <text x="16" y="20.2" textAnchor="middle" fill="currentColor">
        15
      </text>
    </g>
  );
}

export function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}
