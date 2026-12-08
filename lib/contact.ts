/** One public address for support, suggestions and sponsorship enquiries. */
export const CONTACT_EMAIL='pdf.studio.in@gmail.com';
export type ContactKind='question'|'problem'|'suggestion'|'sponsorship';
const subjects:Record<ContactKind,string>={question:'PDF Studio: question',problem:'PDF Studio: problem report',suggestion:'PDF Studio: suggestion',sponsorship:'PDF Studio: sponsorship enquiry'};
const prompts:Record<ContactKind,string>={
 question:'My question:\n\n',
 problem:'What I was doing (tool, steps):\n\n\nWhat I expected:\n\n\nWhat happened instead:\n\n',
 suggestion:'My idea:\n\n\nWhy it would help:\n\n',
 sponsorship:'Company / brand:\n\nWebsite:\n\nPreferred sponsorship slot (1, 2 or 3):\n\nCampaign dates and budget:\n\nMessage:\n\n',
};
/** mailto link that opens the person's own mail app with a draft. Nothing is sent by the website. */
export function mailtoLink(kind:ContactKind,extra=''){
 const body=prompts[kind]+(extra?`\n---\n${extra}\n`:'')+'\n(Please do not attach private documents. Describe the problem or use a sample file.)\n';
 return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subjects[kind])}&body=${encodeURIComponent(body)}`;
}
