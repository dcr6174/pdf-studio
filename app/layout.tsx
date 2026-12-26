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
import {ReloadNotice} from '@/components/reload-notice';
import {StartupReady} from '@/components/startup-ready';
import {ServiceWorkerRegister} from '@/components/sw-register';
import {SiteAd} from '@/components/site-ad';
import {AnalyticsTags} from '@/components/analytics-tags';
import {ResponsiveViewport} from '@/components/responsive-viewport';
import {VisualViewportSync} from '@/components/visual-viewport-sync';
import type { Metadata, Viewport } from "next";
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script id="studio-install" dangerouslySetInnerHTML={{__html:installBootstrap}}/><meta name="pdf-studio-release" content="audit-revamp-20261007"/><script dangerouslySetInnerHTML={{__html:themeBootstrapScript}}/><script dangerouslySetInnerHTML={{__html:fileViewBootstrapScript}}/><script dangerouslySetInnerHTML={{__html:deskLayoutScript}}/><script dangerouslySetInnerHTML={{__html:startupGuardScript}}/><link rel="preload" href="/fonts/Outfit-Bold-subset.woff" as="font" type="font/woff" crossOrigin="anonymous"/></head>
      <body className="antialiased"><noscript><p style={{margin:0,padding:"12px 16px",background:"#17142E",color:"#fff",font:"15px/1.5 system-ui,sans-serif"}}>PDF Studio needs JavaScript to open and edit files. Please turn it on for this site.</p></noscript><StartupReady/><ServiceWorkerRegister/><ButtonFeedback/><ResponsiveViewport/><VisualViewportSync/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({"@context":"https://schema.org","@graph":[{"@type":"WebSite","@id":"https://pdf-studio.in/#website",name:"PDF Studio",url:"https://pdf-studio.in/",description:homeMetadata.description,inLanguage:"en",publisher:{"@id":"https://pdf-studio.in/#organization"}},{"@type":"Organization","@id":"https://pdf-studio.in/#organization",name:"PDF Studio",url:"https://pdf-studio.in/",logo:"https://pdf-studio.in/brand/app-512-v10.png",email:CONTACT_EMAIL,contactPoint:{"@type":"ContactPoint",contactType:"customer support",email:CONTACT_EMAIL}}]})}}/><ReloadNotice/>{children}<HandoffInjector/><SiteAd/><SiteCoffeeNudge/><AnalyticsTags/></body>
    </html>
  );
}

