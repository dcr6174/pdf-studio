'use client';
import type {CSSProperties, ReactNode} from 'react';
import {ArrowRight} from 'lucide-react';
import {categoryCards, countLabel} from '@/lib/home-categories';
import type {Collection} from '@/lib/home-catalog';
import './home-categories.css';

/* A small picture of what each family produces, drawn in that family's own colour. */
const previews: Record<Collection, ReactNode> = {
  pdf: <>
    <rect x="6" y="5" width="20" height="30" rx="3"/>
    <path d="M12 12h8M12 18h8M12 24h5" opacity=".55"/>
    <path d="M30 20h6" strokeDasharray="3 3"/>
    <rect x="39" y="9" width="11" height="22" rx="2.5" opacity=".7"/>
  </>,
  image: <>
    <rect x="6" y="7" width="44" height="26" rx="3.5"/>
    <circle cx="17" cy="16" r="3"/>
    <path d="M10 29l10-9 7 7 5-4 9 6"/>
  </>,
  utilities: <>
    <path d="M16 7c-3.6 0-3.6 5.2-3.6 7.2 0 2.6-2.4 3.2-3.4 3.2 1 0 3.4.6 3.4 3.2 0 2 0 7.2 3.6 7.2"/>
    <path d="M40 7c3.6 0 3.6 5.2 3.6 7.2 0 2.6 2.4 3.2 3.4 3.2-1 0-3.4.6-3.4 3.2 0 2 0 7.2-3.6 7.2"/>
    <path d="M22 14h12M22 20h16M22 26h9" opacity=".6"/>
  </>,
  planning: <>
    <rect x="8" y="6" width="40" height="28" rx="3.5"/>
    <path d="M8 14h40M22 14v20M34 14v20" opacity=".45"/>
    <path d="M37 21.5l2.6 2.6 4.4-4.4"/>
  </>,
  media: <>
    <path d="M10 15v10M15 9v22M20 16v8M25 11v18M30 18v4"/>
    <path d="M38 14l10 6-10 6z" fill="currentColor" stroke="none" opacity=".85"/>
  </>,
  creative: <>
    <rect x="8" y="12" width="16" height="18" rx="3" fill="currentColor" stroke="none" opacity=".22"/>
    <rect x="18" y="7" width="16" height="18" rx="3" fill="currentColor" stroke="none" opacity=".42"/>
    <rect x="28" y="12" width="16" height="18" rx="3"/>
  </>,
  archives: <>
    <path d="M7 13h13l3 4h26v17H7z"/>
    <path d="M28 15v5M28 24v5" strokeDasharray="2.5 2.5"/>
  </>,
  business: <>
    <path d="M18 4h20v32l-3.3-2.6L31.4 36l-3.3-2.6L24.8 36l-3.3-2.6L18 36z"/>
    <path d="M23 12h10M23 18h10M23 24h6" opacity=".6"/>
  </>,
};

/* Every type in the catalogue with its size and one result it produces, in two rows instead of a wall of cards. */
export function HomeCategories({onSelect}: {onSelect: (id: string) => void}) {
  return <section className="desk-types" aria-labelledby="desk-types-title">
    <div className="desk-section-head">
      <h2 id="desk-types-title">Browse by type</h2>
      <button type="button" className="desk-types-all" onClick={() => onSelect('all')}>
        {countLabel(categoryCards.reduce((total, card) => total + card.count, 0))} tools<ArrowRight size={15} aria-hidden="true"/>
      </button>
    </div>
    <div className="desk-type-grid">
      {categoryCards.map((card, index) => <button key={card.id} type="button" className="desk-type" data-family={card.id}
        style={{'--family-hue': card.hue, '--i': index} as CSSProperties} onClick={() => onSelect(card.id)}>
        <span className="desk-type-head">
          <span className="desk-type-label">{card.label}</span>
          <span className="desk-type-count">{countLabel(card.count)}</span>
        </span>
        <span className="desk-type-art" aria-hidden="true">
          <svg viewBox="0 0 56 40" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{previews[card.id]}</svg>
        </span>
        <span className="desk-type-tool">{card.featured.title}</span>
      </button>)}
    </div>
  </section>;
}
