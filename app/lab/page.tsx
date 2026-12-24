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
  const card = (t: { slug: string; title: string; description: string }) => ({
    slug: t.slug,
    title: t.title,
    description: t.description,
  });
  const groups = [
    {
      id: 'image',
      title: 'Image Studio',
      tools: imageTools.filter((t) => !isRetiredToolPath('/lab/' + t.slug)).map(card),
    },
    {
      id: 'creative',
      title: 'Creative Studio',
      tools: creativeTools.filter((t) => !isRetiredToolPath('/lab/' + t.slug)).map(card),
    },
  ];
  return (
    <div className="creative-shell lab-home">
      <SiteHeader />

      <LabHome groups={groups} />
      <SiteFooter />
    </div>
  );
}
