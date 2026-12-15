export const jpegExifGuides = [
  {
    tool:'image-file-check', slug:'check-jpeg-for-gps-before-sharing',
    title:'Check a JPEG for GPS metadata before sharing',
    input:'A synthetic camera image with a GPS directory and a capture-time tag.',
    sampleLabel:'Download sample JPEG',
    sampleAsset:'/samples/exif-camera-sample-v1.jpg',
    expected:'"gpsDirectory": "present"',
    interpretation:'The sample reports a GPS directory and a capture-time tag. Its report omits coordinates, but the original JPEG still contains them. For a public copy, remove metadata in a separate tool and check that exported JPEG again. This result does not inspect XMP values, thumbnails, or pixel content.',
  },
  {
    tool:'image-file-check', slug:'check-a-jpeg-postcards-orientation-tag',
    title:'Check whether a JPEG postcard asks the viewer to rotate it',
    input:'A synthetic postcard saved with EXIF orientation 1 and no GPS directory.',
    sampleLabel:'Download sample JPEG',
    sampleAsset:'/samples/exif-postcard-sample-v1.jpg',
    expected:'"orientation": 1',
    interpretation:'Orientation 1 means its EXIF tag does not ask a viewer to rotate or mirror it. If another JPEG shows 6, its tag instead asks for a quarter-turn clockwise. This is a check of the label, not a check that the pixels themselves look upright. No GPS directory in the inspected EXIF header is not proof of location privacy.',
  },
];
