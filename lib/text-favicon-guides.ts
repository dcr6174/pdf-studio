export const textFaviconTool = {
 slug:'text-favicon', title:'Letter & Emoji Favicon', category:'Design',
 description:'Design a browser-tab icon from initials or an emoji, then save PNG icons and a four-size ICO without uploads.'
} as const;
export const textFaviconGuides = [
 {slug:'give-an-internal-dashboard-a-tab-icon',title:'Give an internal dashboard a two-letter tab icon',glyph:'QA',ink:'#ffffff',back:'#173554',shape:'square',expect:'Expect a navy square with centered white QA lettering. The ICO has 16, 32, 48 and 256 px images; the exported 32 px PNG has an opaque navy corner.',advice:'Check QA at 16 px in the preview first. Put favicon.ico at the web root or point a rel="icon" link at the downloaded path. Reopen the dashboard after changing the URL if a browser is still showing the old tab icon.'},
 {slug:'brand-a-weekend-event-with-an-emoji',title:'Make a rounded emoji favicon for a weekend event',glyph:'⭐',ink:'#ffffff',back:'#4b206f',shape:'rounded',expect:'Expect one centered star on a rounded purple tile. The 32 px PNG has transparent corner pixels and a solid purple backdrop away from the center.',advice:'The star artwork may differ between devices. Review the downloaded icon on a dark and a light tab strip. Host the PNG and point a rel="icon" link at it with type="image/png". Keep the ICO if you also want a multi-size fallback.'},
] as const;
