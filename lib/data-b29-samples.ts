import type {DataB29Slug} from './data-b29';

export const dataB29Samples={
 'csv-stack-by-header':{first:'SKU,count\n001,7\n002,5',second:'count,SKU\n3,003'},
 'apply-unified-text-patch':{first:'Draft\nGate A\nKeep a copy\n',second:'--- before.txt\n+++ after.txt\n@@ -1,3 +1,3 @@\n Draft\n-Gate A\n+Gate B\n Keep a copy\n'},
 'ini-to-json':{first:'name=Catalog\n[export]\nprefix=001\nenabled=false',second:''},
} satisfies Record<DataB29Slug,{first:string;second:string}>;
