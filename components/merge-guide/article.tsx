import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  Download,
  FileText,
  Info,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import Link from '@/components/browser-link';
import Image from '@/components/browser-image';
import { ArticleBuddy } from '@/components/buddy-tool-story';
import { base, cardUrl, guideUrl } from '@/lib/merge-guide/meta';
import { languages, toolLanguage, toolPath } from '@/lib/merge-guide/routes';
import type { Edition } from '@/lib/merge-guide/publish';
import { Contents, HeaderTools, Practice, SequencePlayer, KnowledgeCheck } from './controls';
import './guide.css';

export function PublishedGuide({ locale, copy: g, lesson, id, links, published, revised }: Edition) {
  const url = guideUrl(locale, id),
    tag = languages[locale].tag;
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: g.title,
        description: g.summary,
        datePublished: published,
        dateModified: revised,
        inLanguage: tag,
        keywords: g.tags,
        mainEntityOfPage: url,
        url,
        image: cardUrl(locale, id),
        author: { '@type': 'Organization', name: 'PDF Studio', url: base + '/about' },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'PDF Studio', item: base + '/' },
          { '@type': 'ListItem', position: 2, name: g.header.learn, item: base + '/blog' },
          { '@type': 'ListItem', position: 3, name: g.title, item: url },
        ],
      },
    ],
  };
  const other = g.otherLanguage && <small lang={tag}> · {g.otherLanguage}</small>;
  const action = (label: string) => (
    <div className="mg-cta">
      <Link className="mg-primary" href={toolPath(toolLanguage(locale), id)} hrefLang={toolLanguage(locale)}>
        {label}
        <ArrowRight size={19} />
      </Link>
      {g.toolLanguage && (
        <small>
          {toolLanguage(locale) === 'en' ? (
            g.toolLanguage
          ) : (
            <a href={toolPath('en', id)} hrefLang="en">{g.toolLanguage}</a>
          )}
        </small>
      )}
    </div>
  );
  return (
    <div className="mg" lang={tag} id="guide-top">
      <header className="mg-bar">
        <div className="mg-wrap">
          <div className="mg-brand">
            <Link href="/">
              <Image
                src="/brand/pdf-studio-mark-v11.svg"
                width={32}
                height={32}
                alt="" aria-hidden="true"
                fetchPriority="high"
              />
              PDF Studio
            </Link>
            <Link href="/blog" hrefLang="en">
              <BookOpen size={17} />
              {g.header.learn}
            </Link>
          </div>
          <HeaderTools guide={id} locale={locale} labels={g.header} />
        </div>
      </header>
      <main className="mg-wrap">
        <nav className="mg-crumbs" aria-label={g.header.learn}>
          <Link href="/">PDF Studio</Link>
          <ChevronRight size={14} />
          <Link href="/blog" hrefLang="en">
            {g.header.learn}
          </Link>
          <ChevronRight size={14} />
          <span aria-current="page">{g.topic}</span>
        </nav>
        <article>
          <header className="mg-cover">
            <div>
              <div className="mg-kicker">
                <BookOpen size={17} />
                {g.topic}
              </div>
              <h1>{g.headline}</h1>
              <p>{g.summary}</p>
              {action(g.action)}
            </div>
            <SequencePlayer labels={g.diagram} flow={lesson?.pages} hero />
          </header>
          <div className="mg-byline">
            <div>
              <b>{g.by}</b>
              <span>
                {g.updated} <time dateTime={revised}>{g.date}</time>
              </span>
            </div>
            <ul>
              {g.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
          </div>
          <div className="mg-layout">
            <Contents labels={g.header} />
            <div className="mg-body">
              <section id="steps">
                <h2>{g.instructions}</h2>
                <ol className="mg-steps">
                  {g.steps.map(([title, text], i) => (
                    <li key={title}>
                      <span aria-hidden="true">{i + 1}</span>
                      <div>
                        <h3>{title}</h3>
                        <p>{text}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                {'details' in g && (
                  <div id="details">
                    {g.details.map(([heading, ...paras]) => (
                      <div key={heading}>
                        <h3>{heading}</h3>
                        {paras.map((p) => (
                          <p key={p}>{p}</p>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </section>
              <section id="proof">
                <h2 id={lesson ? 'example' : undefined}>{g.example}</h2>
                {'engine' in g && (
                  <>
                    <p className="mg-engine">
                      <ShieldCheck size={18} />
                      {g.engine}
                    </p>
                    <p>{g.explanation}</p>
                    <div className="mg-files">
                      <p>{g.samples}</p>
                      <div>
                        {['A', 'B'].map((letter, i) => (
                          <a
                            key={letter}
                            data-source={letter}
                            href={'/blog/alternate-and-mix/source-' + letter + '.pdf'}
                            download={'pdf-studio-source-' + letter + '.pdf'}
                          >
                            <FileText size={24} />
                            <div>
                              <strong>PDF {letter}</strong>
                              <small>
                                {i ? g.diagram.inputB : g.diagram.inputA} · {g.download}
                              </small>
                            </div>
                            <Download size={18} />
                          </a>
                        ))}
                      </div>
                      <a
                        href="/blog/merge-pdf/engine-checked-output.pdf"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {g.outputLink}
                        <ArrowUpRight size={18} />
                      </a>
                    </div>
                    <div className="mg-buddy">
                      <ArticleBuddy pose={1} />
                      <div>
                        <h3>{g.story}</h3>
                        <p>{g.storyBody}</p>
                      </div>
                    </div>
                    <SequencePlayer labels={g.diagram} />
                    {action(g.trySample)}
                  </>
                )}
                {lesson && (
                  <>
                    <div
                      id={id === 'split' ? 'worked-example' : lesson.result ? 'tested-example' : undefined}
                    >
                      <p>{lesson.explanation}</p>
                      <div className="mg-files">
                        <p>{lesson.labels.sample}</p>
                        <div>
                          {lesson.files.map((file, i) => (
                            <a key={file} href={file} data-source={i ? 'B' : 'A'} download>
                              <FileText size={24} />
                              <div>
                                <strong>{file.split('/').pop()}</strong>
                                <small>{lesson.labels.download}</small>
                              </div>
                              <Download size={18} />
                            </a>
                          ))}
                          {lesson.result && (
                            <a href={lesson.result} data-source="B" download>
                              <FileText size={24} />
                              <div>
                                <strong>{lesson.labels.result}</strong>
                                <small>{lesson.result.split('/').pop()}</small>
                              </div>
                              <Download size={18} />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="mg-buddy" id="buddy-story">
                      <ArticleBuddy pose={1} />
                      <div>
                        <h3>{lesson.story[0]}</h3>
                        <p>{lesson.story[1]}</p>
                      </div>
                    </div>
                    <SequencePlayer labels={g.diagram} flow={lesson.pages} />
                    {action(g.action)}
                  </>
                )}
              </section>
              {'practice' in g && <Practice labels={g.practice} />}
              {lesson && (
                <KnowledgeCheck
                  title={g.header.outline[2]}
                  question={lesson.question}
                  choices={lesson.choices}
                  answer={lesson.answer}
                  reason={lesson.reason}
                  correct={lesson.labels.correct}
                  retry={lesson.labels.retry}
                  reset={lesson.labels.reset}
                />
              )}
              <section id="check">
                <h2 id="checks">{g.checkTitle}</h2>
                <p>{g.check}</p>
                <aside>
                  <Info size={21} />
                  <div>
                    <h3>{g.limits}</h3>
                    <p>{g.limit}</p>
                  </div>
                </aside>
              </section>
              <section id="tips">
                <h2>{g.tipsTitle}</h2>
                <ul>
                  {g.tips.map((t) => (
                    <li key={t}>
                      <Check size={18} />
                      {t}
                    </li>
                  ))}
                </ul>
              </section>
              <section id="questions">
                <h2>{g.faqTitle}</h2>
                {g.faq.map(([q, answer]) => (
                  <details key={q}>
                    <summary>
                      {q}
                      <Plus size={20} />
                    </summary>
                    <p>{answer}</p>
                  </details>
                ))}
                {action(g.action)}
              </section>
              <section id="more">
                <h2>{g.more}</h2>
                {links.map(({ href, title, lang }) => (
                  <Link href={href} key={href} hrefLang={languages[lang].tag}>
                    <span>
                      {title}
                      {lang !== locale && other}
                    </span>
                    <ArrowUpRight size={18} />
                  </Link>
                ))}
              </section>
            </div>
          </div>
        </article>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
        />
      </main>
      <footer>
        <div className="mg-wrap">
          <span>
            <ShieldCheck size={17} />
            {g.keep}
          </span>
          <Link href="/privacy" hrefLang="en">
            {g.privacy}
            {other}
          </Link>
          <a href="#guide-top">
            {g.top}
            <ArrowUp size={16} />
          </a>
        </div>
      </footer>
    </div>
  );
}
