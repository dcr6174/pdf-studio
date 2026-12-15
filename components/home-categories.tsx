'use client';
import {ArrowRight} from 'lucide-react';
import {categoryCards, type CategoryArt} from '@/lib/home-categories';
import './home-categories.css';

function Art({art}: {art: CategoryArt}) {
  if (art.kind === 'pair') return <>
    <span className="desk-art-chip">{art.from}</span>
    <ArrowRight className="desk-art-arrow" size={13} aria-hidden="true"/>
    <span className="desk-art-chip" data-tone="out">{art.to}</span>
  </>;
  if (art.kind === 'code') return <span className="desk-art-code">{art.lines.map((line, index) => <span key={index}>{line}</span>)}</span>;
  return <span className="desk-art-figure"><b>{art.value}</b><span>{art.label}</span></span>;
}

/* Every type in the catalogue with its size and one result it produces, in two rows instead of a wall of cards. */
export function HomeCategories({onSelect}: {onSelect: (id: string) => void}) {
  return <section className="desk-types" aria-labelledby="desk-types-title">
    <div className="desk-section-head">
      <h2 id="desk-types-title">Browse by type</h2>
      <button type="button" className="desk-types-all" onClick={() => onSelect('all')}>
        All {categoryCards.reduce((total, card) => total + card.count, 0).toLocaleString('en-US')} tools<ArrowRight size={15} aria-hidden="true"/>
      </button>
    </div>
    <div className="desk-type-grid">
      {categoryCards.map(card => <button key={card.id} type="button" className="desk-type" onClick={() => onSelect(card.id)}>
        <span className="desk-type-head">
          <span className="desk-type-label">{card.label}</span>
          <span className="desk-type-count">{card.count.toLocaleString('en-US')}</span>
        </span>
        <span className="desk-type-art" aria-hidden="true"><Art art={card.art}/></span>
        <span className="desk-type-tool">{card.featured.title}</span>
      </button>)}
    </div>
  </section>;
}
