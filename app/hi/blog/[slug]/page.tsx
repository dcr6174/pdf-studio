import { localizedPage, localizedMetadata, guideParams } from '@/components/merge-guide/localized';

export const generateStaticParams = guideParams('hi');
export const generateMetadata = localizedMetadata('hi');
export default localizedPage('hi');
