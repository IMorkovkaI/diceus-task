# Underwriting workspace design

The Dashboard reference is 1920 × 1384 px. The Account reference is 1920 × 3855 px. Both use the same welcome bar and horizontal navigation. The screenshots supply the desktop layout. The smaller layouts preserve the reading order and keep each table independently scrollable.

## Layout and spacing

At the reference width, the content occupies roughly 1656 px. The welcome bar is 96 px tall. The navigation pills are 48 px high. The Dashboard gives most of its first row to the Work Queue. Portfolio goals occupy the middle column, with Quick actions and Market intelligence stacked on the right. My accounts spans the full width below. Account details follow the order of the reference, with a policy strip, a status and compliance row, Winnability, communication, and the final policies table.

Use 16 px between related cards. Allow roughly 24 px inside the larger cards, and tighten the padding on small screens. Keep titles close to their own controls. Large gaps separate sections with different purposes.

## Typography and colors

The source SVGs contain letter outlines. Manrope is the local typeface used to reproduce their proportions. Body copy uses regular weight. Headings and controls use medium or semibold. Numbers, dates, and monetary values stay on one line where possible.

| Use | Color |
| --- | --- |
| Canvas | `#121622` |
| Panel | `#1e2233` |
| Nested panel | `#252a3d` |
| Border | `#313b54` |
| Primary text | `#e5e7eb` |
| Secondary text | `#a8b2c7` |
| Blue chart marks, dots and outlines | `#3b82f6` |
| Filled buttons with white labels | `#2f71dd` (hover `#2866c8`) |
| Text links on dark panels | `#659bff` |
| Positive, caution, adverse | `#3bb979`, `#fdd261`, `#b93b3b` |

White button labels have a contrast ratio of 4.64:1 against their blue fill. Blue links on the raised panel reach 5.20:1. The green loss-ratio badge uses a darker fill (`#278150`) to keep its white number legible. [WCAG contrast criterion](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

## Components and shape

Outer cards use a 24 px radius and a one-pixel border. Navigation, quick actions, status tags, and filters use pill shapes. Table headers sit on a raised surface. Rows pair color with text for status, appetite, and loss ratio. Progress indicators and charts keep their numeric labels. The Maritime emblem comes from the embedded image in the Account SVG.

## Responsiveness and interaction

Start with a single column. Introduce columns when each card can fit its contents. Keep wide data tables, the policy strip, and the navigation rail locally scrollable. Keep action labels readable on a phone.

On wide desktops, the Work Queue, My accounts and Policies tables use column proportions measured from the reference headers. Native table layout gives longer account names and policy numbers room when the records change.

Use native buttons, links, inputs, and dialogs. Show a visible focus ring, give icon controls names, and support Escape in transient surfaces. Selected queue tabs and navigation destinations expose their state to assistive technology. Keep loading, failed requests, validation errors, and empty results inside the section affected by the change.
