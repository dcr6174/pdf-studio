import {classroomMeta,ClassroomPage} from '@/components/classroom-pages';
import {classroomSheets} from '@/lib/classroom-sheet-info';
import '../omr-sheet-maker/omr.css';
import '../arithmetic-worksheet-maker/sheets.css';
const tool=classroomSheets[0];
export const metadata=classroomMeta(tool);
export default function Page(){return <ClassroomPage tool={tool}/>;}
