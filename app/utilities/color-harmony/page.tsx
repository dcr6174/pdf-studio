import {ColorWorkshopPage} from '@/components/color-workshop-page';
import {colorWorkshopTools} from '@/lib/color-workshop-info';
import {pageMeta} from '@/lib/page-meta';
const tool=colorWorkshopTools[1];
export const metadata=pageMeta('/utilities/'+tool.slug,tool.title,tool.description);
export default function Page(){return <ColorWorkshopPage image={false}/>;}
