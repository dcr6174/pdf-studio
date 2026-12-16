import { toolPage, toolMetadata, toolParams } from '@/components/local-tools/page';

export const generateStaticParams = toolParams;
export const generateMetadata = toolMetadata('hi');
export default toolPage('hi');
