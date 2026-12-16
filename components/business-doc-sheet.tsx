'use client';
import Image from './browser-image';
import {issuerInitials, toneColors, type BusinessDoc, type DocBlock, type DocColumn, type DocRow} from '@/lib/business-doc';
import './business-doc-sheet.css';

/**
 * The on-screen twin of lib/business-doc-pdf.ts. Every measurement below is the
 * PDF measurement multiplied by --pt, which is one A4 point at the current
 * preview width, so the sheet and the exported PDF stay in step.
 */
export function BusinessDocSheet({doc, ink, logo, initials}: {doc: BusinessDoc; ink: string; logo?: string; initials?: boolean}) {
  return <div className="doc-sheet" style={{'--doc-ink': ink} as React.CSSProperties}>
    <div className="doc-sheet-inner">
      <header className="doc-head">
        <div className="doc-head-id">
          {(logo || (initials !== false && issuerInitials(doc.issuer.name))) && <span className="doc-tile">{logo ? <Image alt="" aria-hidden="true" src={logo} width={44} height={44}/> : issuerInitials(doc.issuer.name)}</span>}
          <div className="doc-head-text">
            <b>{doc.issuer.name}</b>
            {doc.issuer.lines.map((line, index) => <span key={index}>{line}</span>)}
          </div>
        </div>
        <div className="doc-head-meta">
          <b className="doc-kind">{doc.title}</b>
          {doc.meta.map((item, index) => <p key={index}><span>{item.label}</span><strong>{item.value}</strong></p>)}
        </div>
      </header>
      {doc.blocks.map((block, index) => <Block key={index} block={block}/>)}
      <footer className="doc-foot">
        <span>{doc.sample ? 'Sample document · every name and number here is made up' : 'Created with PDF Studio · pdf-studio.in'}</span>
        <span>Page 1 of 1</span>
      </footer>
    </div>
  </div>;
}

function Block({block}: {block: DocBlock}) {
  if (block.type === 'spacer') return <div style={{height: 'calc(' + block.size + ' * var(--pt))'}}/>;
  if (block.type === 'parties') return <div className="doc-parties" data-count={block.parties.length}>
    {block.parties.map((party, index) => <div className="doc-party" data-accent={party.accent || undefined} key={index}>
      <span className="doc-label">{party.label}</span>
      <b>{party.name}</b>
      {party.lines.filter(Boolean).map((line, i) => <span key={i}>{line}</span>)}
    </div>)}
  </div>;
  if (block.type === 'statement') return <p className="doc-statement">{block.text}</p>;
  if (block.type === 'hero') return <div className="doc-hero">
    <strong>{block.amount}</strong>
    <div><b>{block.words}</b>{block.caption && <span>{block.caption}</span>}</div>
  </div>;
  if (block.type === 'table') return <table className="doc-table">
    <colgroup>{block.columns.map((column, index) => <col key={index} style={{width: column.width + '%'}}/>)}</colgroup>
    <thead><tr>{block.columns.map((column, index) => <th key={index} data-align={column.align ?? 'left'}>{column.label}</th>)}</tr></thead>
    <tbody>{block.rows.map((row, index) => <Row key={index} row={row} columns={block.columns}/>)}</tbody>
  </table>;
  if (block.type === 'split') return <div className="doc-split">
    {[block.left, block.right].map((panel, index) => <div className="doc-panel" key={index}>
      <div className="doc-panel-head"><span>{panel.title}</span><span>Amount</span></div>
      {panel.rows.map((row, i) => <div className="doc-panel-row" key={i}><span>{row.label}</span><span>{row.value}</span></div>)}
      <div className="doc-panel-total"><span>{panel.total.label}</span><span>{panel.total.value}</span></div>
    </div>)}
  </div>;
  if (block.type === 'totals') return <div className="doc-totals">
    <div className="doc-total-rows">
      {block.rows.map((row, index) => <div key={index}><span>{row.label}</span><span>{row.value}</span></div>)}
      <div className="doc-grand"><span>{block.grand.label}</span><strong>{block.grand.value}</strong></div>
      {block.words && <p className="doc-words">{block.words}</p>}
    </div>
  </div>;
  if (block.type === 'stats') return <div className="doc-stats">
    {block.items.map((item, index) => <div key={index} style={{'--tone': toneColors[item.tone].ink} as React.CSSProperties}>
      <span>{item.label}</span><strong>{item.value}</strong>
    </div>)}
  </div>;
  if (block.type === 'note') return <div className="doc-note">
    {block.text.split('\n').map((line, index) => <p key={index}>{line}</p>)}
  </div>;
  if (block.type === 'signatures') return <div className="doc-signatures">
    {block.items.map((item, index) => <div key={index}>
      {item.stamp && <span className="doc-stamp">Revenue<br/>stamp</span>}
      <span className="doc-sign-line"/>
      <b>{item.title}</b>
      {item.sub && <span>{item.sub}</span>}
    </div>)}
  </div>;
  return null;
}

function Row({row, columns}: {row: DocRow; columns: DocColumn[]}) {
  return <tr>{row.cells.map((cell, index) => <td key={index} data-align={columns[index]?.align ?? 'left'}>
    {cell}{row.tag && index === 0 && <span className="doc-tag" style={{'--tone': toneColors[row.tagTone ?? 'amber'].ink, '--tone-wash': toneColors[row.tagTone ?? 'amber'].wash} as React.CSSProperties}>{row.tag}</span>}
  </td>)}</tr>;
}
