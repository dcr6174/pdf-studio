import {accepted,tools} from './tools';

/** Standard questions appended to Studio tool pages so structured data matches the visible list. */
export function studioGenericFaq(id:string):[string,string][]{
 const tool=tools.find(x=>x.id===id);
 const formats=accepted(id).replaceAll('.','').toUpperCase();
 return [
  ['Which files can I use?',`Supported inputs: ${formats}. ${tool?.note??tool?.description??''}`],
  ['Is this free?','Core tools require no account or subscription and add no watermark.'],
  ['Do my documents leave my device?','Document processing runs in your browser. PDF Studio does not upload document files. Explicitly saved drafts and My files remain in this browser until deleted. Read aloud may use network-backed browser voices.']
 ];
}

/** The two standard questions the standalone tool page shows after its own list. */
export const newToolGenericFaq:[string,string][]=[
 ['Is this free?','Yes. It needs no account and adds no watermark.'],
 ['Do my documents leave my device?','No. The file is processed in your browser and is not uploaded. Closing the tab clears it.'],
];
