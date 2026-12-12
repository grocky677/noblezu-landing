import { useId } from "react";

function octagon(radius: number) {
  const commands: string[] = [];
  for (let i = 0; i < 8; i += 1) {
    const angle = Math.PI / 8 + i * (Math.PI / 4);
    const x = 100 + radius * Math.cos(angle);
    const y = 100 + radius * Math.sin(angle);
    commands.push(`${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return `${commands.join(" ")} Z`;
}

function gem(cx: number, cy: number, size: number) {
  return `M${cx} ${cy - size} L${cx + size} ${cy} L${cx} ${cy + size} L${cx - size} ${cy} Z`;
}

type Props = {
  className?: string;
};

export function BrandMark({ className }: Props) {
  const id = useId().replace(/:/g, "");
  const gradient = `gold-${id}`;

  return (
    <svg className={className} viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F5E2B8" />
          <stop offset="48%" stopColor="#E6C98A" />
          <stop offset="100%" stopColor="#C6A15B" />
        </linearGradient>
      </defs>
      <path d={octagon(86)} fill="none" stroke={`url(#${gradient})`} strokeWidth="1.25" />
      <path d={octagon(76)} fill="none" stroke={`url(#${gradient})`} strokeWidth="0.7" opacity="0.85" />
      <path d="M100 46 L154 100 L100 154 L46 100 Z" fill="none" stroke={`url(#${gradient})`} strokeWidth="0.9" />
      <path d={gem(100, 46, 3.2)} fill={`url(#${gradient})`} />
      <path d={gem(154, 100, 3.2)} fill={`url(#${gradient})`} />
      <path d={gem(100, 154, 3.2)} fill={`url(#${gradient})`} />
      <path d={gem(46, 100, 3.2)} fill={`url(#${gradient})`} />
      <g fill={`url(#${gradient})`}>
        <path d="M78 72h16v58H78zM112 72h16v58h-16z" />
        <path d="M90 74 L106 74 L128 126 L112 126 Z" />
        <path d="M72 68h26v5H72zM108 68h26v5h-26zM72 130h26v5H72zM108 130h26v5h-26z" />
      </g>
    </svg>
  );
}
