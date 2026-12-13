'use client';
import type {ReactNode, CSSProperties} from 'react';
type P = {size?: number; className?: string; style?: CSSProperties};
const box = (p: P, children: ReactNode, fill = 'none') => (
  <svg width={p.size ?? 14} height={p.size ?? 14} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth={1.7}
    strokeLinecap="round" strokeLinejoin="round" className={p.className} style={p.style} aria-hidden>{children}</svg>
);
export const Check = (p: P) => box(p, <path d="m5 13 4 4 9-9" />);
export const X = (p: P) => box(p, <path d="m6 6 12 12M18 6 6 18" />);
export const Plus = (p: P) => box(p, <path d="M12 5v14M5 12h14" />);
export const Trash2 = (p: P) => box(p, <><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></>);
export const GripVertical = (p: P) => box(p, <><circle cx="9" cy="7" r="1.1" /><circle cx="15" cy="7" r="1.1" /><circle cx="9" cy="12" r="1.1" /><circle cx="15" cy="12" r="1.1" /><circle cx="9" cy="17" r="1.1" /><circle cx="15" cy="17" r="1.1" /></>);
export const AlertTriangle = (p: P) => box(p, <><path d="M12 4 3 20h18z" /><path d="M12 10v4M12 17h.01" /></>);
export const Loader2 = (p: P) => box(p, <path d="M12 3a9 9 0 1 0 9 9" />);
export const ChevronRight = (p: P) => box(p, <path d="m9 5 7 7-7 7" />);
export const Upload = (p: P) => box(p, <><path d="M12 16V4" /><path d="m7 9 5-5 5 5" /><path d="M4 16v3h16v-3" /></>);
export const Play = (p: P) => box(p, <path d="M8 5.5v13l11-6.5z" />, 'currentColor');
export const Search = (p: P) => box(p, <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>);
export const Download = (p: P) => box(p, <><path d="M12 4v10m0 0 4-4m-4 4-4-4" /><path d="M5 18v2h14v-2" /></>);
export const FileText = (p: P) => box(p, <><path d="M6 3h7l5 5v13H6z" /><path d="M13 3v5h5M9 13h6M9 17h6" /></>);
export const Settings2 = (p: P) => box(p, <><circle cx="12" cy="12" r="3" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M6 6l1.5 1.5M16.5 16.5 18 18M18 6l-1.5 1.5M7.5 16.5 6 18" /></>);
