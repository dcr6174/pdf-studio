import {LocalDesignPage,localDesignMeta} from '@/components/local-design-pages';
import {localDesignTools} from '@/lib/local-design-info';
import '../omr-sheet-maker/omr.css';
import '../font-pairing-playground/design.css';
const tool=localDesignTools[0];
export const metadata=localDesignMeta(tool);
export default function Page(){return <LocalDesignPage tool={tool}/>;}
