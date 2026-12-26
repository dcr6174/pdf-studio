'use client';
import {useEffect} from 'react';
import {loadAnalytics} from '@/lib/analytics-tags';

/**
 * Starts the site's analytics once, on mount. Rendered client-side so the
 * server HTML carries no third-party script; lib/analytics-tags.ts skips the
 * reader and the converter, whose strict CSP forbids those hosts.
 */
export function AnalyticsTags() {
  useEffect(() => {
    loadAnalytics();
  }, []);
  return null;
}
