/** Public addresses for general contact and page-specific enquiries. */
export const CONTACT_EMAIL='contact@pdf-studio.in';
export const PARTNERS_EMAIL='partners@pdf-studio.in';
export const PRIVACY_EMAIL='privacy@pdf-studio.in';
export type ContactKind='question'|'problem'|'suggestion'|'sponsorship';
const subjects:Record<ContactKind,string>={question:'PDF Studio: question',problem:'PDF Studio: problem report',suggestion:'PDF Studio: suggestion',sponsorship:'PDF Studio: sponsorship enquiry'};
const prompts:Record<ContactKind,string>={
 question:'My question:\n\n',
 problem:'What I was doing (tool, steps):\n\n\nWhat I expected:\n\n\nWhat happened instead:\n\n',
 suggestion:'My idea:\n\n\nWhy it would help:\n\n',
 sponsorship:'Company / brand:\n\nWebsite:\n\nPreferred sponsorship slot (1–8):\n\nCampaign dates and budget:\n\nMessage:\n\n',
};
/** mailto link that opens the person's own mail app with a draft. Nothing is sent by the website. */
export function mailtoLink(kind:ContactKind,extra=''){
 return buildMailto(CONTACT_EMAIL,kind,extra);
}
/** Sponsorship enquiries on the dedicated sponsorship section use the partners inbox. */
export function partnersMailtoLink(extra=''){
 return buildMailto(PARTNERS_EMAIL,'sponsorship',extra);
}
function buildMailto(recipient:string,kind:ContactKind,extra=''){
 const body=prompts[kind]+(extra?`\n---\n${extra}\n`:'')+'\n(Please do not attach private documents. Describe the problem or use a sample file.)\n';
 return `mailto:${recipient}?subject=${encodeURIComponent(subjects[kind])}&body=${encodeURIComponent(body)}`;
}
