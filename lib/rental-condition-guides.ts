export const rentalConditionGuides = [
  {
    tool: 'rental-condition-photo-report', slug: 'compare-move-in-and-move-out-photos-for-a-rental',
    title: 'Compare move-in and move-out photos for a rental',
    setupTitle: 'Try the kitchen-counter comparison',
    input: 'Select Try move-out comparison. The kitchen counter has a photo for each visit and a note about a mark near the sink.',
    expected: 'The review shows one location and one paired set. The one-page PDF places the clean counter under MOVE-IN and the marked counter under MOVE-OUT, with the note below.',
    steps: ['Look at the two thumbnails to review the visible difference, then read the note.', 'Download PDF report. Check the two images are on the same page, under the correct headings.', 'For your own report, choose photos of the same spot from a similar angle, and describe what you can see without guessing what caused it.'],
    interpretation: 'This organizes the photos and your notes. It does not prove when a mark appeared, who caused it, or whether a repair is owed.',
  },
  {
    tool: 'rental-condition-photo-report', slug: 'make-a-move-in-record-before-you-have-after-photos',
    title: 'Make a move-in record before you have after photos',
    setupTitle: 'Try recording a baseline',
    input: 'Select Try move-in record. Entry door has one move-in photo and a scuff note. Living room wall has a reminder note and no photos.',
    expected: 'The PDF contains two pages, one per location. Entry door labels the move-out side No photo added. Living room wall labels both sides No photo added and retains the reminder.',
    steps: ['Review the incomplete locations and check that your notes explain what is missing.', 'Download PDF report and keep the original photos separately. Put the current PDF in a folder with your move-in records.', 'If you return later, create a fresh comparison using both original photos; this tool does not save your draft when the tab closes.'],
    interpretation: 'A missing photo is shown as missing, not interpreted as evidence that the surface was undamaged.',
  },
];
