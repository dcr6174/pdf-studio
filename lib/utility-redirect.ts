import {utilityHref} from './utility-groups.ts';
import {exampleDestination} from './utility-examples.ts';

/** Explicit sitemap migration only. Fragments restore the task without creating
 * another crawlable URL. Canonicalize the deployment host in the same hop. */
export function utilityRedirect(request: Request): Response | undefined {
  if (request.method !== 'GET' && request.method !== 'HEAD') return;
  const url = new URL(request.url);
  if (!url.pathname.startsWith('/utilities/')) return;
  const path = url.pathname.replace(/\/+$/, '');
  const destination = path === '/utilities/pdf-inspector' ? '/tools/pdf-inspector' : exampleDestination(path) ?? utilityHref(path);
  if (destination === path) return;
  const [page, fragment] = destination.split('#');
  url.pathname = page;
  url.hash = fragment ?? '';
  if (['pdf-studio.in', 'www.pdf-studio.in'].includes(url.hostname) || url.hostname.endsWith('.workers.dev')) {
    url.protocol = 'https:';
    url.host = 'pdf-studio.in';
  }
  return Response.redirect(url.href, 301);
}
