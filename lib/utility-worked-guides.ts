import {csvHeaderGuides} from './csv-header-guides';
import {csvPseudonymizerGuides} from './csv-pseudonymizer-guides';
import {designCalendarGuides} from './design-calendar-guides';
import {docxPageSetupGuides} from './docx-page-setup-guides';
import {jpegExifGuides} from './jpeg-exif-guides';
import {localDataGuides} from './local-data-guides';
import {pdfPrintBleedGuides} from './pdf-print-bleed-guides';
import {pngMetadataGuides} from './png-metadata-guides';
import {powerpointVisualGuides} from './powerpoint-visual-guides';
import {practicalUtilityGuides} from './practical-utility-guides';
import {privacyNetworkGuides} from './privacy-network-guides';
import {srtReadingLoadGuides} from './srt-reading-load-guides';
import {subtitleOffsetGuides} from './subtitle-offset-guides';
import {subtitleRepairGuides} from './subtitle-repair-guides';

export const utilityWorkedGuides=[...designCalendarGuides,...practicalUtilityGuides,...csvPseudonymizerGuides,...privacyNetworkGuides,...subtitleRepairGuides,...subtitleOffsetGuides,...csvHeaderGuides,...jpegExifGuides,...powerpointVisualGuides,...localDataGuides,...docxPageSetupGuides,...pngMetadataGuides,...srtReadingLoadGuides,...pdfPrintBleedGuides];
