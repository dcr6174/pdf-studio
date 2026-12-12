const samples:Record<string,{name:string;text:string}>={"csv-cross-list-interval-intersection": {"name": "rooms.csv", "text": "site,room,side,start,end\nEast,A,left,0,10\nEast,A,right,8,15\nEast,A,right,10,20\nEast,B,right,6,9\nEast,A,left,15,18\n"}, "csv-dependency-waves": {"name": "zine.csv", "text": "task,requires\nPrint,Edit\nPrint,Art\nPack,Print\nEdit,\nArt,\nLabels,\nPack,Labels\nPrint,Edit\n"}, "json-unsafe-integer-literal-audit": {"name": "ids.json", "text": "{\"rows\":[{\"id\":9007199254740991},{\"id\":9007199254740993},{\"id\":\"9007199254740993\"},{\"id\":-9007199254740992}],\"fraction\":9007199254740993.0}\n"}};
export function dataB43Sample(slug:string){
 const s=samples[slug];if(!s)throw Error('No sample.');
 return [new File([s.text],s.name,{type:s.name.endsWith('.csv')?'text/csv':'application/json'})];
}
