export const doorwayFitGuides=[
 {tool:'doorway-fit-planner',slug:'check-one-box-orientation-across-two-doorways',title:'Check one box orientation across two doorways',
  setupTitle:'Use the same orientation for both measured openings',
  input:'Choose Try a shared fit. The item is 140 × 82 × 64 cm. The building entry is 86 × 90 cm; the storage doorway is 69 × 150 cm. Both reserve 1 cm on each side.',
  expected:'One orientation clears both in the model: 64 cm across, 82 cm up and 140 cm along the path. The storage doorway is tightest, with 3 cm total width left after reserve.',
  steps:['Choose Check measured openings. Verify the door widths and heights are clear interior dimensions taken at the tightest points.','Compare the reported orientation with your measurements, then download the checklist. Check real corners and space around each opening separately.'],
  interpretation:'Clearance per side is subtracted twice from each dimension. Positive modeled clearance is not a guarantee of delivery or a recommendation to lift or move the item.'},
 {tool:'doorway-fit-planner',slug:'spot-doorways-that-fit-separately-but-not-in-the-same-orientation',title:'Spot doorways that fit separately but not in the same orientation',
  setupTitle:'An upright opening and a low opening can require different orientations',
  input:'Choose Try different orientations. The item is 200 × 80 × 60 cm. The openings are 63 × 88 cm and 88 × 64 cm, with no extra reserve.',
  expected:'Both openings match at least one orientation when considered alone, but there is no common orientation across them. The result does not say that a real-world pivot is either possible or impossible.',
  steps:['Choose Check measured openings. Compare the per-opening orientation counts with the overall result.','Download the measurement checklist. Recheck available space between the doors separately rather than treating individual passes as a continuous path.'],
  interpretation:'This tool compares axis-aligned rectangular measurements only. It does not assess diagonal passage, stairs, deformable shapes or the space to rotate an object.'},
];
