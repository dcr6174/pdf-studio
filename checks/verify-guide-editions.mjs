import { DOMParser } from '@xmldom/xmldom';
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
  const { guides, guideIds, languages, pathFor, sections } = registry;
  const sitemap = new DOMParser().parseFromString(
    await readFile('dist/client/sitemap.xml', 'utf8'),
    'application/xml',
  );
  const mapped = new Map();
  for (const entry of Array.from(sitemap.getElementsByTagName('url'))) {
    const loc = entry.getElementsByTagName('loc')[0].textContent;
    const links = Array.from(entry.getElementsByTagNameNS('http://www.w3.org/1999/xhtml', 'link'));
    if (!links.length) continue;
    assert(!mapped.has(loc), 'duplicate sitemap language group ' + loc);
    for (const item of links) assert.equal(item.getAttribute('rel'), 'alternate');
    const pairs = Object.fromEntries(
      links.map((item) => [item.getAttribute('hreflang'), item.getAttribute('href')]),
    );
    assert.equal(links.length, Object.keys(pairs).length, loc);
    mapped.set(loc, pairs);
  }
  for (const id of registry.toolKeys) {
    const expected = Object.fromEntries(
      ['en', 'hi', 'te'].map((locale) => [
        locale,
        origin + (locale === 'en' ? '' : '/' + locale) + registry.toolPaths[id],
      ]),
    );
    for (const [lang, url] of Object.entries(expected)) {
      assert.equal(urls.filter((v) => v === url).length, 1, url);
      const response = await worker.fetch(new URL(url).pathname, {
        redirect: 'manual',
        headers: { Accept: 'text/html' },
      });
      assert.equal(response.status, 200, url);
      const html = await response.text(),
        page = parse(html);
      assert.equal(page.canonical, url);
      assert.equal(attrs(html.match(/<html\b[^>]*>/i)[0]).lang, lang, url);
      const alternates = { ...expected, 'x-default': expected.en };
      const links = [...html.split('</head>')[0].matchAll(/<link\b[^>]+>/gi)]
        .map((m) => attrs(m[0]))
        .filter((a) => a.hreflang);
      assert.equal(links.length, 4, url);
      assert(
        links.every((l) => l.rel === 'alternate'),
        url,
      );
      assert.deepEqual(Object.fromEntries(links.map((l) => [l.hreflang, l.href])), alternates, url);
      assert.deepEqual(mapped.get(url), alternates, url);
      mapped.delete(url);
      const menu = html.match(/<nav[^>]+class="lt-locales"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
      assert(menu, 'missing language selector ' + url);
      const choices = [...menu.matchAll(/<a\b[^>]+>/gi)].map((m) => attrs(m[0]));
      assert.equal(choices.length, 3, url);
      assert.deepEqual(Object.fromEntries(choices.map((a) => [a.hreflang, origin + a.href])), expected, url);
      if (lang !== 'en') {
        assert.equal(
          page.structured.find((item) => item['@type'] === 'WebApplication')?.inLanguage,
          lang,
          url,
        );
        if (guideIds.includes(id)) assert(page.hrefs.includes(pathFor(lang, id)), url);
      }
    }
  }
  for (const bad of [
    '/zh-cn/tools/merge-pdf',
    '/zh-tw/read',
    '/hi/tools/not-a-tool',
    '/te/tools/organize-pdf',
  ]) {
    const response = await worker.fetch(bad, { redirect: 'manual' });
    assert.equal(response.status, 404, bad);
    await response.body?.cancel();
  }
  const books = await readGuideCatalog(registry);
  const cards = new Set(),
    paths = new Set(),
    downloads = new Set();
  for (const id of guideIds) {
    const locales = registry.guideLocales(id);
    const targets = Object.fromEntries(
      locales.map((locale) => [languages[locale].tag, origin + pathFor(locale, id)]),
    );
    const alternates = { ...targets, 'x-default': targets.en };
    // Pin public URLs independently of the registry so case drift cannot pass
    // just because the metadata and sitemap share the same routing helper.
    for (const tag of ['zh-CN', 'zh-TW']) {
      if (!locales.includes(tag.toLowerCase())) continue;
      assert.equal(targets[tag], origin + '/' + tag.toLowerCase() + '/blog/' + guides[id].slug);
    }
    for (const locale of locales) {
      const path = pathFor(locale, id),
        tag = languages[locale].tag;
      assert(!paths.has(path), 'duplicate guide ' + path);
      paths.add(path);
      assert.deepEqual(mapped.get(origin + path), alternates, path);
      mapped.delete(origin + path);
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
      const tool = (locale === 'hi' || locale === 'te' ? '/' + locale : '') + '/tools/' + guides[id].tool;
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
  assert.equal(mapped.size, 0, 'unregistered language entries');
  for (const file of downloads) {
    const response = await worker.fetch(file, { redirect: 'manual' });
    assert.equal(response.status, 200, file);
    assert(!response.headers.get('content-type')?.startsWith('text/html'), file);
    assert((await response.arrayBuffer()).byteLength > 100, file);
  }
  for (const locale of registry.locales.filter((l) => l !== 'en')) {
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
