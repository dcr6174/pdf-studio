import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {ScientificCalculator} from '@/components/scientific-calculator';
import {scientificTool} from '@/lib/scientific-calculator';
import '@/components/everyday-tools.css';
export const metadata=pageMeta('/utilities/'+scientificTool.slug,scientificTool.title+' — free online','Scientific calculator with trigonometry, logarithms, powers, factorials, memory, history and graphing. Runs locally, no sign-up.');
export default function ScientificPage(){return <SiteFrame><main className="everyday-page"><ScientificCalculator/><section className="sci-page" style={{marginTop:24}}><div className="sci-panel"><h2>How to use the scientific calculator</h2><p>Type an expression or use the keypad. For trigonometry, choose DEG for degrees or RAD for radians. Select equals to save a result to session history, or use Graph to explore a function of x.</p><p>Try sin(30) in DEG mode, sqrt(144), ncr(10,3), or 2^3^2. Use parentheses to make the order of operations explicit. A percent is division by 100, so 200*15% returns 30.</p><p>Calculations use real-valued double-precision arithmetic, displayed to 12 significant digits. Complex-valued expressions, symbolic algebra and exact rational arithmetic are not supported. Graphs are sampled numerical illustrations.</p></div></section></main></SiteFrame>;}
