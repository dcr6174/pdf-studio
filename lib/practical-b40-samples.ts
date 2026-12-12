import type {PracticalB40Slug} from './practical-b40.ts';
type Sample={name:string;paper?:string;orientation?:string;distance?:string;interval?:string;duration?:string;unit?:string;source?:string;mass?:string};
export const practicalB40Samples:Record<PracticalB40Slug,Sample[]>={
 'printer-scale-margin-check-sheet':[{name:'A4 sewing pattern',paper:'A4',orientation:'Portrait'},{name:'Landscape Letter labels',paper:'Letter',orientation:'Landscape'}],
 'race-pace-checkpoint-planner':[{name:'Five kilometre run',distance:'5',interval:'1',duration:'0:27:30',unit:'km'},{name:'Uneven trail finish',distance:'7.3',interval:'2',duration:'1:10:00',unit:'mi'}],
 'bakers-formula-scaler':[{name:'Lean bread dough',source:'Flour | 100\nWater | 70\nSalt | 2\nYeast | 1',mass:'865'},{name:'Two small pizza bases',source:'Flour | 100\nWater | 62.5\nSalt | 2.3\nOil | 2',mass:'487.1'}],
};
