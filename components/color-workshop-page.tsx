import {UtilityExample} from '@/components/utility-example';
import {UtilityMark} from '@/components/utility-mark';
import Link from '@/components/browser-link';
import {SiteFrame} from '@/components/site-frame';
import {colorWorkshopTools,colorWorkshopGuides} from '@/lib/color-workshop-info';
import {ColorHarmonyWorkspace,ImagePaletteWorkspace} from './color-workshop';
import './color-workshop.css';

export function ColorWorkshopPage({image}:{image:boolean}){
 const tool=colorWorkshopTools[image?0:1];
 return <SiteFrame><main className="cw-page">
  <header><Link href="/utilities">All utilities</Link><UtilityMark slug={tool.slug}/><h1>{tool.title}</h1><p>{tool.description}</p></header>
  {image?<ImagePaletteWorkspace/>:<ColorHarmonyWorkspace/>}
  <aside className="cw-card"><h2>What the result means</h2>
   {image?<p>We sample at most 256 pixels along the longest edge and group nearby browser-rendered RGB colors. Pixels below 50% opacity do not count. Large images may lose small details. Use still JPG or PNG up to 8 MiB, 4,096 pixels per side and 4 million pixels. This is not a print color measurement.</p>:
    <p>Each harmony rotates the base hue while keeping its HSL saturation and lightness. Gray has no hue. These suggestions do not guarantee readable text contrast; check the final foreground and background together.</p>}
  </aside>
  <nav className="cw-card" aria-labelledby="cw-guides"><h2 id="cw-guides">Worked examples</h2><ul>
   {colorWorkshopGuides.filter(g=>g.tool===tool.slug).map(g=><li key={g.slug}><UtilityExample guide={g}/></li>)}
  </ul><Link href={image?'/utilities/color-harmony':'/utilities/image-palette'}>{image?'Build colors from a HEX hue':'Find colors in a photo instead'}</Link></nav>
 </main></SiteFrame>;
}
