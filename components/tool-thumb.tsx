import type {ComponentType} from 'react';

type IconType = ComponentType<{size?: number; 'aria-hidden'?: boolean}>;
type Kind = 'pdf' | 'image' | 'media' | 'utilities' | 'planning' | 'creative' | 'archives' | 'business';

/* Decorative line art behind each tool icon. One calm lavender family: only
   opacity changes, so no collection gets its own colour block. */
function Art({kind}: {kind: Kind}) {
  const p = {fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  switch (kind) {
    case 'image': return <g {...p}><rect x="96" y="12" width="56" height="44" rx="6" opacity=".55"/><circle cx="112" cy="26" r="5" opacity=".7"/><path d="M98 52l16-14 12 10 10-8 14 12" opacity=".7"/></g>;
    case 'media': return <g {...p}>{[100, 110, 120, 130, 140].map((x, i) => <path key={x} d={`M${x} ${34 - [8, 18, 11, 20, 7][i]}v${[16, 36, 22, 40, 14][i]}`} opacity={.45 + i * .08}/>)}</g>;
    case 'utilities': return <g {...p}><path d="M104 14c-8 0-8 6-8 12s-4 8-8 8c4 0 8 2 8 8s0 12 8 12" opacity=".6"/><path d="M144 14c8 0 8 6 8 12s4 8 8 8c-4 0-8 2-8 8s0 12-8 12" opacity=".6"/><path d="M114 28h20M114 38h12M114 48h18" opacity=".5"/></g>;
    case 'planning': return <g {...p}><path d="M98 56h56" opacity=".5"/><path d="M106 56V40M120 56V26M134 56V34M148 56V16" opacity=".7"/></g>;
    case 'creative': return <g {...p}><circle cx="108" cy="30" r="12" opacity=".5"/><circle cx="130" cy="38" r="12" opacity=".6"/><path d="M146 14l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" opacity=".7"/></g>;
    case 'archives': return <g {...p}><rect x="98" y="16" width="54" height="14" rx="4" opacity=".55"/><rect x="98" y="34" width="54" height="22" rx="4" opacity=".7"/><path d="M118 42h14" opacity=".7"/></g>;
    case 'business': return <g {...p}><rect x="98" y="10" width="48" height="52" rx="6" opacity=".55"/><path d="M106 24h32M106 34h32M106 44h18" opacity=".6"/></g>;
    default: return <g {...p}><rect x="104" y="8" width="44" height="56" rx="6" opacity=".55"/><path d="M112 22h28M112 32h28M112 42h18" opacity=".65"/><path d="M96 20h6M96 30h6" opacity=".35"/></g>;
  }
}

export function ToolThumb({kind, Icon}: {kind: Kind; Icon: IconType}) {
  return <span className="desk-thumb" aria-hidden="true">
    <svg viewBox="0 0 160 72" preserveAspectRatio="xMaxYMid meet" focusable="false"><Art kind={kind}/></svg>
    <span className="desk-thumb-icon"><Icon size={28} aria-hidden={true}/></span>
  </span>;
}

/* Source and result sheets for converter cards. */
export function ConvertThumb({from, to}: {from: string; to: string}) {
  return <span className="convert-thumb" aria-hidden="true">
    <span className="sheet sheet-from"><i/><i/><i/><b>{from}</b></span>
    <span className="convert-arrow">→</span>
    <span className="sheet sheet-to"><i/><i/><i/><b>{to}</b></span>
  </span>;
}
