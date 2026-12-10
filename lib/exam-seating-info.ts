export const seatingTool={slug:'exam-seating-planner',title:'Exam Seating Planner',description:'Assign student IDs to labeled desks across multiple rooms. Preview and print room charts or download a CSV, without uploading identifiers.',category:'Files'} as const;
export const seatingGuides=[
 {slug:'map-a-two-room-exam',title:'Assign seven IDs across two exam rooms',
 intro:'Use the sample to see exactly when an assignment moves to the next room.',
 steps:[
 'Load the sample. Keep All desks. Hall A has 2 rows × 3 desks, and Hall B has 2 rows × 2 desks.',
 'Build the plan. Hall A holds the first 6 IDs. The seventh ID, ST-027, goes to Hall B seat R1-D1. The other 3 desks in Hall B stay vacant.',
 'Review the room charts. Use Print room charts for distribution or Download CSV if you need a desk index.',
 ],check:'The summary should show 7 assigned, 3 vacant and 0 reserved. Check the front-of-room orientation before posting.'},
 {slug:'leave-alternate-exam-desks-empty',title:'Plan spaced seating in a four-by-three room',
 intro:'Reserve alternate desks without pretending that an automatic arrangement meets any accessibility or exam rules.',
 steps:[
 'Replace the room list with Hall C | 4 x 3. Enter six different short IDs on separate lines.',
 'Choose Alternate desks and build. Six desks should be assigned, including R1-D1 and R1-D3; R1-D2 is reserved.',
 'Try entering a seventh ID to check the capacity warning. Add an extra room or correct the roster before distributing the plan.',
 ],check:'For six IDs there are 6 assigned, 0 vacant and 6 reserved. This pattern only leaves immediate row and column neighbors empty; it does not measure distance or account for aisles.'},
] as const;
