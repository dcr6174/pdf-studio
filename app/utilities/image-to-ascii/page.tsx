import {ImageProofPage} from '@/components/image-proof-page';
import {imageProofTools} from '@/lib/image-proof-info';
import {pageMeta} from '@/lib/page-meta';
const tool=imageProofTools[1];
export const metadata=pageMeta('/utilities/'+tool.slug,tool.title,tool.description);
export default function Page(){return <ImageProofPage vision={false}/>;}
