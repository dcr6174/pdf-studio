export const csvPseudonymizerGuides = [
  {
    "tool": "csv-pseudonymizer",
    "slug": "csv-pseudonymizer-group-support-events",
    "title": "Keep one customer’s support events together without showing the customer ID",
    "input": "customer_id\ncustomer_id,event\nA42,opened\nB17,paid\nA42,closed",
    "expected": "customer_id,event\r\nPS-000001,opened\r\nPS-000002,paid\r\nPS-000001,closed",
    "interpretation": "Group by the replacement ID to see that opened and closed belong to the same customer. Keep the original separately and inspect event text, timestamps and rare activity before sharing. Repeated patterns can still identify a person. IDs are assigned in first-seen order inside one file, not made for matching separate exports."
  },
  {
    "tool": "csv-pseudonymizer",
    "slug": "csv-pseudonymizer-link-matching-account-columns",
    "title": "Preserve matching sender and receiver IDs in a transfer CSV",
    "input": "sender,receiver\nsender,receiver,amount\n\"A,East\",B,12.50\nB,\"A,East\",-2\nB,,8",
    "expected": "sender,receiver,amount\r\nPS-000001,PS-000002,12.50\r\nPS-000002,PS-000001,-2\r\nPS-000002,,8",
    "interpretation": "Select both columns when they store the same kind of ID. The quoted comma is part of one ID and the empty receiver stays empty. The amount column remains unchanged and might still be identifying. No lookup file is created."
  }
];
