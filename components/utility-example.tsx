import './utility-example.css';

// The existing collections use different field names for their examples.
// Keep their samples and checks beside the task that readers can run.
type Example={
  slug:string;title:string;intro?:string;task?:string;input?:string;input2?:string;
  steps?:string|readonly string[];expected?:string;interpretation?:string;check?:string;
  source?:string;expect?:string;advice?:string;next?:string;note?:string;sample?:string;
  sampleAsset?:string;sampleAsset2?:string;sampleAsset3?:string;secondSampleAsset?:string;
  sampleLabel?:string;sampleLabel2?:string;sampleLabel3?:string;secondSampleLabel?:string;
  file?:string;before?:string;after?:string;sizes?:string;changes?:string;result?:string;
  reference?:string;referenceKey?:string;observed?:string;observedKey?:string;
  entries?:readonly {webkitRelativePath:string;size:number}[];
  glyph?:string;back?:string;ink?:string;shape?:string;paper?:string;
  minimum?:string;offset?:string;setupTitle?:string;
};
export function UtilityExample({guide:g,mode}:{guide:Example;mode?:string}){
  const assets=[
    [g.sampleAsset,g.sampleLabel],[g.sampleAsset2,g.sampleLabel2],[g.sampleAsset3,g.sampleLabel3],
    [g.secondSampleAsset,g.secondSampleLabel],[g.file&&'/samples/'+g.file,'Example workbook'],
    [g.before&&'/samples/image-compare/'+g.before,'Before PNG'],[g.after&&'/samples/image-compare/'+g.after,'After PNG'],
  ];
  return <details className="utility-lesson">
    <summary>{g.title}</summary>
    <div id={'example-'+g.slug} data-mode={mode}>
      {mode&&<a href={'#mode-'+mode}>Open {mode.replaceAll('-',' ')}</a>}
      {(g.intro||g.task)&&<p>{g.intro??g.task}</p>}
      {g.glyph&&<p>Enter {g.glyph} with a {g.back} background, {g.ink} lettering and {g.shape} corners.</p>}
      {g.paper&&<p>Use {g.paper} paper.</p>}
      {g.setupTitle&&<strong>{g.setupTitle}</strong>}
      {(g.input||g.source||g.sample)&&<pre>{g.input??g.source??g.sample}</pre>}
      {g.input2&&<pre>{g.input2}</pre>}
      {g.reference&&<><p>Expected CSV keyed on {g.referenceKey}</p><pre>{g.reference}</pre></>}
      {g.observed&&<><p>Observed CSV keyed on {g.observedKey}</p><pre>{g.observed}</pre></>}
      {assets.map(([href,label],i)=>href&&<p key={i}><a href={href} download>{label||'Download sample'}</a></p>)}
      {g.minimum&&<p>Minimum duration {g.minimum} ms</p>}
      {g.offset&&<p>Offset {g.offset} ms</p>}
      {g.steps&&(typeof g.steps==='string'?<p>{g.steps}</p>:<ol>{g.steps.map((step,i)=><li key={i}>{step}</li>)}</ol>)}
      {g.entries&&<ul>{g.entries.map(file=><li key={file.webkitRelativePath}>{file.webkitRelativePath} · {file.size} bytes</li>)}</ul>}
      {g.sizes&&<p>{g.sizes} px · {g.changes} changed</p>}
      <strong>Check the result</strong>
      <pre>{g.expected??g.check??g.expect??g.result}</pre>
      <p>{g.interpretation??g.advice??g.note??g.next}</p>
    </div>
  </details>;
}
