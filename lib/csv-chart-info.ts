export const csvChart = {
  slug: 'csv-chart',
  title: 'CSV Charts',
  category: 'Data & spreadsheets',
  description: 'Make bar, line, histogram, scatter or pie charts from a CSV file in your browser. Inspect exact values, print or download an SVG.',
} as const;

export const csvChartGuides = [
  {
    slug:'chart-monthly-cash-flow-from-csv',
    title:'Compare monthly cash flow with a CSV bar chart',
    intro:'Use bars with a zero baseline to compare positive and negative net amounts, without uploading your spreadsheet.',
    sample:'Month,Net\nJanuary,1250\nFebruary,-300\nMarch,850',
    steps:[
      'Copy the worked CSV into CSV Charts and choose Read CSV. Include your units in the value column name if you adapt the sample.',
      'Choose Bar, Month for Labels, and Net for Values. February should extend below the zero line.',
      'Open Show exact values and check that February is −300. Download the SVG or print the chart with a shared unit and time period.',
    ],
  },
  {
    slug:'chart-delivery-times-from-csv',
    title:'Find typical delivery times with a CSV histogram',
    intro:'Group measurements into ranges to see how often deliveries were quick or slow.',
    sample:'Order,Days\nA101,2\nA102,2\nA103,3\nA104,3\nA105,3\nA106,4\nA107,6\nA108,8\nA109,8',
    steps:[
      'Paste the worked sample. Each row is one order; keep the values in one unit and leave out the spreadsheet total row.',
      'Read CSV, choose Histogram, then Days for Values. With these nine values the first interval is 2 up to, but not including, 4.',
      'Open Show exact values and check the counts: 5, 1 and 3. The final interval includes 8. Print or download the chart once the counts add up to nine.',
    ],
  },
] as const;
