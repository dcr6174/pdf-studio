import { SiteHeader, SiteFooter } from "@/components/site-header";

import { LabHome } from "@/components/lab-home";
import { pageMeta } from "@/lib/page-meta";
import { imageTools } from "@/lib/image-tools";
import { creativeTools } from "@/lib/lab-studios";
import { isRetiredToolPath } from "@/lib/retired-tool-paths";
import "../creative/creative.css";
import "./lab.css";
export const metadata = pageMeta(
  "/lab",
  "Lab — Image Studio and Creative Studio",
  "Choose Image Studio for photo tools, or Creative Studio for printables and drawing. Search every Lab tool in one place.",
);
export default function Lab() {
  const tools = [...imageTools, ...creativeTools]
    .filter((t) => !isRetiredToolPath('/lab/' + t.slug))
    .map((t) => ({
      slug: t.slug,
      title: t.title,
      description: t.description,
    }));
  return (
    <div className="creative-shell lab-home">
      <SiteHeader />

      <LabHome tools={tools} />
      <SiteFooter />
    </div>
  );
}
