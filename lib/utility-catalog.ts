// 16 Dec 2026. One list of every utility page, so the utilities index and the site
// search cannot drift apart. Everyday and workshop tools carry their own descriptors;
// file tools are listed by descriptor only, so their runners stay out of the client
// bundle; the single-tool modules below each export one entry.
import {everydayTools} from './everyday-tools.ts';
import {fileToolDescriptors} from './file-tool-descriptors.ts';
import {workshopTools} from './workshop-catalog.ts';
import {scientificTool} from './scientific-calculator.ts';
import {folderInspector} from './folder-inspector.ts';
import {xlsxInventory} from './xlsx-inventory-info.ts';
import {filenameAudit} from './filename-collision-audit.ts';
import {markdownPngTool} from './markdown-png-guides.ts';
import {textFaviconTool} from './text-favicon-guides.ts';
import {imageCompareTool} from './image-compare-info.ts';
import {seatingTool} from './exam-seating-info.ts';
import {omrSheet} from './omr-sheet-info.ts';
import {csvChart} from './csv-chart-info.ts';
import {csvKeyReconcile} from './csv-key-reconcile-info.ts';
import {csvFieldCompare,zipManifestCompare} from './local-comparisons-info.ts';
import {barcodePair} from './barcode-pair-info.ts';
import {bulkQr} from './bulk-qr-info.ts';
import {qrChecker} from './qr-checker-info.ts';
import {qrGenerator} from './qr-generator-info.ts';
import {qrLabelSheet} from './qr-label-sheet-info.ts';
import {linearBarcodeTool} from './linear-barcode-info.ts';
import {qrScanner} from './qr-scanner.ts';
import {retailSheetTool} from './retail-label-info.ts';
import {localDesignTools} from './local-design-info.ts';
import {imageProofTools} from './image-proof-info.ts';
import {colorWorkshopTools} from './color-workshop-info.ts';
import {classroomSheets} from './classroom-sheet-info.ts';

export type UtilityEntry={slug:string;title:string;description:string;category:string};

export const utilityTools:readonly UtilityEntry[]=[
 scientificTool,...everydayTools,...fileToolDescriptors,...workshopTools,linearBarcodeTool,barcodePair,retailSheetTool,folderInspector,xlsxInventory,filenameAudit,markdownPngTool,textFaviconTool,imageCompareTool,...colorWorkshopTools,...imageProofTools,seatingTool,omrSheet,...classroomSheets,...localDesignTools,qrScanner,qrChecker,bulkQr,qrGenerator,qrLabelSheet,csvChart,csvKeyReconcile,csvFieldCompare,zipManifestCompare,
];
