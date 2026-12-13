import type {Metadata} from 'next';
import '@fontsource-variable/dm-sans';
import {UniversalAutomation} from '@/components/universal-automation/universal-automation';

export const metadata: Metadata = {
  title: {absolute: 'Universal Automation — mixed batches, branches and rules | PDF Studio'},
  description:
    'Run PDFs, images and text through one pipeline: split the batch into branches, apply per-file rules, merge into a single result. Everything happens in your browser.',
  alternates: {canonical: '/tools/universal-automation'},
  openGraph: {
    title: 'Universal Automation | PDF Studio',
    description: 'A mixed batch in, one result out. Branches and per-file rules, all in the browser.',
    url: 'https://pdf-studio.in/tools/universal-automation'
  }
};

export default function Page() {
  return <UniversalAutomation />;
}
