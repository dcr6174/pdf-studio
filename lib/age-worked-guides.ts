export const ageWorkedGuides=[
 {tool:'age-calculator',slug:'count-days-until-an-august-birthday',title:'Count the days until an August birthday',
  input:'Use Birthday planning, or enter 17 August 1990 for the birth date and 1 July 2026 for the date to check.',
  expected:'35 years, 10 months and 14 days. The next birthday is 17 August 2026, 47 days away, when the person turns 36.',
  steps:['Keep the date to check on 1 July so the result is repeatable. The result updates when both date groups are valid.','Read the birthday card to plan ahead, then compare with the age on 17 August. The result should switch to 36 years and mark the birthday on that date.'],
  interpretation:'The countdown counts calendar days, not 24-hour blocks in a timezone. A change to daylight saving does not change the dates shown.'},
 {tool:'age-calculator',slug:'compare-february-28-and-march-1-for-a-leap-birthday',title:'Compare February 28 and March 1 for a leap birthday',
  input:'Use Leap-day birthday, or enter 29 February 2004 as the birth date and 28 February 2025 as the date to check.',
  expected:'With March 1 selected, the age is 20 years, 11 months and 30 days; the birthday is one day away. With February 28 selected, the age is 21 years, zero months and zero days on the same date.',
  steps:['Leave March 1 selected and read the result and birthday card.','Switch Non-leap-year birthday to February 28. The birthday card now marks the birthday on the date you entered.'],
  interpretation:'The selected convention changes the birthday used for years and months, not the 7,670 elapsed calendar days since birth. This is a planning calculation, not an eligibility decision.'},
];
