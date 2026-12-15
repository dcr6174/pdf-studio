# PDF Studio brand and link previews

Use the current P. mark in `public/brand/pdf-studio-mark-v11.svg`. The v9 lockups contain the approved wordmark paths. Use the light variant on light surfaces. Keep the path data unchanged. The web manifest and touch icons use the v10 PNGs. The root favicons mirror the v10 SVG and v11 ICO.

## Generating share images

Run `npm run generate:cards` for the home, tool and guide images. Development and production builds generate them automatically. The output in `public/social/` is disposable. Commit the generator and its inputs.

- Keep titles and branding above the bottom 150 pixels so a link caption can overlay the image.
- Update `lib/social-card.ts` and the legacy path in `public/_redirects` together when changing artwork. Give revised brand files new names. Existing image URLs can remain cached.
- Check the rendered tags and image dimensions on the homepage, a PDF tool and a guide.
