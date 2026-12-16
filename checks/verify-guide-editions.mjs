import { readGuideCatalog } from '../scripts/guide-catalog.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

// Read the same leaf modules as the sitemap generator. No duplicate list of slugs.
async function data(name) {
  const source = await readFile('lib/merge-guide/' + name + '.ts', 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import('data:text/javascript;base64,' + Buffer.from(outputText).toString('base64'));
}

export async function verifyEditions(worker, urls, origin, parse, attrs) {
  const registry = await data('routes');
  const { guides, guideIds, locales, languages, pathFor, sections } = registry;
  const books = await readGuideCatalog(registry);
  const cards = new Set(),
    paths = new Set(),
    downloads = new Set();
  for (const id of guideIds) {
    const targets = Object.fromEntries(
      locales.map((locale) => [languages[locale].tag, origin + pathFor(locale, id)]),
    );
    const alternates = { ...targets, 'x-default': targets.en };
    // Pin public URLs independently of the registry so case drift cannot pass
    // just because the metadata and sitemap share the same routing helper.
    for (const tag of ['zh-CN', 'zh-TW']) {
      assert.equal(targets[tag], origin + '/' + tag.toLowerCase() + '/blog/' + guides[id].slug);
    }
    for (const locale of locales) {
      const path = pathFor(locale, id),
        tag = languages[locale].tag;
      assert(!paths.has(path), 'duplicate guide ' + path);
      paths.add(path);
      assert.equal(urls.filter((url) => url === origin + path).length, 1, 'sitemap coverage ' + path);
      const res = await worker.fetch(path, { redirect: 'manual', headers: { Accept: 'text/html' } });
      assert.equal(res.status, 200, path);
      const html = await res.text(),
        page = parse(html);
      assert.equal(attrs(html.match(/<html\b[^>]*>/i)[0]).lang, tag, path);
      const links = [...html.split('</head>')[0].matchAll(/<link\b[^>]+>/gi)]
        .map((m) => attrs(m[0]))
        .filter((a) => a.hreflang);
      assert.equal(links.length, locales.length + 1, path);
      for (const link of links) assert.equal(link.rel, 'alternate', path + ' ' + link.hreflang);
      assert.deepEqual(
        Object.fromEntries(links.map((a) => [a.hreflang, a.href])),
        alternates,
        'alternate URLs ' + path,
      );
      const graph = page.structured.flatMap((v) => v['@graph'] || [v]);
      const article = graph.find((v) => v['@type'] === 'Article');
      assert.equal(article?.inLanguage, tag, path);
      assert.equal(article.url, page.canonical, path);
      assert.equal(article.headline, page.titles[0], path);
      assert.equal(
        graph.find((v) => v['@type'] === 'BreadcrumbList')?.itemListElement.at(-1).item,
        page.canonical,
        path,
      );
      assert(!cards.has(article.image), 'shared language card ' + path);
      cards.add(article.image);
      assert(html.includes('property="og:image" content="' + article.image + '"'), path);
      const card = await worker.fetch(new URL(article.image).pathname);
      assert.equal(card.status, 200, article.image);
      assert.match(card.headers.get('content-type') ?? '', /^image\/jpeg/, article.image);
      await card.body?.cancel();
      for (const target of locales)
        assert(page.hrefs.includes(pathFor(target, id)), 'selector ' + path + ' ' + target);
      for (const section of sections)
        assert(
          page.hrefs.includes('#' + section) && html.includes('id="' + section + '"'),
          path + ' #' + section,
        );
      const tool = '/tools/' + guides[id].tool;
      assert(
        urls.includes(origin + tool) && page.hrefs.filter((h) => h === tool).length === 3,
        'tool links ' + path,
      );
      const files = [...html.matchAll(/<a\b[^>]*\sdownload\b[^>]*>/gi)].map((m) => attrs(m[0]).href);
      assert(files.length > 0, 'no example ' + path);
      for (const file of files) downloads.add(file);
      const lesson = books[locale].blogs[id];
      if (id === 'merge') {
        assert.equal(lesson.title, page.titles[0], path);
        assert.equal(lesson.summary, page.description, path);
        continue;
      }
      assert.equal(lesson.headline, page.titles[0], path);
      assert.equal(lesson.summary, page.description, path);
      assert.equal(new Set(lesson.choices).size, 3, path);
      assert(lesson.choices.every(Boolean) && lesson.reason, path);
      if (locale !== 'en') {
        for (const field of ['headline', 'summary', 'explanation', 'check', 'question'])
          assert.notEqual(lesson[field], books.en.blogs[id][field], path + ' ' + field);
      }
    }
  }
  for (const file of downloads) {
    const response = await worker.fetch(file, { redirect: 'manual' });
    assert.equal(response.status, 200, file);
    assert(!response.headers.get('content-type')?.startsWith('text/html'), file);
    assert((await response.arrayBuffer()).byteLength > 100, file);
  }
  for (const locale of locales.filter((l) => l !== 'en')) {
    const response = await worker.fetch('/' + locale + '/blog/not-a-published-guide', { redirect: 'manual' });
    assert.equal(response.status, 404, 'unpublished ' + locale);
    await response.body?.cancel();
  }
  console.log(
    'Verified ' +
      paths.size +
      ' guide editions, ' +
      cards.size +
      ' social cards and ' +
      downloads.size +
      ' practice downloads.',
  );
}
