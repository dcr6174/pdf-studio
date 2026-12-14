export const screenPanels = [
  {name:'Mid gray',color:'#808080'},
  {name:'Dark gray',color:'#202020'},
  {name:'White',color:'#ffffff'},
  {name:'Black',color:'#000000'},
  {name:'Red',color:'#ff0000'},
  {name:'Green',color:'#00ff00'},
  {name:'Blue',color:'#0000ff'},
] as const;

export const screenNoteLimit=2000;
export const screenPanelInterval=600;
export const screenObservationSample='Mid gray: left corner looks darker than the center.\nDark gray: the difference is harder to see.';

export function screenObservationReport(input:string){
  if(input.length>screenNoteLimit)throw Error('Use 2,000 characters or fewer.');
  const observation=input.replace(/\r\n?/g,'\n').trim();
  if(!observation)throw Error('Enter an observation before saving.');
  return 'Screen check observations\n\n'+observation+'\n\nManual notes only. No automatic pixel detection or diagnosis.\n';
}
