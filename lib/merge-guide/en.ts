import type { GuideCopy } from './copy';
import type { Article } from '../articles';

// Keep the English article registry as the source for the directory and the tutorial.
export function english(a: Article): GuideCopy {
  const section = (n: number): [string, string, string] => {
    const s = a.sections![n];
    return [s.heading, s.paragraphs[0], s.paragraphs[1]];
  };
  const question = (n: number): [string, string] => [a.faq![n].question, a.faq![n].answer];
  const tips = a.tips!;
  return {
    title: a.title,
    headline: 'How to merge PDF files into one document',
    summary: a.summary,
    header: {
      learn: 'Learn',
      language: 'Language',
      theme: 'Dark mode',
      saved: 'Saved language',
      contents: 'In this guide',
      outline: [
        'Three steps',
        'Worked example',
        'Try the order',
        'Check the result',
        'Practical tips',
        'Questions',
      ],
    },
    topic: 'Merge PDFs',
    by: 'By PDF Studio',
    updated: 'Updated',
    date: '15 December 2026',
    tags: ['Merge PDFs', 'Combine documents', 'Arrange pages'],
    action: 'Merge my PDFs',
    toolLanguage: '',
    otherLanguage: '',
    diagram: {
      inputA: '3 pages',
      inputB: '2 pages',
      output: '1 PDF · 5 pages',
      description:
        'All three pages of PDF A come before the two pages of PDF B. The result is A1, A2, A3, B1, B2.',
      pause: 'Pause',
      play: 'Play',
      replay: 'Replay',
      caption: 'Two documents, one PDF',
    },
    instructions: 'Merge in three steps',
    steps: [
      ['Choose your files', a.steps[0]],
      ['Arrange the documents', a.steps[1]],
      [
        'Merge and download',
        'Use the merge button. With two files it reads “Merge 2 files”. Select “Download merged PDF”, then reopen the saved document and check the page order.',
      ],
    ],
    details: [section(0), section(1), section(2)],
    example: 'A five-page worked example',
    engine: 'Engine check · 8 October 2026 · Node.js + pdf-lib',
    explanation:
      'We used the page assembly code to combine three pages from A with two from B. We then checked all five labels in the resulting PDF. This test covered the merge engine. It did not cover a physical phone.',
    samples: 'Download the two samples separately. Add PDF A first, then PDF B.',
    download: 'Download',
    outputLink: 'Open the verified five-page PDF',
    trySample: 'Try the sample merge',
    story: 'Buddy keeps each stack together',
    storyBody: 'Finish PDF A, then continue with PDF B. Use Alternate & Mix to interleave the pages instead.',
    practice: {
      title: 'Try arranging two files',
      body: 'Put PDF A before PDF B. Drag the cards or use the buttons. This exercise uses labels only and never opens your files.',
      up: 'Move up',
      down: 'Move down',
      verify: 'Check my order',
      correct: 'Correct! The three pages from A come first.',
      retry: 'PDF B is first. Move PDF A up, then check again.',
      reset: 'Reset',
      order: 'Page order',
    },
    checkTitle: 'Check your result',
    check: a.check,
    limits: 'Know the limits',
    limit: a.limit,
    tipsTitle: 'Practical tips',
    tips: [tips[0], tips[1], tips[2], tips[3]],
    faqTitle: 'Questions',
    faq: [question(0), question(1), question(2)],
    more: 'More about merging PDFs',
    related: ['Arrange files and pages', 'Troubleshoot PDF merging'],
    privacy: 'Privacy and local storage',
    keep: 'Keep your original files.',
    top: 'Back to top',
  };
}
