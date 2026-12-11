export const wrapIslandsSpriteGuides=[
  {
    "tool": "png-wrap-offset",
    "slug": "bring-the-right-tile-edge-inside-the-image",
    "title": "Bring the right edge of a repeat tile into view",
    "input": "Open seam-bars.png. Set Horizontal offset to 1 and Vertical offset to 0, then select Wrap pixels.",
    "sampleAsset": "/samples/wrap-islands/seam-bars.png",
    "sampleLabel": "Download the seam bars PNG",
    "expected": "The three pixels change from red, green, blue to blue, red, green. The dimensions stay 3 × 1.",
    "interpretation": "The old wrap boundary is between blue and red inside the new image. This moves the seam for review; it does not smooth the join."
  },
  {
    "tool": "png-wrap-offset",
    "slug": "move-a-marker-upward-across-a-texture-boundary",
    "title": "Move a marker upward through a wrap boundary",
    "input": "Open upward-marker.png. Set Horizontal offset to 0 and Vertical offset to −1, then select Wrap pixels.",
    "sampleAsset": "/samples/wrap-islands/upward-marker.png",
    "sampleLabel": "Download the upward marker PNG",
    "expected": "The top row is now blue and transparent; the bottom row is red and green. The dimensions stay 2 × 2.",
    "interpretation": "A negative offset moves up. Pixels leaving the top are brought back at the bottom rather than trimmed."
  },
  {
    "tool": "png-alpha-islands",
    "slug": "count-two-decals-that-meet-at-a-corner",
    "title": "Count two decals that only meet at a corner",
    "input": "Open diagonal-decals.png. Set Minimum alpha to 255, then select Find islands.",
    "sampleAsset": "/samples/wrap-islands/diagonal-decals.png",
    "sampleLabel": "Download the diagonal decals PNG",
    "expected": "The report has two one-pixel islands at (0, 0) and (1, 1). Both bounding boxes are 1 × 1.",
    "interpretation": "Corner-only contacts do not connect pixels. Use the bounds to locate the objects, not as automatically cropped sprites."
  },
  {
    "tool": "png-alpha-islands",
    "slug": "ignore-a-faint-connector-between-logo-parts",
    "title": "Ignore a faint connector between two marks",
    "input": "Open faint-bridge.png. Set Minimum alpha to 101, then select Find islands.",
    "sampleAsset": "/samples/wrap-islands/faint-bridge.png",
    "sampleLabel": "Download the faint bridge PNG",
    "expected": "The report has two covered pixels and two islands. Their left edges are 0 and 2.",
    "interpretation": "An alpha-100 bridge is excluded. Lowering the threshold to 100 would include the bridge and yield one island."
  },
  {
    "tool": "css-sprite-strip-animator",
    "slug": "animate-four-frames-of-a-pixel-walk",
    "title": "Animate four frames of a pixel walk",
    "input": "32 24 4 800",
    "expected": ".sprite-strip {\n  width: 32px;\n  height: 24px;\n  background-repeat: no-repeat;\n  background-size: 128px 24px;\n  background-position: 0 0;\n  animation: sprite-strip-play 800ms steps(4, jump-none) infinite;\n}\n@keyframes sprite-strip-play {\n  to { background-position: -96px 0; }\n}\n@media (prefers-reduced-motion: reduce) {\n  .sprite-strip { animation: none; }\n}",
    "steps": [
      "Enter 32 px width, 24 px height, 4 frames and 800 ms. Build sprite CSS.",
      "Set background-image to your unpadded 128 × 24 px strip on the element using sprite-strip. Each pose remains visible for 200 ms."
    ],
    "interpretation": "A 96 px final offset points at frame 4 without reaching an empty fifth frame. The reduced-motion rule holds the first pose."
  },
  {
    "tool": "css-sprite-strip-animator",
    "slug": "build-a-two-frame-indicator-with-a-still-fallback",
    "title": "Build a two-frame indicator with a still fallback",
    "input": "20 16 2 400",
    "expected": ".sprite-strip {\n  width: 20px;\n  height: 16px;\n  background-repeat: no-repeat;\n  background-size: 40px 16px;\n  background-position: 0 0;\n  animation: sprite-strip-play 400ms steps(2, jump-none) infinite;\n}\n@keyframes sprite-strip-play {\n  to { background-position: -20px 0; }\n}\n@media (prefers-reduced-motion: reduce) {\n  .sprite-strip { animation: none; }\n}",
    "steps": [
      "Enter 20 px width, 16 px height, 2 frames and 400 ms. Build sprite CSS.",
      "Set background-image to the unpadded 40 × 16 px strip; keep a text label if the indication has meaning."
    ],
    "interpretation": "The first frame lasts 200 ms, then the strip jumps 20 px for the second frame. Reduced-motion viewers get the first frame, so use a meaningful still."
  }
];
