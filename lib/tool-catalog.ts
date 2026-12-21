/** The homepage's tool catalogue: titles, descriptions and the text its search
 * reads, generated from the two registries by scripts/generate-tool-catalog.mjs.
 * Running a tool still goes through lib/everyday-tools.ts and lib/file-tools.ts;
 * this module exists so a first visit does not download every runner with the
 * list that shows their names. */
import {isRetiredToolPath} from './retired-tool-paths.ts';
import {everydayToolCatalog,fileToolCatalog,type CatalogTool} from './generated/tool-catalog';

export type {CatalogTool};
export const everydayTools:CatalogTool[]=everydayToolCatalog;
export const fileTools:CatalogTool[]=fileToolCatalog;

/** Same folding the registries use, so the same query finds the same tools. */
function searchText(value:string){
 return value.toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'').replace(/([a-z])met(er|re)(s?)(?=\b)/g,'$1metre$3').replace(/\bmet(er|re)(s?)\b/g,'metre$2').replace(/\blit(er|re)(s?)\b/g,'litre$2').replace(/[-–→]+/g,' ');
}
const everydaySearchIndex=everydayToolCatalog.map(tool=>({tool,haystack:searchText([tool.title,tool.description,tool.slug,tool.category,tool.label??''].join(' '))}));

export function searchEverydayTools(query:string,category='All'){
 const terms=searchText(query).trim().split(/\s+/).filter(Boolean);
 return everydaySearchIndex.filter(({tool,haystack})=>(category==='All'||tool.category===category)&&terms.every(term=>haystack.includes(term))&&!isRetiredToolPath('/utilities/'+tool.slug)).map(({tool})=>tool);
}

export function searchFileTools(query:string){
 const terms=query.toLowerCase().replace(/-/g,' ').trim().split(/\s+/).filter(Boolean);
 return fileToolCatalog.filter(t=>terms.every(term=>(t.title+' '+t.slug.replace(/-/g,' ')+' '+t.description+' '+t.category).toLowerCase().replace(/-/g,' ').includes(term))&&!isRetiredToolPath('/utilities/'+t.slug));
}
