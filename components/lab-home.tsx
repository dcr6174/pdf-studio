"use client";
import { useMemo, useState } from "react";
import Link from "@/components/browser-link";
import {Search,ChevronRight} from 'lucide-react';
import {StudioGlyph} from './studio-glyph';

export type LabHomeTool = { slug: string; title: string; description: string };
export type LabHomeGroup = { id: string; title: string; tools: LabHomeTool[] };

export function LabHome({ groups }: { groups: LabHomeGroup[] }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const total = useMemo(() => groups.reduce((n, g) => n + g.tools.length, 0), [groups]);
  const shown = useMemo(
    () =>
      groups
        .map((g) => ({
          ...g,
          tools: q
            ? g.tools.filter((t) => (t.title + " " + t.description).toLowerCase().includes(q))
            : g.tools,
        }))
        .filter((g) => g.tools.length),
    [q, groups],
  );
  const shownCount = shown.reduce((n, g) => n + g.tools.length, 0);
  const card = (t: LabHomeTool) => (
    <Link key={t.slug} className="lh-card" href={"/lab/" + t.slug}>
      <StudioGlyph id={t.slug} category="image" size={44}/>
      <b>{t.title}</b>
      <span className="lh-desc">{t.description}</span>
      <span className="lh-foot">
        <span className="lh-open">
          Open <ChevronRight size={14} aria-hidden="true" />
        </span>
      </span>
    </Link>
  );
  return (
    <main className="lh-main">
      <header className="lh-hero">
        <span className="lh-pill">{total} browser tools</span>
        <h1>
          Images & creative tools

        </h1>
        <p>Photo tools, printables, drawing and study aids. Completely free, right in your browser.</p>
      <p className="lh-studios">
        <Link href="/lab/image-studio">Image Studio</Link>
        {" · "}
        <Link href="/lab/creative-studio">Creative Studio</Link>
      </p>
        <label className="lh-search">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Lab tools"
            aria-label="Search Lab tools"
          />
        </label>
      </header>
      <section className="lh-tools" aria-label="All Lab tools">
        <div className="lh-tools-head">
          <span className="lh-pill">{shownCount} tools</span>
          <h2>
            {q ? "Search results" : "All Lab tools"}
          </h2>
        </div>
        {shownCount ? (
          <>
            {!q && (
              <nav className="lh-jump" aria-label="Jump to a studio">
                {groups.map((g) => (
                  <a key={g.id} href={"#lh-group-" + g.id}>
                    {g.title}
                    <span>{g.tools.length}</span>
                  </a>
                ))}
              </nav>
            )}
            {shown.map((g) => (
              <section
                className="lh-group"
                id={"lh-group-" + g.id}
                key={g.id}
                aria-labelledby={"lh-group-" + g.id + "-title"}
              >
                <h3 id={"lh-group-" + g.id + "-title"}>
                  {g.title}
                  <span>{g.tools.length}</span>
                </h3>
                <div className="lh-grid">{g.tools.map(card)}</div>
              </section>
            ))}
          </>
        ) : (
          <p className="lh-empty" role="status">
            No Lab tools match “{query}”. Try another word.
          </p>
        )}
      </section>

    </main>
  );
}
