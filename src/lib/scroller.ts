// The app scrolls inside one box (#scroller in the layout), not the whole
// page, so the tab bar under it can never drift on an iPhone (Kim, 19 Dec
// 2026). Anything that needs to scroll the page uses this.
export function scroller(): HTMLElement {
	return (document.getElementById('scroller') ?? document.scrollingElement ?? document.documentElement) as HTMLElement;
}
