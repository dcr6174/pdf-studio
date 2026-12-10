import {subtitleOffsetGuides} from './subtitle-offset-guides';
import {powerpointVisualGuides} from './powerpoint-visual-guides';
import {csvPseudonymizerGuides} from './csv-pseudonymizer-guides';
import {designCalendarGuides} from './design-calendar-guides';
import {practicalUtilityGuides} from './practical-utility-guides';
import {privacyNetworkGuides} from './privacy-network-guides';
import {subtitleRepairGuides} from './subtitle-repair-guides';
import {csvHeaderGuides} from './csv-header-guides';

import {jpegExifGuides} from './jpeg-exif-guides';

export const utilityWorkedGuides=[...designCalendarGuides,...practicalUtilityGuides,...csvPseudonymizerGuides,...privacyNetworkGuides,...subtitleRepairGuides,...subtitleOffsetGuides,...csvHeaderGuides,...jpegExifGuides,...powerpointVisualGuides];
