export const alphaEdgeStripeGuides=[
  {
    "tool": "png-edge-extrude",
    "slug": "add-duplicate-color-gutters-to-a-texture-tile",
    "title": "Add duplicate edge pixels before packing a texture tile",
    "input": "Open color-tile.png. Set Gutter width to 1 px, then select Extend edges.",
    "sampleAsset": "/samples/alpha-and-edge/color-tile.png",
    "sampleLabel": "Download the four-color test tile",
    "expected": "A 2 × 2 source becomes 4 × 4. The original colors occupy the middle 2 × 2, and each corner color fills a 2 × 2 block.",
    "interpretation": "Point the atlas at the original center rectangle, offset 1 px from top left. The gutter lets a texture sampler see the same edge colors outside the rectangle, but does not pack an atlas or guarantee clean mipmaps."
  },
  {
    "tool": "png-edge-extrude",
    "slug": "check-transparent-edge-duplication-on-a-badge",
    "title": "Check how a translucent badge edge behaves in a wider frame",
    "input": "Open faded-badge-edge.png. Set Gutter width to 2 px, then select Extend edges.",
    "sampleAsset": "/samples/alpha-and-edge/faded-badge-edge.png",
    "sampleLabel": "Download the translucent test edge",
    "expected": "A 1 × 2 source becomes 5 × 6. The first three rows have alpha 128; the last three rows are transparent.",
    "interpretation": "A copied transparent edge is still transparent. It does not inherit a nearby opaque color. Trim blank margins first if you don't want to extend them."
  },
  {
    "tool": "png-alpha-threshold",
    "slug": "make-a-binary-mask-from-a-soft-edged-sprite",
    "title": "Make a sprite for an engine that only accepts hard transparency",
    "input": "Open alpha-sprite-ramp.png. Set Alpha threshold to 128, then select Make binary alpha.",
    "sampleAsset": "/samples/alpha-and-edge/alpha-sprite-ramp.png",
    "sampleLabel": "Download the four-step opacity ramp",
    "expected": "The alpha values 0, 127, 128 and 255 become 0, 0, 255 and 255. The canvas stays 4 × 1.",
    "interpretation": "Equality is included. This drops soft edges instead of dithering; inspect the sprite at the final size before importing it."
  },
  {
    "tool": "png-alpha-threshold",
    "slug": "isolate-only-fully-opaque-pixels-in-an-overlay",
    "title": "Isolate fully opaque artwork from a translucent UI overlay",
    "input": "Open opacity-proof.png. Set Alpha threshold to 255, then select Make binary alpha.",
    "sampleAsset": "/samples/alpha-and-edge/opacity-proof.png",
    "sampleLabel": "Download the high-opacity proof",
    "expected": "The alpha values 254, 255 and 32 become 0, 255 and 0. Only the center pixel remains visible, with its original green color.",
    "interpretation": "The test uses visibility, not brightness. Even a bright red mark disappears if it has alpha below 255. Keep the original if you still need the faint pixels."
  },
  {
    "tool": "css-stripe-pattern",
    "slug": "make-a-narrow-diagonal-accent-stripe-for-a-web-banner",
    "title": "Make a narrow diagonal accent stripe for a web banner",
    "input": "45 #f7e2ff 12 #7135a6 4",
    "expected": "background-image: repeating-linear-gradient(45deg, #f7e2ff 0px 12px, #7135a6 12px 16px);",
    "steps": [
      "Set Gradient angle to 45 and the first color to #f7e2ff with width 12. Set the second color to #7135a6 with width 4.",
      "Build the stripes and copy the declaration into the banner’s decorative strip class."
    ],
    "interpretation": "Light occupies three quarters of a 16 px cycle along the gradient axis. Use this for a decorative strip, not behind small text."
  },
  {
    "tool": "css-stripe-pattern",
    "slug": "build-equal-horizontal-rules-for-a-valid-css-proof",
    "title": "Build a horizontal two-tone background for a swatch proof",
    "input": "180 #0b1020 8 #cad3ea 8",
    "expected": "background-image: repeating-linear-gradient(180deg, #0b1020 0px 8px, #cad3ea 8px 16px);",
    "steps": [
      "Set Gradient angle to 180, enter #0b1020 and #cad3ea in the color fields, with 8 in both width fields.",
      "Apply the export to a short empty div with height 32 px. Four bands appear: dark, light, dark, light."
    ],
    "interpretation": "At 180 degrees the gradient runs down the element, so the bands lie horizontally. Zoom can change how the CSS pixel edge maps onto physical screen pixels."
  }
];
