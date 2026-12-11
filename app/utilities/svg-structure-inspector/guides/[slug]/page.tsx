import {LocalDesignGuide,localDesignGuideMeta,localDesignParams} from '@/components/local-design-pages';
import {localDesignTools} from '@/lib/local-design-info';
import '../../../omr-sheet-maker/omr.css';
const tool=localDesignTools[2];
type Props={params:Promise<{slug:string}>};
export function generateStaticParams(){return localDesignParams(tool);}
export function generateMetadata(props:Props){return localDesignGuideMeta(tool,props);}
export default function Page(props:Props){return <LocalDesignGuide tool={tool} {...props}/>;}
