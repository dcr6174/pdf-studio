import type {Metadata} from 'next';
import {SearchMockup} from './search-mockup';

/* A design mockup he can click through. Not indexed, not linked from anywhere,
   and removed once he has picked a direction. */
export const metadata: Metadata = {
  title: 'Universal search mockup',
  description: 'Design mockup for a single search across the site.',
  robots: {index: false, follow: false, nocache: true},
};

export default function SearchMockupPage() {
  return <SearchMockup/>;
}
