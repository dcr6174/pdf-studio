export const tabletopDiceGuides=[
 {tool:'dice-roller',slug:'roll-two-six-sided-dice-for-a-board-game',title:'Roll two six-sided dice for a board-game move',
  setupTitle:'Set the dice for your turn',input:'Set Dice count to 2, Sides per die to 6 and Modifier to 0.',
  expected:'You get two faces between 1 and 6 and a total between 2 and 12. For example, faces 3 and 5 give a total of 8. Actual faces vary.',
  steps:['Select Roll dice once. Read the two faces before moving your game piece.','Roll again and look at Recent rolls. The newest turn should appear first, with the earlier total just below it.'],
  interpretation:'The dice are drawn independently. A total of 7 is more common than 2 because more pairs add to 7.'},
 {tool:'dice-roller',slug:'add-a-character-bonus-to-a-d20-roll',title:'Add a character bonus to a twenty-sided die roll',
  setupTitle:'Set up one tabletop skill check',input:'Choose D20, leave Dice count at 1 and set Modifier to 4.',
  expected:'The raw die face is between 1 and 20, and the total is between 5 and 24. For example, a face of 17 plus 4 gives 21.',
  steps:['Select Roll dice and compare the die face with the total; the bonus is added only once.','Change the modifier to −2 and roll again. The new result shows the subtraction; the older result still says +4.'],
  interpretation:'The total is just arithmetic. Your game’s own rules decide whether that total passes the check.'},
];
