import type {ComponentType} from 'react';

type IconType = ComponentType<{size?: number; 'aria-hidden'?: boolean}>;
export function ToolThumb({Icon, size = 23}: {Icon: IconType; size?: number}) {
  return <span className="tool-glyph" aria-hidden="true"><Icon size={size}/></span>;
}
