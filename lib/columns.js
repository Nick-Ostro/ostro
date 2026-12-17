// Columns put blocks side by side, two or three of them, which stack on a phone. An issue keeps them as
// <div data-columns=""> around a <div data-column=""> for each column, with data-layout="…" when two columns aren't
// as wide as each other. Emails draw them as a table whose cells stack on small screens (lib/render-email.js), the
// website and the editor as a grid (app/globals.css).
export const COLUMN_LAYOUTS = {
	"1-1": [1, 1],
	"1-2": [1, 2],
	"2-1": [2, 1],
	"1-1-1": [1, 1, 1],
};
export const COLUMN_LAYOUT_LABELS = { "1-1": "Two equal", "1-2": "Narrow, wide", "2-1": "Wide, narrow", "1-1-1": "Three equal" };
export const DEFAULT_COLUMN_LAYOUT = "1-1";
export const MIN_COLUMNS = 2;
export const MAX_COLUMNS = 3;
// The email's width (lib/render-email.js) and the space between its columns.
export const EMAIL_WIDTH = 600;
export const EMAIL_COLUMN_GAP = 24;

export function readColumnLayout(value) {
	return Object.hasOwn(COLUMN_LAYOUTS, value) ? value : DEFAULT_COLUMN_LAYOUT;
}

// The columns' <div> attributes as the cleaner keeps them: the marker, and its layout unless it's two equal columns.
export function getColumnsAttributes(layout) {
	const name = readColumnLayout(layout);
	return name === DEFAULT_COLUMN_LAYOUT ? ' data-columns=""' : ` data-columns="" data-layout="${name}"`;
}

// Each column's share of the width: the layout's when it has as many columns as there are, else equal.
export function getColumnShares(layout, count) {
	const shares = COLUMN_LAYOUTS[readColumnLayout(layout)];
	const parts = shares.length === count ? shares : Array.from({ length: count }, () => 1);
	const total = parts.reduce((sum, part) => sum + part, 0);
	return parts.map((part) => part / total);
}

const DIV_TAG_PATTERN = /<(\/?)div\b([^>]*)>/gi;
const LAYOUT_PATTERN = /\sdata-layout="([^"]*)"/i;

// Each columns element of cleaned issue HTML, whose <div> tags all close, as render(layout, columns) draws it: columns
// is the HTML in each of its column <div>s, and what's between them goes. One with no column in it goes.
export function replaceColumns(html, render) {
	const source = String(html ?? "");
	if (!/data-columns/i.test(source)) return source;
	let result = "";
	let cursor = 0;
	// The columns element being read: where it starts, its layout, its columns so far and the one open.
	let current = null;
	let depth = 0;
	for (const tag of source.matchAll(DIV_TAG_PATTERN)) {
		const [whole, isEnd, attributes] = tag;
		if (!current) {
			if (isEnd || !/\sdata-columns=""/.test(` ${attributes}`)) continue;
			result += source.slice(cursor, tag.index);
			current = { layout: LAYOUT_PATTERN.exec(attributes)?.[1], columns: [], column: null };
			depth = 1;
			continue;
		}
		if (isEnd) {
			depth -= 1;
			if (depth === 1 && current.column) {
				current.columns.push(source.slice(current.column, tag.index));
				current.column = null;
			} else if (depth === 0) {
				result += current.columns.length > 0 ? render(readColumnLayout(current.layout), current.columns) : "";
				cursor = tag.index + whole.length;
				current = null;
			}
			continue;
		}
		depth += 1;
		if (depth === 2 && /\sdata-column=""/.test(` ${attributes}`)) current.column = tag.index + whole.length;
	}
	// One left open runs to the end.
	if (current) {
		if (current.column) current.columns.push(source.slice(current.column));
		return result + (current.columns.length > 0 ? render(readColumnLayout(current.layout), current.columns) : "");
	}
	return result + source.slice(cursor);
}

// Columns as an email draws them: a table, each column a cell as wide as its share, the gap split between the cells
// next to it, and the cells stacking at full width on a small screen (columnStyles). A picture as wide as its column or
// wider fills it, and as Outlook on Windows sizes pictures by their width attribute, it's given the column's width there.
export function getEmailColumnsHtml(layout, columns, gap) {
	const shares = getColumnShares(layout, columns.length);
	const half = EMAIL_COLUMN_GAP / 2;
	const last = columns.length - 1;
	const cells = columns.map((html, index) => {
		const percent = Math.round(shares[index] * 1000) / 10;
		const left = index === 0 ? 0 : half;
		const right = index === last ? 0 : half;
		const width = Math.floor(EMAIL_WIDTH * shares[index]) - left - right;
		const className = index === 0 ? EMAIL_COLUMN_CLASS : `${EMAIL_COLUMN_CLASS} ${EMAIL_COLUMN_NEXT_CLASS}`;
		return `<td class="${className}" width="${percent}%" valign="top" style="width:${percent}%;vertical-align:top;padding:0 ${right}px 0 ${left}px;">${fitImages(html, width)}</td>`;
	});
	return `<table role="presentation" class="${EMAIL_COLUMNS_CLASS}" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 ${gap}px;"><tr>${cells.join("")}</tr></table>`;
}

export const EMAIL_COLUMNS_CLASS = "email-columns";
export const EMAIL_COLUMN_CLASS = "email-column";
export const EMAIL_COLUMN_NEXT_CLASS = "email-column-next";

// The stylesheet columns need in an email's <head>: the first block in a column without a top margin, so the columns
// line up, and below the email's width, the cells one under another, a gap above each but the first.
export function columnStyles(gap) {
	return `.body .${EMAIL_COLUMN_CLASS} > :first-child, .body .${EMAIL_COLUMN_CLASS} > :first-child img { margin-top: 0 !important; }
.body .${EMAIL_COLUMN_CLASS} > :last-child { margin-bottom: 0 !important; }
@media screen and (max-width: ${EMAIL_WIDTH + 40}px) {
.body .${EMAIL_COLUMN_CLASS} { display: block !important; width: 100% !important; padding: 0 !important; }
.body .${EMAIL_COLUMN_NEXT_CLASS} { padding-top: ${gap}px !important; }
}`;
}

function fitImages(html, width) {
	return html.replace(/<img\b[^>]*>/gi, (tag) => {
		const given = /\swidth="(\d+)"/.exec(tag);
		if (!given || Number(given[1]) < width) return tag;
		const height = /\sheight="(\d+)"/.exec(tag);
		const scaled = tag.replace(given[0], ` width="${width}"`).replace("max-width:100%;", "width:100%;max-width:100%;");
		return height ? scaled.replace(height[0], ` height="${Math.round((Number(height[1]) * width) / Number(given[1]))}"`) : scaled;
	});
}
