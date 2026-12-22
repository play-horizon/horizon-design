/**
 * Tests of when an overlay's content is created: none of the kit's overlays, nor the lists and
 * popovers of its fields, puts it in the page before it first opens, and `lazyMount={false}` does,
 * hidden.
 * @module
 */
import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import AlertDialog from '../components/alert-dialog/AlertDialog.svelte';
import ColorPicker from '../components/color-picker/ColorPicker.svelte';
import Combobox from '../components/combobox/Combobox.svelte';
import ContextMenu from '../components/context-menu/ContextMenu.svelte';
import DatePicker from '../components/date-picker/DatePicker.svelte';
import Dialog from '../components/dialog/Dialog.svelte';
import Drawer from '../components/drawer/Drawer.svelte';
import FloatingPanel from '../components/floating-panel/FloatingPanel.svelte';
import HoverCard from '../components/hover-card/HoverCard.svelte';
import HoverCardGroup from '../components/hover-card/HoverCardGroup.svelte';
import Menu from '../components/menu/Menu.svelte';
import Popover from '../components/popover/Popover.svelte';
import Select from '../components/select/Select.svelte';
import Sheet from '../components/sheet/Sheet.svelte';

const snippet = createRawSnippet(() => ({ render: () => '<span>Content</span>' }));
const items = [{ label: 'Rally', value: 'rally' }];
const labels = {
	trigger: 'Choose a colour',
	area: 'Area',
	areaRoleDescription: 'field',
	areaValue: () => 'Value',
	hue: 'Hue',
	hueValue: () => 'Value',
	alpha: 'Opacity',
	alphaValue: () => 'Value',
	hex: 'Hex',
	swatch: () => 'Swatch',
	formats: 'Values',
	format: () => 'Format',
	copy: () => 'Copy'
};
const translations = {
	trigger: () => 'Show days',
	content: 'Days',
	dayCell: () => 'Day',
	prevTrigger: () => 'Before',
	nextTrigger: () => 'After',
	viewTrigger: () => 'Change',
	contentRoleDescription: 'day chooser',
	tableRoleDescription: () => 'days',
	visibleRange: () => 'Range'
};

type More = { lazyMount?: boolean };

/** Each overlay's name, and what renders it closed. */
const overlays: [name: string, renderClosed: (more: More) => unknown][] = [
	[
		'AlertDialog',
		(more) =>
			render(AlertDialog, {
				title: 'Delete',
				cancelLabel: 'No',
				actionLabel: 'Yes',
				onAction: () => {},
				...more
			})
	],
	['ColorPicker', (more) => render(ColorPicker, { labels, ...more })],
	[
		'Combobox',
		(more) =>
			render(Combobox, {
				items,
				label: 'Mode',
				emptyText: 'None',
				translations: { triggerLabel: 'Open' },
				...more
			})
	],
	['ContextMenu', (more) => render(ContextMenu, { label: 'Scene', children: snippet, ...more })],
	[
		'DatePicker',
		(more) => render(DatePicker, { label: 'Day', placeholder: 'Pick a day', translations, ...more })
	],
	['Dialog', (more) => render(Dialog, { title: 'Paused', closeLabel: 'Close', ...more })],
	['Drawer', (more) => render(Drawer, { title: 'Filters', closeLabel: 'Close', ...more })],
	[
		'FloatingPanel',
		(more) => render(FloatingPanel, { title: 'Settings', closeLabel: 'Close', ...more })
	],
	['HoverCard', (more) => render(HoverCard, { trigger: snippet, ...more })],
	[
		'HoverCardGroup',
		(more) => render(HoverCardGroup, { children: snippet, card: snippet, ...more })
	],
	['Menu', (more) => render(Menu, { trigger: snippet, children: snippet, ...more })],
	['Popover', (more) => render(Popover, { title: 'Size', ...more })],
	['Select', (more) => render(Select, { items, label: 'Mode', ...more })],
	['Sheet', (more) => render(Sheet, { title: 'Menu', closeLabel: 'Close', ...more })]
];

const content = () => document.querySelector('[data-part=content]');

describe.each(overlays)('%s', (_name, renderClosed) => {
	it('creates its content as it first opens', async () => {
		vi.useFakeTimers();
		renderClosed({});
		await vi.runAllTimersAsync();
		expect(content()).toBeNull();
	});

	it('creates it with the page when lazyMount is false', async () => {
		vi.useFakeTimers();
		renderClosed({ lazyMount: false });
		await vi.runAllTimersAsync();
		expect(content()?.hasAttribute('hidden')).toBe(true);
	});
});
