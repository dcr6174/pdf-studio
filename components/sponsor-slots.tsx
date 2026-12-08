import {mailtoLink} from '@/lib/contact';
import './sponsor-slots.css';

const slots=[1,2,3] as const;

export function SponsorSlots(){
 return <section className="studio-sponsors" aria-labelledby="studio-sponsors-title">
  <div className="studio-sponsors-heading">
   <div><p className="studio-sponsors-kicker">Direct sponsorship</p><h2 id="studio-sponsors-title">Support independent tools</h2><p>Help keep PDF Studio free and accessible.</p></div>
   <a className="studio-sponsors-contact" href="/contact#sponsorship">Sponsorship enquiries</a>
  </div>
  <div className="studio-sponsors-grid">
   {slots.map(slot=><article className="studio-sponsor-card" key={slot}>
    <div className="studio-sponsor-meta"><span>Sponsor placement</span><span>0{slot}</span></div>
    <h3>Your brand here</h3>
    <p>Available for direct sponsorship.</p>
    <a href={mailtoLink('sponsorship', 'Interested in sponsorship slot '+slot)} aria-label={'Enquire about sponsorship slot '+slot}>Enquire about this slot <span aria-hidden="true">↗</span></a>
   </article>)}
  </div>
 </section>;
}
