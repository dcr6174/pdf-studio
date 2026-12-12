import type {PracticalB39Slug} from './practical-b39.ts';
export const practicalB39Samples:Record<PracticalB39Slug,readonly {name:string,source:string,stock?:string,cut?:string}[]>={
 'round-robin-round-planner':[
  {name:'Four clubs',source:'Aster\nBirch\nCedar\nDahlia'},
  {name:'Five teams',source:'Coral\nJade\nOnyx\nPearl\nRuby'},
 ],
 'linear-stock-cut-planner':[
  {name:'Cabinet strips',source:'600 x 2\n395 x 2',stock:'1000',cut:'2'},
  {name:'Narrow dowels',source:'249.5 x 4',stock:'500',cut:'0.5'},
 ],
 'two-rater-agreement-report':[
  {name:'Three archive labels',source:'A | A\nA | B\nB | B\nB | C\nC | C\nC | A'},
  {name:'One label everywhere',source:'Ready | Ready\nReady | Ready\nReady | Ready'},
 ],
};
