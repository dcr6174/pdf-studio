import {ClassroomGuide,classroomGuideMeta,classroomParams} from '@/components/classroom-pages';
import {classroomSheets} from '@/lib/classroom-sheet-info';
import '../../../omr-sheet-maker/omr.css';
const tool=classroomSheets[1];
type Props={params:Promise<{slug:string}>};
export function generateStaticParams(){return classroomParams(tool);}
export function generateMetadata(props:Props){return classroomGuideMeta(tool,props);}
export default function Page(props:Props){return <ClassroomGuide tool={tool} {...props}/>;}
