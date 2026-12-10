export const omrSheet={slug:'omr-sheet-maker',title:'OMR Practice Sheet Maker',description:'Create a printable multiple-choice answer sheet with 1 to 200 questions, 2 to 6 choices and A4 or US Letter pages. Private and browser-local.',category:'Files'} as const;
export const omrGuides=[
  {
    slug:'make-a-short-classroom-answer-sheet',
    title:'Print a 20-question classroom quiz sheet',
    intro:'Use a separate answer sheet so students can reuse your question handout and you can score answers by hand.',
    steps:[
      'Enter “Friday science quiz,” select 20 questions, and pick three choices if each question offers A, B and C.',
      'Match the paper setting to your printer. Check that the preview shows questions 1 to 20 and exactly three circles per row.',
      'Download the PDF and print one proof at Actual size before making copies. Print your question handout separately.',
    ],
    check:'Compare rows 1 and 20 with your question handout. This sheet is for practice and manual marking, not a scanner template.',
  },
  {
    slug:'print-a-multipage-mock-test-sheet',
    title:'Set up a 75-question mock test answer sheet',
    intro:'Keep a long practice test organized across multiple printed pages, with continuous question numbers and identification fields on each page.',
    steps:[
      'Load the 75-question sample and select A4 with four choices. Page 1 has 1–62; page 2 continues with 63–75.',
      'Review the second page before printing. Ask each participant to write the same name or ID on both pages.',
      'Print single-sided at Actual size, then staple each participant’s two pages or hand them out as a pair.',
    ],
    check:'Verify question 62 ends page 1 and 63 starts page 2. Use your own answer key to mark the completed sheets manually.',
  },
] as const;
