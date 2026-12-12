const samples={
  "csv-resource-coverage-gaps": [
    "stations.csv",
    "station,start,end\nNorth,0,20\nSouth,35,60\nNorth,15,30\nNorth,45,80\n"
  ],
  "csv-fill-numeric-gaps": [
    "sensor.csv",
    "minute,reading\n00,\n01,-1\n02,\n03,\n04,5\n05,\n"
  ],
  "json-field-value-frequencies": [
    "shipping.json",
    "[{\"status\":\"ready\"},{\"status\":null},{\"other\":22},{\"status\":\"ready\"},{\"status\":false},{\"status\":\"false\"}]\n"
  ]
} as const;
export const dataB40Sample=(slug:keyof typeof samples)=>{
 const [name,value]=samples[slug];
 return [new File([value],name,{type:name.endsWith('.json')?'application/json':'text/csv'})];
};
