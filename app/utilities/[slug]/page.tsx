import {PracticalB44Workspace} from '@/components/practical-b44-workspace';
import {isPracticalB44} from '@/lib/practical-b44';
import {PracticalB43Workspace} from '@/components/practical-b43-workspace';
import {isPracticalB43} from '@/lib/practical-b43';
import {PracticalB42Workspace} from '@/components/practical-b42-workspace';
import {isPracticalB42} from '@/lib/practical-b42';
import {PracticalB41Workspace} from '@/components/practical-b41-workspace';
import {isPracticalB41} from '@/lib/practical-b41';
import {PracticalB40Workspace} from '@/components/practical-b40-workspace';
import {isPracticalB40} from '@/lib/practical-b40';
import {PracticalB39Workspace} from '@/components/practical-b39-workspace';
import {isPracticalB39} from '@/lib/practical-b39';
import {PracticalB38Workspace} from '@/components/practical-b38-workspace';
import {isPracticalB38} from '@/lib/practical-b38';
import {PracticalB37Workspace} from '@/components/practical-b37-workspace';
import {isPracticalB37} from '@/lib/practical-b37';
import {PracticalB36Workspace} from '@/components/practical-b36-workspace';
import {isPracticalB36} from '@/lib/practical-b36';
import {PracticalB35Workspace} from '@/components/practical-b35-workspace';
import {isPracticalB35} from '@/lib/practical-b35';
import {PracticalB34Workspace} from '@/components/practical-b34-workspace';
import {isPracticalB34} from '@/lib/practical-b34';
import {StereoTonePair} from '@/components/stereo-tone-pair';
import {DataB33Workspace} from '@/components/data-b33-workspace';
import {isDataB33} from '@/lib/data-b33';
import {PracticalB33Workspace} from '@/components/practical-b33-workspace';
import {isPracticalB33} from '@/lib/practical-b33';
import {DataB32Workspace} from '@/components/data-b32-workspace';
import {isDataB32} from '@/lib/data-b32';
import {PracticalB32Workspace} from '@/components/practical-b32-workspace';
import {isPracticalB32} from '@/lib/practical-b32';
import {DataB31Workspace} from '@/components/data-b31-workspace';
import {isDataB31} from '@/lib/data-b31';
import {PracticalB31Workspace} from '@/components/practical-b31-workspace';
import {isPracticalB31} from '@/lib/practical-b31';
import {PracticalB30Workspace} from '@/components/practical-b30-workspace';
import {isPracticalB30} from '@/lib/practical-b30';
import {DataB30Workspace} from '@/components/data-b30-workspace';
import {isDataB30} from '@/lib/data-b30';
import {DataB29Workspace} from '@/components/data-b29-workspace';
import {isDataB29} from '@/lib/data-b29';
import {PracticalB29Workspace} from '@/components/practical-b29-workspace';
import {isPracticalB29} from '@/lib/practical-b29';
import {DataB28Workspace} from '@/components/data-b28-workspace';
import {isDataB28} from '@/lib/data-b28';
import {PracticalB28Workspace} from '@/components/practical-b28-workspace';
import {isPracticalB28} from '@/lib/practical-b28';
import {PracticalB27Workspace} from '@/components/practical-b27-workspace';
import {isPracticalB27} from '@/lib/practical-b27';
import {PomodoroB26Workspace} from '@/components/pomodoro-b26-workspace';
import {PracticalB26Workspace} from '@/components/practical-b26-workspace';
import {isPracticalB26} from '@/lib/practical-b26';
import {InteractiveB25Workspace} from '@/components/interactive-b25-workspace';
import {isInteractiveB25} from '@/lib/interactive-b25';
import {SiteFrame} from '@/components/site-frame';
import {pageMeta} from '@/lib/page-meta';
import {everydayTools,getEverydayTool} from '@/lib/everyday-tools';
import {fileTools,getFileTool} from '@/lib/file-tools';
import {FileUtilityWorkspace} from '@/components/file-utility-workspace';
import {EverydayWorkspace} from '@/components/everyday-workspace';
import {DesignB23Workspace} from '@/components/design-b23-workspace';
import {isDesignB23} from '@/lib/design-b23';
import {RasterGeneratorWorkspace} from '@/components/raster-generator-b23';
import {isRasterGenerator} from '@/lib/raster-generator-b23';
import {EducationB24Workspace} from '@/components/education-b24-workspace';
import {isEducationB24} from '@/lib/education-b24';
import {UtilityNotes} from '@/components/utility-notes';
import {notFound} from 'next/navigation';
/** Adds the missing noun, so "Celsius to Fahrenheit" reads as a converter and "Uppercase" as a tool. */
function utilityNoun(title:string){
 const t=title.toLowerCase();
 if(/\b(calculator|counter|converter|generator|picker|formatter|checker|validator|estimator|tool)\b/.test(t))return t;
 return /\bto\b|→/.test(t)?t+' converter':t+' tool';
}
/** Meta description: the task, the promise and the privacy point, kept under 160 characters. */
function utilityDescription(title:string,description:string){
 const base=description.replace(/\.$/,'')+'. Free online '+utilityNoun(title)+' that runs in your browser, with no upload or sign-up.';
 return base.length<=160?base:description.replace(/\.$/,'')+'. Free, runs in your browser, no upload.';
}
export function generateStaticParams(){return [...everydayTools,...fileTools].map(t=>({slug:t.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const t=getEverydayTool(slug)??getFileTool(slug);return t?pageMeta('/utilities/'+slug,t.title+' — free online',utilityDescription(t.title,t.description)):{};}
export default async function UtilityPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const fileTool=getFileTool(slug);const tool=getEverydayTool(slug);if(!tool&&!fileTool)notFound();return <SiteFrame><main className="everyday-page">{isPracticalB44(slug)?<PracticalB44Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isPracticalB43(slug)?<PracticalB43Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isPracticalB42(slug)?<PracticalB42Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isPracticalB41(slug)?<PracticalB41Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isPracticalB40(slug)?<PracticalB40Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isPracticalB39(slug)?<PracticalB39Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isPracticalB38(slug)?<PracticalB38Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isPracticalB37(slug)?<PracticalB37Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isPracticalB36(slug)?<PracticalB36Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isPracticalB35(slug)?<PracticalB35Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:slug==='stereo-tone-pair'?<StereoTonePair key={slug} title={tool!.title} description={tool!.description}/>:isPracticalB34(slug)?<PracticalB34Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isDataB33(slug)?<DataB33Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isPracticalB33(slug)?<PracticalB33Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isDataB32(slug)?<DataB32Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isPracticalB32(slug)?<PracticalB32Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isDataB31(slug)?<DataB31Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isPracticalB31(slug)?<PracticalB31Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isDataB30(slug)?<DataB30Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isDataB29(slug)?<DataB29Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isPracticalB30(slug)?<PracticalB30Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isPracticalB29(slug)?<PracticalB29Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isDataB28(slug)?<DataB28Workspace key={slug} slug={slug} title={(fileTool??tool)!.title} description={(fileTool??tool)!.description}/>:fileTool?<FileUtilityWorkspace key={slug} slug={slug}/>:isPracticalB28(slug)?<PracticalB28Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isPracticalB27(slug)?<PracticalB27Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:slug==='pomodoro-timer'?<PomodoroB26Workspace key={slug} title={tool!.title} description={tool!.description}/>:isPracticalB26(slug)?<PracticalB26Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isInteractiveB25(slug)?<InteractiveB25Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isEducationB24(slug)?<EducationB24Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isDesignB23(slug)?<DesignB23Workspace key={slug} slug={slug} title={tool!.title} description={tool!.description}/>:isRasterGenerator(slug)?<RasterGeneratorWorkspace key={slug} slug={slug}/>:<EverydayWorkspace key={slug} slug={slug}/>}<UtilityNotes tool={(fileTool??tool)!}/></main></SiteFrame>;}
