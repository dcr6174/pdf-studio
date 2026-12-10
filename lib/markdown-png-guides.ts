export const markdownPngTool = {
 slug: 'markdown-to-png', title: 'Markdown to PNG', category: 'Text',
 description: 'Turn Markdown notes, checklists and code snippets into a styled PNG without uploads.'
} as const;

export const markdownPngGuides = [
 {slug:'share-a-release-update',title:'Share a release update as a light PNG',source:'# Release 2.4\n\n- Offline drafts\n- Better keyboard navigation\n\n> Rollout starts on Friday.',theme:'paper',font:'sans',width:640,expect:'Expect a 640 × 251 PNG with a cream background, a large title, two bullets and a teal quote bar.',advice:'This preserves the visual update, not selectable text. Include the main points in the message too for screen-reader users.'},
 {slug:'capture-a-code-snippet',title:'Capture a command snippet on a dark card',source:'# Local preview\n\n```sh\nnpm run dev\nnpm run lint\n```\n\nStop the preview with Ctrl+C.',theme:'ink',font:'mono',width:960,expect:'Expect a 960 × 260 PNG with a navy background and two command lines inside a contrasting code panel.',advice:'The command text is only drawn, never executed. Check the snippet for secrets before you share the image.'}
] as const;
