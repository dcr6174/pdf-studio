import { localizedPage, localizedMetadata, guideParams } from '@/components/merge-guide/localized';

export const generateStaticParams = guideParams('zh-cn');
export const generateMetadata = localizedMetadata('zh-cn');
export default localizedPage('zh-cn');
