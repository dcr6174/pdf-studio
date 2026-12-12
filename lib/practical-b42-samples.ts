import type {PracticalB42Slug} from './practical-b42';
export const practicalB42Samples:Record<PracticalB42Slug,{name:string;source?:string;paper?:string;span?:string;tile?:string;joint?:string;rows?:string;pattern?:string;desks?:string}[]>={
 'printable-knockout-bracket':[
  {name:'Four school clubs',source:'Owls\nRobins\nOtters\nFoxes',paper:'A4'},
  {name:'Eight board-game players',source:'Ana\nRené\nOmar\nChloe\nKenji\nNora\nLuca\nMina',paper:'Letter'},
 ],
 'staggered-tile-dry-layout':[
  {name:'Two half-offset rows',span:'650',tile:'300',joint:'10',rows:'2',pattern:'Half module'},
  {name:'Three shelf-liner rows',span:'415',tile:'120',joint:'3',rows:'3',pattern:'Third module'},
 ],
 'fifo-service-desk-timeline':[
  {name:'Single library desk',source:'Returns | 0 | 5\nBorrower | 2 | 4\nNew cards | 5 | 2',desks:'1'},
  {name:'Two workshop stations',source:'అను | 0 | 6\nNora | 0 | 4\nIra | 1 | 2\nMei | 7 | 1',desks:'2'},
 ],
};
