import type { ReactNode } from "react";
export type PaperSymbolKind =
  | "search"
  | "chat"
  | "shield"
  | "campus"
  | "done"
  | "notes"
  | "bookmark"
  | "bell";
const colors: Record<
  PaperSymbolKind,
  { paper: string; edge: string; ink: string; wash: string }
> = {
  search: {
    paper: "#eef2fb",
    edge: "#d1dcef",
    ink: "#718ab8",
    wash: "#dce6f8",
  },
  chat: { paper: "#edf3e6", edge: "#d3dfc7", ink: "#8a9f77", wash: "#dfe9d5" },
  shield: {
    paper: "#f5eee1",
    edge: "#e4d9c1",
    ink: "#b29a75",
    wash: "#ece1c9",
  },
  campus: {
    paper: "#efebf7",
    edge: "#dbd3ed",
    ink: "#9b8aaf",
    wash: "#e3dbf0",
  },
  done: { paper: "#eaf1e6", edge: "#d1dfc9", ink: "#829c73", wash: "#dbe8d2" },
  notes: { paper: "#eef2fb", edge: "#d1dcef", ink: "#718ab8", wash: "#dce6f8" },
  bookmark: {
    paper: "#f5eee1",
    edge: "#e4d9c1",
    ink: "#b29a75",
    wash: "#ece1c9",
  },
  bell: { paper: "#efebf7", edge: "#dbd3ed", ink: "#9b8aaf", wash: "#e3dbf0" },
};
export function PaperSymbol({
  kind,
  className = "",
}: {
  kind: PaperSymbolKind;
  className?: string;
}) {
  const color = colors[kind];
  const drawings: Record<PaperSymbolKind, ReactNode> = {
    search: (
      <>
        <path d="M18 18h22v26H18z" fill={color.wash} stroke="none" />
        <path d="M22 23h10M22 28h6M22 36h7" opacity=".5" />
        <circle cx="34" cy="31" r="9" fill={color.paper} />
        <path d="m41 38 8 9" strokeWidth="2.4" />
      </>
    ),
    chat: (
      <>
        <path d="M25 28h21v16h-7l-6 5v-5h-8V28Z" fill={color.wash} />
        <path d="M15 17h26v20H27l-7 6v-6h-5V17Z" fill={color.paper} />
        <path d="M21 24h14M21 29h9" opacity=".7" />
      </>
    ),
    shield: (
      <>
        <path
          d="m32 15 15 6v12c0 9-7 15-15 19-8-4-15-10-15-19V21l15-6Z"
          fill={color.wash}
        />
        <path d="m24 33 6 6 11-13" strokeWidth="2.2" />
        <path d="m25 23 7-3 7 3" opacity=".45" />
      </>
    ),
    campus: (
      <>
        <path d="M15 29h34v20H15V29Z" fill={color.wash} />
        <path d="m12 29 20-13 20 13H12Z" fill={color.paper} />
        <path d="M22 35v8M42 35v8M32 29v20M26 49h12M32 16v-6l8 3-8 2" />
      </>
    ),
    done: (
      <>
        <path d="M18 17h21l10 10v22H18V17Z" fill={color.wash} />
        <circle cx="38" cy="26" r="2.5" fill={color.paper} />
        <path d="m24 35 6 6 11-12" strokeWidth="2.2" />
      </>
    ),
    notes: (
      <>
        <path d="M19 14h20l9 9v28H19V14Z" fill={color.wash} />
        <path d="M39 14v10h9M25 30h16M25 36h16M25 42h10" />
        <path d="M15 22v25" opacity=".4" />
      </>
    ),
    bookmark: (
      <>
        <path d="M21 15h23v35L33 42 21 50V15Z" fill={color.wash} />
        <path d="M26 21h13" opacity=".5" />
      </>
    ),
    bell: (
      <>
        <path
          d="M32 16a11 11 0 0 0-11 11v10l-5 7h32l-5-7V27a11 11 0 0 0-11-11Z"
          fill={color.wash}
        />
        <path d="M27 48c3 4 7 4 10 0M32 12v4M25 28c0-4 2-6 5-7" />
      </>
    ),
  };
  return (
    <span
      className={`paper-symbol ${className}`}
      data-kind={kind}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" fill="none">
        <path
          d="M11 6h35l10 10v40a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3Z"
          fill={color.paper}
          stroke={color.edge}
        />
        <path
          d="M46 6v9a2 2 0 0 0 2 2h8"
          fill={color.wash}
          stroke={color.edge}
        />
        <g
          stroke={color.ink}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {drawings[kind]}
        </g>
      </svg>
    </span>
  );
}
