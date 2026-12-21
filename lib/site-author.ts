/**
 * The site is written by the organisation, not a person: "By PDF Studio" is the
 * owner's decision. The bio is one factual line so the author entity in the
 * structured data is not just a name, and the reader sees the same sentence.
 */
export const AUTHOR_BIO='A free browser toolkit for PDF, image and everyday file jobs. Files are processed on your device, not uploaded.';
export function authorNode(){
 return {'@type':'Organization',name:'PDF Studio',url:'https://pdf-studio.in/about',description:AUTHOR_BIO};
}
