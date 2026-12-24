/** The line above a page-size report. Pages that share a size are one size: "3 pages, all the same size",
    not "3 pages, 1 different size". The distinct count is only quoted when the pages really differ. */
export function pageSizeSummary(pages:number,distinct:number){
 if(pages===1)return '1 page';
 return `${pages} pages, ${distinct===1?'all the same size':`${distinct} different sizes`}`;
}
