export const pantryUseFirstGuides=[
 {tool:'pantry-use-first-list',slug:'see-which-pantry-items-to-use-first',title:'See which pantry items to use first',
  setupTitle:'Try the sample pantry',input:'Select Try sample on an empty list. Yogurt is dated 7 February 2027 and Lentils 9 February 2027. Rice has zero stock.',
  expected:'Use first shows Yogurt before Lentils, with 1 tub and 2 bags. Rice is not in that view.',
  steps:['Select Use first. Check that the sooner date is above the later one.','Search for Fridge to see just the yogurt. Clear the search before switching filters.'],
  interpretation:'The ordering uses dates you type, not an estimate of freshness or a food safety recommendation.'},
 {tool:'pantry-use-first-list',slug:'keep-an-out-of-stock-pantry-item-for-next-shopping-trip',title:'Keep an out-of-stock pantry item for your next shop',
  setupTitle:'Start with the saved rice entry',input:'On an empty list, select Try sample. Then open Out of stock.',
  expected:'Rice still shows at zero, with its Bottom shelf location. Restock it to 3 bags and it moves back to All items.',
  steps:['Select Edit on Rice. Set Quantity to 3 and Unit to bags, then Save changes.','Choose Download backup. Restore that JSON into this tool and confirm Replace list only after reviewing the item count.'],
  interpretation:'Removing an item and recording zero stock are separate actions. Keep a backup if you need the list on another browser.'},
];
