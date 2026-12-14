export const chronologicalPhotoGuides=[
 {tool:'chronological-photo-copies',slug:'sort-same-clock-trip-jpegs-with-matching-filenames',title:'Sort same-clock trip JPEGs with matching filenames',
  setupTitle:'Compare photos from cameras using the same local time',
  input:'Choose Try mixed photo order. Two files are both named IMG_0001.jpg (15:00 and 09:04); Trail.jpg also says 09:04.',
  expected:'The 09:04 IMG_0001 copy is 0001_2026-11-18_09-04-00.jpg; Trail is 0002_2026-11-18_09-04-00.jpg; the 15:00 file is 0003_2026-11-18_15-00-00.jpg.',
  steps:['Check the three filenames in Preview the order. The equal 09:04 times are ordered by input position, and the two matching original names produce different new names.','If the cameras used comparable clocks, check that box and choose Download photo ZIP. Open the ZIP and sort by name in the destination viewer.'],
  interpretation:'The archive contains the original JPEG bytes under new names. It does not synchronize cameras, infer time zones or remove the photos’ embedded metadata.'},
 {tool:'chronological-photo-copies',slug:'set-aside-jpegs-without-a-stored-capture-date',title:'Set aside JPEGs without a stored capture date',
  setupTitle:'Keep a dated copy without guessing a forwarded photo’s date',
  input:'Choose Try a missing date. Forwarded-photo.jpg has no stored camera capture date; Garden.jpg has 2026-11-18 10:15:00.',
  expected:'One planned copy named 0001_2026-11-18_10-15-00.jpg and one skipped file. The ZIP contains only Garden.jpg under its new name.',
  steps:['Read the reason next to Forwarded-photo.jpg in Why files were skipped. A file modified date is not substituted.','Keep your original forwarded photo separately. Check that only the dated photo should be downloaded, then open the ZIP and confirm it contains one file.'],
  interpretation:'Skipping affects only the new ZIP. The forwarded original stays unchanged, and the dated copy still has any metadata that was present.'},
];
