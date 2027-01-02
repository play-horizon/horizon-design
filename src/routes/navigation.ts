/**
 * The docs site's navigation: every component page, grouped as in the sidebar, in the order the
 * navigation slide uses (a page further down slides in forward). `kit` says which entry point
 * exports the group: `horizon-design` or `horizon-design/editor`.
 * @module
 */

/** One component page. */
export interface NavigationItem {
	id: string;
	label: string;
}

/** A sidebar group of component pages. */
export interface NavigationGroup {
	group: string;
	kit: 'general' | 'editor';
	items: NavigationItem[];
}

/** The sidebar, group by group. */
export const navigationGroups: NavigationGroup[] = [
	{
		group: 'Actions',
		kit: 'general',
		items: [
			{ id: 'action-bar', label: 'Action Bar' },
			{ id: 'button', label: 'Button' },
			{ id: 'button-group', label: 'Button Group' },
			{ id: 'clipboard', label: 'Clipboard' },
			{ id: 'icon-button', label: 'Icon Button' },
			{ id: 'icon-toggle', label: 'Icon Toggle' },
			{ id: 'segment-group', label: 'Segment Group' },
			{ id: 'swap', label: 'Swap' },
			{ id: 'toggle', label: 'Toggle' },
			{ id: 'toggle-group', label: 'Toggle Group' },
			{ id: 'toolbar', label: 'Toolbar' },
			{ id: 'vote-buttons', label: 'Vote Buttons' }
		]
	},
	{
		group: 'Forms',
		kit: 'general',
		items: [
			{ id: 'angle-slider', label: 'Angle Slider' },
			{ id: 'calendar', label: 'Calendar' },
			{ id: 'checkbox', label: 'Checkbox' },
			{ id: 'color-picker', label: 'Color Picker' },
			{ id: 'combobox', label: 'Combobox' },
			{ id: 'date-picker', label: 'Date Picker' },
			{ id: 'editable', label: 'Editable' },
			{ id: 'faceted-search', label: 'Faceted Search' },
			{ id: 'field', label: 'Field' },
			{ id: 'file-upload', label: 'File Upload' },
			{ id: 'hint', label: 'Hint' },
			{ id: 'image-cropper', label: 'Image Cropper' },
			{ id: 'input', label: 'Input' },
			{ id: 'input-group', label: 'Input Group' },
			{ id: 'listbox', label: 'Listbox' },
			{ id: 'native-select', label: 'Native Select' },
			{ id: 'number-input', label: 'Number Input' },
			{ id: 'pin-input', label: 'Pin Input' },
			{ id: 'radio-group', label: 'Radio Group' },
			{ id: 'rating-group', label: 'Rating Group' },
			{ id: 'select', label: 'Select' },
			{ id: 'signature-pad', label: 'Signature Pad' },
			{ id: 'slider', label: 'Slider' },
			{ id: 'switch', label: 'Switch' },
			{ id: 'tag-picker', label: 'Tag Picker' },
			{ id: 'textarea', label: 'Textarea' }
		]
	},
	{
		group: 'Display',
		kit: 'general',
		items: [
			{ id: 'announcement', label: 'Announcement' },
			{ id: 'aspect-ratio', label: 'Aspect Ratio' },
			{ id: 'asset-card', label: 'Asset Card' },
			{ id: 'avatar', label: 'Avatar' },
			{ id: 'avatar-stack', label: 'Avatar Stack' },
			{ id: 'badge', label: 'Badge' },
			{ id: 'card', label: 'Card' },
			{ id: 'carousel', label: 'Carousel' },
			{ id: 'data-list', label: 'Data List' },
			{ id: 'frame', label: 'Frame' },
			{ id: 'game-card', label: 'Game Card' },
			{ id: 'game-hero', label: 'Game Hero' },
			{ id: 'item', label: 'Item' },
			{ id: 'kbd', label: 'Kbd' },
			{ id: 'marquee', label: 'Marquee' },
			{ id: 'player-count', label: 'Player Count' },
			{ id: 'prose', label: 'Prose' },
			{ id: 'qr-code', label: 'QR Code' },
			{ id: 'scroll-area', label: 'Scroll Area' },
			{ id: 'separator', label: 'Separator' },
			{ id: 'shelf', label: 'Shelf' },
			{ id: 'status', label: 'Status' },
			{ id: 'table', label: 'Table' },
			{ id: 'theme-switch', label: 'Theme Switch' },
			{ id: 'thumb-card', label: 'Thumb Card' },
			{ id: 'timer', label: 'Timer' }
		]
	},
	{
		group: 'Feedback',
		kit: 'general',
		items: [
			{ id: 'alert', label: 'Alert' },
			{ id: 'circular-progress', label: 'Circular Progress' },
			{ id: 'notification-center', label: 'Notification Center' },
			{ id: 'progress', label: 'Progress' },
			{ id: 'skeleton', label: 'Skeleton' },
			{ id: 'spinner', label: 'Spinner' },
			{ id: 'toast', label: 'Toast' }
		]
	},
	{
		group: 'Navigation',
		kit: 'general',
		items: [
			{ id: 'accordion', label: 'Accordion' },
			{ id: 'bottom-navigation', label: 'Bottom Navigation' },
			{ id: 'breadcrumb', label: 'Breadcrumb' },
			{ id: 'collapsible', label: 'Collapsible' },
			{ id: 'command-palette', label: 'Command Palette' },
			{ id: 'link-overlay', label: 'Link Overlay' },
			{ id: 'nav-link', label: 'Nav Link' },
			{ id: 'pagination', label: 'Pagination' },
			{ id: 'sidebar', label: 'Sidebar' },
			{ id: 'skip-nav', label: 'Skip Nav' },
			{ id: 'steps', label: 'Steps' },
			{ id: 'top-navigation', label: 'Top Navigation' }
		]
	},
	{
		group: 'Overlays',
		kit: 'general',
		items: [
			{ id: 'alert-dialog', label: 'Alert Dialog' },
			{ id: 'context-menu', label: 'Context Menu' },
			{ id: 'dialog', label: 'Dialog' },
			{ id: 'drawer', label: 'Drawer' },
			{ id: 'floating-panel', label: 'Floating Panel' },
			{ id: 'hover-card', label: 'Hover Card' },
			{ id: 'menu', label: 'Menu' },
			{ id: 'popover', label: 'Popover' },
			{ id: 'scrim', label: 'Scrim' },
			{ id: 'sheet', label: 'Sheet' },
			{ id: 'tooltip', label: 'Tooltip' },
			{ id: 'tour', label: 'Tour' }
		]
	},
	{
		group: 'Layout',
		kit: 'general',
		items: [
			{ id: 'float', label: 'Float' },
			{ id: 'splitter', label: 'Splitter' },
			{ id: 'virtual-list', label: 'Virtual List' },
			{ id: 'virtual-tree', label: 'Virtual Tree' }
		]
	},
	{
		group: 'Editor',
		kit: 'editor',
		items: [
			{ id: 'asset-preview', label: 'Asset Preview' },
			{ id: 'console-panel', label: 'Console Panel' },
			{ id: 'curve-editor', label: 'Curve Editor' },
			{ id: 'file-tree', label: 'File Tree' },
			{ id: 'gradient-editor', label: 'Gradient Editor' },
			{ id: 'hierarchy-view', label: 'Hierarchy View' },
			{ id: 'horizon-layout', label: 'Horizon Layout' },
			{ id: 'inspector-panel', label: 'Inspector Panel' },
			{ id: 'property-grid', label: 'Property Grid' },
			{ id: 'thumbnail-grid', label: 'Thumbnail Grid' },
			{ id: 'timeline', label: 'Timeline' },
			{ id: 'vector3-input', label: 'Vector3 Input' }
		]
	}
];

/** Every component page in sidebar order, the foundations page (`''`) first. */
export const pageOrder: string[] = [
	'',
	...navigationGroups.flatMap((g) => g.items.map((i) => i.id))
];
