'use client';
import type {MouseEvent} from 'react';
import {ArrowRight} from 'lucide-react';
import {findFeaturedTool, type HomeTool} from '@/lib/home-catalog';
import Image from './browser-image';
import Link from './browser-link';
import './home-spotlight.css';

type Highlight = {tool: HomeTool; art: string; title: string; action: string; description: string; detail: string};
// A featured page that leaves the catalogue drops its card; it must not fail the module.
const highlights: Highlight[] = [
  {href: '/read', art: 'reader', title: 'PDF Reader', action: 'Open reader',
    description: 'Read, search and highlight PDFs.', detail: 'Save your reading position.'},
  {href: '/convert', art: 'converter', title: 'Universal Converter', action: 'Start converting',
    description: 'Convert documents, images and more.', detail: 'Work right on your device.'},
].flatMap(({href, ...card}) => { const tool = findFeaturedTool(href); return tool ? [{...card, tool}] : []; });
type Props = {
  follow: (event: MouseEvent<HTMLAnchorElement>, tool: HomeTool) => void;
};

export function HomeSpotlight({follow}: Props) {
  const open = (event: MouseEvent<HTMLAnchorElement>, tool: HomeTool) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    follow(event, tool);
  };
  const cards = (intro: boolean) => highlights.map(({tool, art, title, action, description, detail}) =>
    <Link key={art} href={tool.href} className={'spot-card spot-' + art} onClick={e => open(e, tool)}>
      <Image className="spot-art" src={'/brand/spotlight-' + art + '-v1.svg'} alt="" aria-hidden="true" width={230} height={168}/>
      <span className="spot-new">New</span>
      <strong>{title}</strong>
      <span className="spot-description">{description}{intro && <span> {detail}</span>}</span>
      <span className="spot-action">{action} <ArrowRight size={19} aria-hidden="true"/></span>
    </Link>);

  return <section className="home-spotlight" aria-label="Featured tools">
    {cards(false)}
  </section>;
}
