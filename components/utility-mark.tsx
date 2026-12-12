import {StudioGlyph} from './studio-glyph';

export function UtilityMark({slug, category}: {slug:string;title?:string;category?:string}) {
  return <StudioGlyph id={slug} category={category ?? 'utilities'} size={44}/>;
}
