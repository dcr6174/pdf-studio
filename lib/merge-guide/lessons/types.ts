import type { LessonId } from '../routes';
import type { GuideCopy } from '../copy';

type Pair = [string, string];
type Triple = [string, string, string];
export type Labels = Pick<
  GuideCopy,
  | 'header'
  | 'by'
  | 'updated'
  | 'toolLanguage'
  | 'otherLanguage'
  | 'download'
  | 'checkTitle'
  | 'limits'
  | 'tipsTitle'
  | 'faqTitle'
  | 'more'
  | 'privacy'
  | 'keep'
  | 'top'
> & {
  player: Pick<GuideCopy['diagram'], 'play' | 'pause' | 'replay'>;
  reset: string;
  correct: string;
  retry: string;
  sample: string;
  result: string;
};
export type Lesson = {
  topic: string;
  headline: string;
  summary: string;
  action: string;
  tags: Pair;
  steps: [Pair, Pair, Pair];
  example: string;
  explanation: string;
  story: Pair;
  question: string;
  choices: Triple;
  answer: 0 | 1 | 2;
  reason: string;
  check: string;
  limit: string;
  tips: Triple;
  faq: [Pair, Pair];
};
export type Book = Record<LessonId, Omit<Lesson, 'answer'>>;
