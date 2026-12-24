'use client';
import {BookOpen, Building2, Heart, LayoutGrid, LifeBuoy, Network, ShieldCheck} from 'lucide-react';
import {WorkspaceActions} from './workspace-actions';
import {StudioHeader} from '@/components/studio-header';
import Link from '@/components/browser-link';
import Image from '@/components/browser-image';
import {FooterActions, FooterGroup} from '@/components/footer-actions';
import {COFFEE_URL} from '@/lib/coffee-nudge';
import {CONTACT_EMAIL} from '@/lib/contact';
import './site-footer.css';
import {usePathname} from 'next/navigation';
import {isActionRoute} from '@/lib/action-routes';

export function SiteHeader(){return <><StudioHeader/><WorkspaceActions/></>;}

function SiteFooterFull({tool='PDF Studio'}:{tool?:string}) {
  return <footer className="site-footer pdf-site-footer">
    <div className="footer-inner">
      <div className="footer-intro">
        <Link href="/" className="footer-brand">
          <Image src="/brand/pdf-studio-mark-v11.svg" alt="" aria-hidden="true" width={30} height={30} loading="lazy"/>
          PDF Studio
        </Link>
        <span className="footer-privacy"><ShieldCheck size={17} aria-hidden="true"/>Files stay on your device</span>
        <Link className="footer-map" href="/sitemap"><Network size={16} aria-hidden="true"/>Site map</Link>
      </div>
      <nav className="footer-columns" aria-label="Footer navigation">
        <FooterGroup title="Tools" icon={<LayoutGrid/>}>
          <Link href="/tools">All tools</Link>
          <Link href="/#shelf">My files</Link>
          <Link href="/utilities">Utilities</Link>
          <Link href="/lab">Lab</Link>
        </FooterGroup>
        <FooterGroup title="Explore" icon={<BookOpen/>}>
          <Link href="/lab/image-studio">Image tools</Link>
          <Link href="/media">Media Studio</Link>
          <Link href="/planning">Planning Studio</Link>
          <Link href="/guides">Guides</Link>
        </FooterGroup>
        <FooterGroup title="Support" icon={<LifeBuoy/>}>
          <Link href="/start-here">Start here</Link>
          <Link href="/help">Help centre</Link>
          <Link href="/faq">FAQ</Link>
          <Link href="/check-it-yourself">Privacy check</Link>
          <FooterActions tool={tool} compact action="report"/>
        </FooterGroup>
        <FooterGroup title="Company" icon={<Building2/>}>
          <Link href="/about">About</Link>
          <Link href="/blog">Blog</Link>
          <Link href="/contact">Contact</Link>
          <a href="/contact#sponsorship">Sponsorship</a>
        </FooterGroup>
      </nav>
      <div className="footer-bottom">
        <span>© {Math.max(2027, new Date().getFullYear())} PDF Studio</span>
        <div className="footer-legal">
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <a href={'mailto:'+CONTACT_EMAIL}>{CONTACT_EMAIL}</a>
          <FooterActions tool={tool} compact action="preferences"/>
        </div>
        <a className="footer-donate" href={COFFEE_URL} target="_blank" rel="noopener noreferrer">
          <Heart size={16} aria-hidden="true"/>Donate
        </a>
      </div>
      <section className="footer-featured" aria-labelledby="footer-featured-heading">
        <h2 id="footer-featured-heading">Featured on</h2>
        <div className="footer-directory-badges">
          <a className="footer-launch-badge" href="https://whatisnew.today/p/pdf-studio" target="_blank" rel="noopener noreferrer">
            <Image src="/badges/whats-new-today-pdf-studio.svg" alt="PDF Studio on What’s New Today" width={172} height={40} loading="lazy"/>
          </a>
          <a className="footer-directory-badge" href="https://macapp.directory/apps/pdf-studio" target="_blank" rel="noopener noreferrer">
            <Image src="/badges/macapp-directory-listed.svg" alt="Listed on macapp.directory" width={208} height={54} loading="lazy"/>
          </a>
          <a className="footer-directory-badge" href="https://builtbyindies.com/products/pdf-studio?utm_source=badge&utm_medium=embed&utm_campaign=live" target="_blank" rel="noopener noreferrer">
            <Image src="/badges/built-by-indies.svg" alt="BuiltByIndies" width={200} height={60} loading="lazy"/>
          </a>
        </div>
      </section>
    </div>
  </footer>;
}


/** The full footer is for content pages; action pages get one thin row. */
export function SiteFooter({tool='PDF Studio'}:{tool?:string}){
  const pathname=usePathname()||'/';
  return isActionRoute(pathname)?<SiteFooterThin/>:<SiteFooterFull tool={tool}/>;
}

export function SiteFooterThin(){
  return <footer className="site-footer site-footer-thin">
    <div className="footer-thin-inner">
      <Link href="/" className="footer-brand" aria-label="PDF Studio home">
        <Image src="/brand/pdf-studio-mark-v11.svg" alt="" aria-hidden="true" width={24} height={24} loading="lazy"/>
        <span>PDF Studio</span>
      </Link>
      <nav className="footer-thin-links" aria-label="Footer">
        <Link href="/tools">All tools</Link>
        <Link href="/guides">Guides</Link>
        <Link href="/help">Help</Link>
        <Link href="/test-files">Test files</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
        <Link href="/contact">Contact</Link>
      </nav>
    </div>
  </footer>;
}
