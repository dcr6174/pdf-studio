import {utilityExamples} from '@/lib/utility-examples';
import {utilityWorkedGuides} from '@/lib/utility-worked-guides';
import {utilityOwner} from '@/lib/utility-groups';
import {UtilityExample} from './utility-example';

const byPath=new Map(utilityWorkedGuides.map(guide=>['guides/'+guide.slug,guide]));

export function UtilityExamples({page}:{page:string}){
  const paths=utilityExamples[page];
  if(!paths?.length)return null;
  return <section className="utility-examples">
    <h2>Worked examples</h2>
    {paths.map(path=>{
      const guide=byPath.get(path);
      if(!guide)throw Error('Missing worked example '+path);
      const mode=utilityOwner(guide.tool)?guide.tool:undefined;
      return <UtilityExample key={path} guide={guide} mode={mode}/>;
    })}
  </section>;
}
