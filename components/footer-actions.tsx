'use client';
import {useState, useSyncExternalStore, type ReactNode} from 'react';
import {ChevronDown} from 'lucide-react';
import {ReportProblem} from '@/components/report-problem';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {privacySignal,usageAllowed,setUsagePreference} from '@/lib/activity-client';
import Link from '@/components/browser-link';
export function FooterActions({tool,compact=false,action='both'}:{tool:string;compact?:boolean;action?:'both'|'report'|'preferences'}){
 const [open,setOpen]=useState(false),[enabled,setEnabled]=useState(false),[blocked,setBlocked]=useState(false),[message,setMessage]=useState('');
 return <>{action!=='preferences'&&<ReportProblem tool={tool} label={compact?'Report issue':'Report a problem'}/>}{action!=='report'&&<button type="button" aria-label="Privacy settings" onClick={()=>{setBlocked(privacySignal());setEnabled(usageAllowed());setMessage('');setOpen(true);}}>Privacy settings</button>}<Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogTitle>Privacy settings</DialogTitle><DialogDescription>Your documents are processed on your device. Saved files and drafts stay in this browser; clearing browser data removes them.</DialogDescription><p>Anonymous usage counting excludes document contents, filenames, passwords and signatures. Analytics records expire after 48 hours.</p><p role="status">{blocked?'Your browser privacy signal disables usage counting.':enabled?'Anonymous usage counting is allowed.':'Anonymous usage counting is disabled.'}</p>{!blocked&&<button className="secondary" onClick={()=>{const next=!enabled;try{setUsagePreference(next);setEnabled(usageAllowed());setMessage(usageAllowed()===next?'Preference saved for this browser.':'This browser could not save the preference.');}catch{setMessage('This browser could not save the preference.');}}}>{enabled?'Disable usage counting':'Allow anonymous usage counting'}</button>}<p role="status">{message}</p><p>OCR downloads a recognition model. Read aloud uses browser-provided voices.</p><Link href="/privacy">Read the privacy policy</Link></DialogContent></Dialog></>;
}

const phone = '(max-width: 680px)';
function subscribeToWidth(change: () => void) {
  const media = window.matchMedia(phone);
  media.addEventListener('change', change);
  return () => media.removeEventListener('change', change);
}

// Server-render every link. Use native keyboard-accessible disclosures on phones.
export function FooterGroup({title, icon, children}: {title:string; icon:ReactNode; children:ReactNode}) {
  const compact = useSyncExternalStore(subscribeToWidth, () => window.matchMedia(phone).matches, () => false);
  const heading = <><span aria-hidden="true">{icon}</span>{title}</>;
  const links = <div className="footer-items">{children}</div>;
  return compact ? (
    <details className="footer-group">
      <summary>{heading}<ChevronDown size={17} aria-hidden="true"/></summary>
      {links}
    </details>
  ) : (
    <div className="footer-group"><h2>{heading}</h2>{links}</div>
  );
}
