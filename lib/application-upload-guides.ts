export const applicationUploadGuides=[
  {
    tool:'application-upload-check',slug:'check-a-photo-and-signature-with-different-upload-dimensions',
    title:'Check a photo and signature with different upload dimensions',
    setupTitle:'Try two image slots',
    input:'Select Try separate image limits. The 400 × 500 JPEG photo has a 204,800-byte limit. The PNG signature is 270 × 100; its rule calls for 250 × 100 and no more than 45,056 bytes.',
    expected:'The photo passes its rules. The signature is flagged because the stored width is 270 pixels instead of 250. The optional supporting PDF is not selected.',
    steps:['Open Rules for signature and compare the required width with the measured width in the results.','Use the correct image reducer or resizer to prepare a new file. Replace only the signature, then select Check attachments again.'],
    interpretation:'The check reports stored pixel dimensions. A website can apply more rules, such as image content or display orientation.',
  },
  {
    tool:'application-upload-check',slug:'check-a-supporting-pdf-page-limit-without-uploading',
    title:'Check a supporting PDF page limit without uploading',
    setupTitle:'Try one PDF requirement',
    input:'Select Try a PDF page limit. Both images meet their entered rules; the supporting PDF has two pages where the rule allows one.',
    expected:'Both image slots pass. The PDF is flagged for having two pages instead of one. The CSV lists the role and observed page count without the original filename.',
    steps:['Review Rules for supporting PDF and confirm the page limit came from your form.','If the recipient only needs one page, keep the original and extract the requested page in a separate copy. Choose the right copy and recheck.','Download the checklist CSV and match the revised PDF’s measured page count to the entered limit.'],
    interpretation:'A successful check means the file meets only the selected rules. It is not a statement that a website will accept the filing.',
  },
];
