import {SiteHeader,SiteFooter} from '@/components/site-header';
import {TestFileLibrary} from '@/components/test-file-library';

export const metadata={title:'PDF Studio test files',description:'Choose sample files for PDF Studio tools. Download examples and try a workflow before opening your own documents.',robots:{index:false,follow:false}};
export default function TestFiles(){return <><SiteHeader/><TestFileLibrary/><SiteFooter/></>;}
