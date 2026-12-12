"use client";
import { useMemo, useState } from "react";
import Link from "@/components/browser-link";
import {Search,ChevronRight} from 'lucide-react';
import {StudioGlyph} from './studio-glyph';

export type LabHomeTool = { slug: string; title: string; description: string };

export function LabHome({ tools }: { tools: LabHomeTool[] }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = useMemo(
    () =>
      q
        ? tools.filter((t) => (t.title + " " + t.description).toLowerCase().includes(q))
        : tools,
    [q, tools],
  );
  return (
    <main className="lh-main">
      <header className="lh-hero">
        <span className="lh-pill">{tools.length} browser tools</span>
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
          <span className="lh-pill">{shown.length} tools</span>
          <h2>
            {q ? "Search results" : "All Lab tools"}
          </h2>
        </div>
        {shown.length ? (
          <div className="lh-grid">
            {shown.map((t) => {
              return (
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
            })}
          </div>
        ) : (
          <p className="lh-empty" role="status">
            No Lab tools match “{query}”. Try another word.
          </p>
        )}
      </section>

    </main>
  );
}
