export const folderInspector={slug:'folder-inspector',title:'Folder Inspector',category:'Files',description:'See which subfolders and file types take up the most space. Only names and sizes are inspected on your device.'} as const;
export const MAX_FOLDER_FILES=10000;
export type FolderMetadata=Pick<File,'webkitRelativePath'|'size'>;
type Group={name:string;files:number;bytes:number};
const order=(a:string,b:string)=>a<b?-1:a>b?1:0;
function add(map:Map<string,Group>,name:string,size:number){
 const group=map.get(name);
 if(group){group.files++;group.bytes+=size;}
 else map.set(name,{name,files:1,bytes:size});
}
export function inspectFolder(files:ArrayLike<FolderMetadata>){
 if(!files.length)throw Error('No files were provided. Empty folders are not included by the picker.');
 if(files.length>MAX_FOLDER_FILES)throw Error('Choose a folder with up to 10,000 files.');
 let root='',totalBytes=0,pathChars=0;
 const folders=new Map<string,Group>(),extensions=new Map<string,Group>(),seen=new Set<string>();
 const largest:{path:string;bytes:number}[]=[];
 for(let i=0;i<files.length;i++){
  const {webkitRelativePath:path,size}=files[i];
  if(!path||path.length>4096||(pathChars+=path.length)>2_000_000)throw Error('No folder paths were provided, or they exceed the reporting limit. Choose a smaller folder in a supported browser.');
  const parts=path.split('/');
  if(parts.length<2||parts.length>65||parts.some(segment=>!segment||segment==='.'||segment==='..'||segment.includes('\0')))throw Error('Choose a folder with valid relative paths no more than 64 levels deep.');
  if(!root)root=parts[0];
  if(parts[0]!==root||seen.has(path))throw Error('Choose one folder without duplicate paths.');
  seen.add(path);
  if(!Number.isSafeInteger(size)||size<0||!Number.isSafeInteger(totalBytes+size))throw Error('A file size or the overall total is outside the supported range.');
  totalBytes+=size;
  const filename=parts.at(-1)!;
  const dot=filename.lastIndexOf('.');
  const extension=dot>0&&dot<filename.length-1?filename.slice(dot).toLowerCase():'';
  // The leading slash denotes files directly under the chosen folder; it is not a disk path.
  add(folders,parts.length===2?'/':parts[1],size);
  add(extensions,extension,size);
  largest.push({path:parts.slice(1).join('/'),bytes:size});
 }
 const ranked=(map:Map<string,Group>)=>[...map.values()].sort((a,b)=>b.bytes-a.bytes||b.files-a.files||order(a.name,b.name));
 return {root,files:files.length,totalBytes,folders:ranked(folders),extensions:ranked(extensions),largest:largest.sort((a,b)=>b.bytes-a.bytes||order(a.path,b.path)).slice(0,10)};
}
export const folderExamples=[
 {slug:'compare-project-subfolders',title:'Find the biggest subfolder before archiving a project',steps:'Choose the project folder. Read Top-level folders first, then look at Largest files to identify individual candidates for review. The exports size includes its nested drafts. Directly inside is the sum of files that are not inside a subfolder.',entries:[{webkitRelativePath:'Project/exports/new.pdf',size:1500},{webkitRelativePath:'Project/exports/drafts/old.pdf',size:500},{webkitRelativePath:'Project/assets/logo.png',size:250},{webkitRelativePath:'Project/readme.txt',size:100}],expected:'4 files, 2,350 bytes. exports: 2 files and 2,000 bytes. Largest file: exports/new.pdf (1,500 bytes).'},
 {slug:'compare-scanned-file-types',title:'Count image and PDF formats in a batch of scans',steps:'Choose the folder and inspect File extensions. Extensions are counted case-insensitively, so PDF and pdf share one group. Files without an extension appear as No extension. An extension is a naming hint, not a check of file contents.',entries:[{webkitRelativePath:'Scans/2025/a.PDF',size:600},{webkitRelativePath:'Scans/2026/b.pdf',size:300},{webkitRelativePath:'Scans/preview.JPG',size:200},{webkitRelativePath:'Scans/notes',size:25}],expected:'4 files, 1,125 bytes. .pdf: 2 files and 900 bytes; .jpg: 1 file and 200 bytes; No extension: 1 file and 25 bytes.'},
];
