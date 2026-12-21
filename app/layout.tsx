import {socialCard} from '@/lib/social-card';
import {installBootstrap} from '@/lib/install-bootstrap';
import {SiteCoffeeNudge} from '@/components/site-coffee-nudge';
import {homeMetadata} from '@/lib/navigation-metadata';
import {ButtonFeedback} from '@/components/button-feedback';
import {HandoffInjector} from '@/components/handoff-injector';
import {CONTACT_EMAIL} from '@/lib/contact';
import {themeBootstrapScript} from '@/lib/theme-policy';
import {fileViewBootstrapScript} from '@/lib/file-view-policy';
import {startupGuardScript} from '@/lib/startup-guard';
import {deskLayoutScript} from '@/lib/desk-layout';
import {StartupReady} from '@/components/startup-ready';
import {ServiceWorkerRegister} from '@/components/sw-register';
import {SiteAd} from '@/components/site-ad';
import {ResponsiveViewport} from '@/components/responsive-viewport';
import {VisualViewportSync} from '@/components/visual-viewport-sync';
import type { Metadata, Viewport } from "next";
import Script from 'next/script';
import "./globals.css";
import "./studio-brand.css";
import "./studio-refresh.css";
import "./studio-buddy.css";
import "./audit-workspace.css";
import "./working-screen.css";
import "./audit-list-one.css";
import "./revamp.css";
import "./responsive-layout.css";
import "./premium-interactions.css";
import "./device-layout.css";
import "./studio-tokens.css";
import "./content-pages.css";
import "./tools-directory.css";
import "./future.css";
import "./material-buttons.css";
import "./file-buttons.css";
import "./studio-system.css";
import "./studio-surfaces.css";
import "./studio-interactions.css";

export const viewport: Viewport = {width:"device-width",initialScale:1,viewportFit:"cover",interactiveWidget:"resizes-content"};

export const metadata: Metadata = {
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "PDF Studio", statusBarStyle: "default" },
  metadataBase: new URL("https://pdf-studio.in"),
  title: { default: homeMetadata.title, template: "%s | PDF Studio" },
  description: homeMetadata.description,
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "PDF Studio", locale: "en_IN", url: "https://pdf-studio.in", title: homeMetadata.title, description: homeMetadata.description, images: [{ url: socialCard(), width:1200, height:630, alt: "PDF Studio — Free PDF, image and everyday tools" }] },
  twitter: { card: "summary_large_image", title: homeMetadata.title, description: homeMetadata.description, images: [socialCard()] },
  icons: { apple: "/brand/apple-touch-v10.png", icon: [{ url: "/brand/pdf-studio-favicon-v10.svg", type: "image/svg+xml" }, { url: "/brand/favicon-v11.ico", sizes: "48x48" }], shortcut: "/brand/app-192-v10.png" },
};

// These two local workspaces already forbid third-party scripts in their CSP.
// Avoid even scheduling the blocked request when opening local files.
const tagManagerLoader = `(function () {
  var path = location.pathname.replace(/[/]+$/, '');
  if (path === '/read' || path === '/convert') return;
  function start() {
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-MF7Z82MD';
    document.head.appendChild(script);
  }
  function schedule() {
    if (window.requestIdleCallback) window.requestIdleCallback(start, {timeout: 1500});
    else setTimeout(start, 800);
  }
  // The container is about 190 KB of third-party script. Nothing it records is
  // lost by waiting: window.dataLayer exists from the bootstrap above, so events
  // fired before it loads are queued. Loading it after the page has painted keeps
  // it off the critical path and out of the first input's way.
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, {once: true});
})();`;

// Microsoft Clarity. Loaded after the page is interactive so it never competes
// with the hero or the first paint, and skipped in the two local workspaces whose
// CSP forbids third-party scripts (same reason as the tag manager loader above).
const clarityLoader = `(function () {
  var path = location.pathname.replace(/[/]+$/, '');
  if (path === '/read' || path === '/convert') return;
  (function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window, document, "clarity", "script", "ztbzah1zqj");
})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script id="studio-install" dangerouslySetInnerHTML={{__html:installBootstrap}}/><Script id="gtm-datalayer" strategy="beforeInteractive">{`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date());`}</Script><Script id="gtm-loader" strategy="beforeInteractive">{tagManagerLoader}</Script><meta name="pdf-studio-release" content="audit-revamp-20261007"/><script dangerouslySetInnerHTML={{__html:themeBootstrapScript}}/><script dangerouslySetInnerHTML={{__html:fileViewBootstrapScript}}/><script dangerouslySetInnerHTML={{__html:deskLayoutScript}}/><script dangerouslySetInnerHTML={{__html:startupGuardScript}}/><link rel="preload" href="/fonts/Outfit-Bold-subset.woff" as="font" type="font/woff" crossOrigin="anonymous"/></head>
      <body className="antialiased"><noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-MF7Z82MD" height="0" width="0" style={{display:"none",visibility:"hidden"}} title="Google Tag Manager"/></noscript><noscript><p style={{margin:0,padding:"12px 16px",background:"#17142E",color:"#fff",font:"15px/1.5 system-ui,sans-serif"}}>PDF Studio needs JavaScript to open and edit files. Please turn it on for this site.</p></noscript><StartupReady/><ServiceWorkerRegister/><ButtonFeedback/><ResponsiveViewport/><VisualViewportSync/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({"@context":"https://schema.org","@graph":[{"@type":"WebSite","@id":"https://pdf-studio.in/#website",name:"PDF Studio",url:"https://pdf-studio.in/",description:homeMetadata.description,inLanguage:"en",publisher:{"@id":"https://pdf-studio.in/#organization"}},{"@type":"Organization","@id":"https://pdf-studio.in/#organization",name:"PDF Studio",url:"https://pdf-studio.in/",logo:"https://pdf-studio.in/brand/app-512-v10.png",email:CONTACT_EMAIL,contactPoint:{"@type":"ContactPoint",contactType:"customer support",email:CONTACT_EMAIL}}]})}}/>{children}<HandoffInjector/><SiteAd/><SiteCoffeeNudge/><Script id="clarity-loader" strategy="afterInteractive">{clarityLoader}</Script></body>
    </html>
  );
}

