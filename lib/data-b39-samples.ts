const samples={
  "csv-flatten-multirow-header": [
    "water-meter.csv",
    "Station,January,January,February\n,Cold,Warm,Cold\n001,8,12,9\n002,7,11,8\n"
  ],
  "csv-append-composite-key": [
    "supplier-parts.csv",
    "vendor,part,description\nA-B,C,Pin\nA,B-C,Clamp\nA-B,C,Second delivery\n"
  ],
  "json-index-records-by-id": [
    "device-catalog.json",
    "[{\"id\":\"017\",\"label\":\"Meter\",\"setting\":9007199254740993},{\"id\":\"17\",\"label\":\"Thermometer\",\"setting\":0}]\n"
  ]
} as const;
export const dataB39Sample=(slug:keyof typeof samples)=>{
 const [name,value]=samples[slug];
 return [new File([value],name,{type:name.endsWith(".json")?"application/json":"text/csv"})];
};
