import type {PurchaseDeadline} from './return-warranty-core.ts';
export const returnWarrantyExampleDate='2028-02-29';
export const returnWarrantyExamples={
 'two-deadlines': {
  label:'Try return and warranty dates',
  records:[
   {id:'sample-hub',product:'USB hub',retailer:'Example electronics shop',returnBy:'2028-02-29',warrantyBy:'2029-02-28',disposition:'open',note:''},
   {id:'sample-headphones',product:'Headphones',retailer:'Example audio shop',returnBy:'2028-03-02',warrantyBy:'2028-07-01',disposition:'open',note:''},
  ],
 },
 'private-calendar': {
  label:'Try a private calendar export',
  records:[
   {id:'sample-keyboard',product:'Compact keyboard',retailer:'Example computer shop',returnBy:'2028-02-25',warrantyBy:'2028-03-05',disposition:'keeping',note:'Order note: leave at reception'},
   {id:'sample-chair',product:'Desk chair',retailer:'Example furniture shop',returnBy:'2028-02-17',warrantyBy:'2028-05-20',disposition:'returned',note:''},
  ],
 },
} satisfies Record<string,{label:string;records:PurchaseDeadline[]}>;
