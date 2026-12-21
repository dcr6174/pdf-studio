/**
 * One worked example per high-demand tool, run against the files in the public
 * test pack so a reader can repeat it. Every number here was measured from the
 * fixture itself: page counts with a PDF reader, sizes in bytes, image pixels.
 * The result line states what the tool must produce for that input; the compare
 * line says what to look at, because a count alone does not prove the right pages.
 */
export type WorkedExample={
  files:{name:string;href:string}[];
  input:string;
  result:string;
  compare:string;
};

const fixture=(name:string)=>({name,href:'/test-fixtures/'+name});

export const toolExample:Record<string,WorkedExample>={
  merge:{
    files:[fixture('merge.pdf'),fixture('stack-b.pdf')],
    input:'merge.pdf is 6 pages and stack-b.pdf is 3 pages.',
    result:'Merged in that order, the download is one PDF of 9 pages.',
    compare:'Open page 1 and page 7. They should be the first page of merge.pdf and the first page of stack-b.pdf. A count of 9 with the wrong pages first means the files were added in the wrong order.',
  },
  compress:{
    files:[fixture('compress-text-heavy.pdf')],
    input:'compress-text-heavy.pdf is 23 pages and 1,008,980 bytes (about 985 KB).',
    result:'In the mode that keeps text selectable, the download is still 23 pages and smaller than the original.',
    compare:'Compare the size shown next to Download with the original 985 KB, then click a sentence in the result: if it selects, the text survived. In an image mode the pages become pictures and nothing selects.',
  },
  split:{
    files:[fixture('split.pdf')],
    input:'split.pdf is 6 pages.',
    result:'Split after page 2 gives two files: 2 pages and 4 pages.',
    compare:'The two counts should add to 6, and page 1 of the second file should be page 3 of the original.',
  },
  organize:{
    files:[fixture('organize.pdf')],
    input:'organize.pdf is 6 pages.',
    result:'Moving the last page to the front gives a 6-page PDF.',
    compare:'The new page 1 should be the old page 6. Check the thumbnails rather than the count, since a reorder keeps the count the same.',
  },
  'native-text':{
    files:[fixture('native-text.pdf')],
    input:'native-text.pdf is 6 pages with selectable text.',
    result:'The edited page comes back with 6 pages in the file.',
    compare:'Read the line above and below the edit. Changing one word should not move the paragraph under it, and the rest of the page should look the same as before.',
  },
  sign:{
    files:[fixture('sign.pdf')],
    input:'sign.pdf is 6 pages.',
    result:'The signed download is still 6 pages, with the signature where you placed it.',
    compare:'Check the signature sits inside the page rather than over the margin, and that the text underneath still reads. This is a drawn signature, not a certificate.',
  },
  images:{
    files:[fixture('scan.png')],
    input:'scan.png is one image, 1200 by 1600 pixels and 31,852 bytes.',
    result:'One image becomes a one-page PDF. Three images become a three-page PDF, one page each.',
    compare:'The page count should equal the number of images you added, and the first page should be portrait, because the source image is taller than it is wide.',
  },
  word:{
    files:[fixture('word.pdf')],
    input:'word.pdf is 6 pages of selectable text.',
    result:'The .docx arrives with the text editable and the page breaks kept.',
    compare:'Compare the paragraph order rather than the page count: Word repaginates, so 6 PDF pages can become a different number of Word pages. Pictures and complex tables are not rebuilt.',
  },
  docx:{
    files:[fixture('source.docx')],
    input:'source.docx has 3 paragraphs and 9 words in 9,483 bytes.',
    result:'The PDF shows all three paragraphs.',
    compare:'Check that every paragraph arrived and that the heading still looks larger than the body text. Word layout is reflowed, so line breaks will not match the .docx exactly.',
  },
  jpg:{
    files:[fixture('jpg.pdf')],
    input:'jpg.pdf is 6 pages.',
    result:'The download is 6 JPG images, or one zip holding 6 images.',
    compare:'The number of images should match the 6 pages, and the first image should be page 1. A count that is short usually means a page range was set.',
  },
};

export function exampleFor(id:string):WorkedExample|undefined{return toolExample[id];}
