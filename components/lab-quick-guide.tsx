const guides:Record<string,[string,string]>={
 'poster-collage':[
  'Choose a PDF and arrange its pages on a single poster. Check the layout at full size, especially small captions and fine lines. Save a PNG for sharing or a PDF for printing.',
  'Make a contact sheet for a presentation or review several designs at once. Poster pages are images. Keep the original PDF for searching, copying text or reading with a screen reader.'
 ],
 'pdf-to-gif':[
  'Choose a PDF and select the pages that should appear as frames. Set a delay that gives viewers time to read each page. Play the exported GIF to check the order and pacing.',
  'Show a short sequence of illustrations or a before-and-after change. For a smaller animation, choose fewer pages. Share the PDF alongside it for readers who need selectable text.'
 ],
 whiteboard:[
  'Sketch on the board and arrange the elements into a diagram. Save an editable scene if you want to return to the drawing. Export a PNG to place in a slide or a PDF to print.',
  'Map a process, explain an idea to a teammate or plan a page layout. Leave space for labels and check that lines and text are legible at the size you plan to share.'
 ],
 'notebook-maker':[
  'Choose ruled, dotted, grid or plain paper and set the number of pages. Generate the PDF and check the spacing. Print one sheet at actual size before printing a full notebook.',
  'Use ruled sheets for notes, a grid for calculations or a dot pattern for layouts. Plain sheets give you room to sketch. Save the PDF to print matching refills later.'
 ],
 'daily-mood-canvas':[
  'Draw with a finger, mouse or stylus. Pick a mood and tap the canvas to place a stamp. Use Undo to remove your last mark or the eraser to tidy a small area.',
  'Start a sketch, take a short break or record a feeling without writing a journal entry. Try the daily challenge for a prompt or Spark for another idea. Capture a screenshot before leaving to keep your sketch.'
 ]
};
export function LabQuickGuide({slug}:{slug:string}){
 const guide=guides[slug];
 if(!guide)return null;
 return <section className="lab-quick-guide" aria-label="Quick guide">
  <div><h2>How it works</h2><p>{guide[0]}</p></div>
  <div><h2>When to use it</h2><p>{guide[1]}</p></div>
 </section>;
}
