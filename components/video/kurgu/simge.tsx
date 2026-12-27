// Kurgu masasına özel simgeler; ötekiler `components/tasarim/ikonlar.tsx` içindedir.
const Line = ({ d, size = 24 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={d} /></svg>
);
type P = { size?: number };
export const ISplit = (p: P) => <Line {...p} d="M12 3v18M8 7H4v10h4M16 7h4v10h-4" />;
export const ISpeed = (p: P) => <Line {...p} d="M4.5 18a9 9 0 1 1 15 0M12 14l4-5M12 14h.01" />;
export const IAdjust = (p: P) => <Line {...p} d="M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4" />;
export const IJoin = (p: P) => <Line {...p} d="M4 5v14l7-7zM20 5v14l-7-7z" />;
export const ICover = (p: P) => <Line {...p} d="M5 4h14v16H5zM8.5 8h7M8.5 11h4" />;
export const IOverlay = (p: P) => <Line {...p} d="M3 5h13v9H3zM10 17v2h11v-9h-2" />;
export const IReplace = (p: P) => <Line {...p} d="M4 9h13l-3-3M20 15H7l3 3" />;
export const IVolume = (p: P) => <Line {...p} d="M4 9.5v5h3.5L12 18V6L7.500 9.500zM15.500 9.500a4 4 0 0 1 0 5M18 7a8 8 0 0 1 0 10" />;
export const IMotion = (p: P) => <Line {...p} d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M9 12h6M12 9v6" />;
export const IStyle = (p: P) => <Line {...p} d="M5 19 11 5h1l6 14M7.500 14h8M19 4v4M17 6h4" />;
export const IDice = (p: P) => <Line {...p} d="M5 5h14v14H5zM9 9h.01M15 15h.01M15 9h.01M9 15h.01M12 12h.01" />;
