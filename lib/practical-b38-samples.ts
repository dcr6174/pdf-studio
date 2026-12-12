import type {PracticalB38Slug} from './practical-b38.ts';
export type PrintForm={paper:string;fractions:string;pairs:string;seed:string;spacing:string;interval:string};
export const printDefaults:PrintForm={paper:'A4',fractions:'',pairs:'',seed:'42',spacing:'5',interval:'5'};
export const practicalB38Samples:Record<PracticalB38Slug,{name:string;values:Partial<PrintForm>}[]>={
 'fraction-strip-practice-sheet':[
  {name:'Equivalent parts sample',values:{fractions:'1/2\n2/4\n4/8'}},
  {name:'Whole and empty sample',values:{paper:'Letter',fractions:'0/6\n5/6\n6/6'}},
 ],
 'printable-paired-term-matching-worksheet':[
  {name:'Weather terms sample',values:{pairs:'Rain | Water drops\nWind | Moving air\nCloud | Floating droplets'}},
  {name:'Map terms sample',values:{paper:'Letter',pairs:'Compass | Shows directions\nScale | Compares distances\nLegend | Explains symbols\nGrid | Locates squares',seed:'17'}},
 ],
 'printable-coordinate-graph-paper':[
  {name:'Metric plot sample',values:{}},
  {name:'Large squares sample',values:{paper:'Letter',spacing:'10',interval:'2'}},
 ],
};
