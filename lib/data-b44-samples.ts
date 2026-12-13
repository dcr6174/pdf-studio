const samples:Record<string,{name:string;text:string}>={"csv-weekly-availability-intersection": {"name": "rehearsal.csv", "text": "person,Mon,Tue,Wed,Thu,Fri,Sat,Sun\nAna,18:00-19:00;20:00-21:00,,18:00-19:30,,,,\nTeo,18:30-20:30,,18:45-20:00,,,,\n"}, "csv-grouped-pair-checklist": {"name": "stock-count.csv", "text": "depot,part\nEast,Kit\nEast,Kit\nEast,Tape\nWest,Kit\nWest,Glue\n"}, "json-reverse-lookup-audit": {"name": "cupboards.json", "text": "{\"cupboard-a\":\"North\",\"cupboard-b\":\"North\",\"cupboard-c\":\"South\"}\n"}};
export function dataB44Sample(slug:string){
 const s=samples[slug];if(!s)throw Error('No sample.');
 return [new File([s.text],s.name,{type:s.name.endsWith('.csv')?'text/csv':'application/json'})];
}
