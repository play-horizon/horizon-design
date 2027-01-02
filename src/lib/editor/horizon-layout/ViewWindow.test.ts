/**
 * Tests of `ViewWindow`, in a document other than the page's (an iframe's, as a window's of the
 * layout is): each overlay opened inside the view opens in that document and none in the page's, which
 * it doesn't darken, a tooltip shows there, each keeps clear of the edges reserved there, and a list
 * draws its highlight for the keys pressed there. The focus a panel takes there depends on the layout,
 * which jsdom lacks: `HorizonLayout.browser.ts` tests it.
 * @module
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, tick, unmount } from 'svelte';
import { fireEvent, waitFor, within } from '@testing-library/svelte';
import { pageScrim } from '#lib/components/scrim/index.js';
import { theme } from '#lib/theme.svelte.js';
import { tooltipOpenDelay } from '../../../test/tooltip';
import ViewFixture from './ViewWindow.test.svelte';

/** Longer than the pointer rests on a trigger before a hover card, the slowest to open, does. */
const hoverCardOpenDelay = 1000;

let frame: HTMLIFrameElement;
let view: ReturnType<typeof mount>;

/** The document the view is in. */
function own(): Document {
	const { contentDocument } = frame;
	if (!contentDocument) throw new Error('The frame has no document');
	return contentDocument;
}

const inView = () => within(own().body);

beforeEach(async () => {
	frame = document.body.appendChild(document.createElement('iframe'));
	// A browser has it in every window; `src/test/setup.ts` gives it to the page's alone.
	const { defaultView } = own();
	if (defaultView) {
		defaultView.Element.prototype.checkVisibility = Element.prototype.checkVisibility;
		Object.assign(defaultView, { ResizeObserver });
	}
	view = mount(ViewFixture, { target: own().body });
	await tick();
});

afterEach(async () => {
	await unmount(view);
	frame.remove();
	vi.restoreAllMocks();
});

describe('ViewWindow', () => {
	it.each([
		['a menu', 'button', 'Add', 'menu'],
		['a select', 'combobox', 'Mode', 'listbox'],
		['a combobox', 'button', 'Show games', 'listbox'],
		['a dialog', 'button', 'Rename', 'dialog'],
		['a drawer', 'button', 'Filter', 'dialog'],
		['a popover', 'button', 'Share', 'dialog']
	])("opens %s in the view's document", async (_name, triggerRole, name, contentRole) => {
		await fireEvent.click(inView().getByRole(triggerRole, { name }));
		const content = await waitFor(() => inView().getByRole(contentRole));
		expect(content.ownerDocument).toBe(own());
		expect(within(document.body).queryByRole(contentRole)).toBeNull();
		// What darkens that window leaves the page as it is.
		expect(pageScrim.isShown).toBe(false);
	});

	it("opens a context menu in the view's document", async () => {
		await fireEvent.contextMenu(inView().getByRole('group', { name: 'Object' }));
		const menu = await waitFor(() => inView().getByRole('menu'));
		expect(menu.ownerDocument).toBe(own());
	});

	it("blocks the browser's context menu there while the page does", async () => {
		const opened = () => {
			const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
			own().body.dispatchEvent(event);
			return !event.defaultPrevented;
		};
		expect(opened()).toBe(true);
		const stop = theme.initialize({ blockContextMenu: true });
		expect(opened()).toBe(false);
		stop();
		expect(opened()).toBe(true);
	});

	it('shows a tooltip there', async () => {
		vi.useFakeTimers();
		const button = inView().getByRole('button', { name: 'Star' });
		await fireEvent.pointerMove(button);
		await vi.advanceTimersByTimeAsync(tooltipOpenDelay);
		const id = button.getAttribute('aria-describedby');
		expect(id && own().getElementById(id)?.textContent?.trim()).toBe('Star');
	});

	it.each([
		['a menu', 'button', 'Add', 'click'],
		['a select', 'combobox', 'Mode', 'click'],
		['a combobox', 'button', 'Show games', 'click'],
		['a popover', 'button', 'Share', 'click'],
		['a context menu', 'group', 'Object', 'contextMenu'],
		['a colour picker', 'button', /Choose a colour/, 'click'],
		['a date picker', 'button', 'Show days', 'click'],
		['a tooltip', 'button', 'Star', 'pointerMove'],
		["a sidebar item's tooltip", 'button', 'Home', 'pointerMove'],
		['a hover card', 'button', 'Studio', 'pointerEnter'],
		['the hover card of a group', 'button', 'Rally', 'pointerEnter']
	] as const)('keeps %s clear of the edges reserved there', async (_name, role, name, how) => {
		vi.useFakeTimers();
		// The kit reads the reserved edges with the page's `getComputedStyle`, Ark its own with that of
		// the window it places in: the element asked about tells whose edges they are.
		const styleOf = vi.spyOn(window, 'getComputedStyle');
		const trigger = inView().getByRole(role, { name });
		await fireEvent[how](trigger, { pointerType: 'mouse' });
		await vi.advanceTimersByTimeAsync(hoverCardOpenDelay);
		const asked = styleOf.mock.calls.map(([element]) => element);
		// Compared here: a matcher that fails on an element prints its whole document.
		expect(asked.includes(own().documentElement)).toBe(true);
		expect(asked.includes(document.documentElement)).toBe(false);
	});

	it('tells the keys from the pointer by what happens there', async () => {
		await fireEvent.click(inView().getByRole('button', { name: 'Add' }));
		const menu = await waitFor(() => inView().getByRole('menu'));
		await fireEvent.pointerDown(own().body);
		expect(menu.hasAttribute('data-keyboard-modality')).toBe(false);
		await fireEvent.keyDown(document.body, { key: 'ArrowDown' });
		expect(menu.hasAttribute('data-keyboard-modality')).toBe(false);
		await fireEvent.keyDown(own().body, { key: 'ArrowDown' });
		expect(menu.hasAttribute('data-keyboard-modality')).toBe(true);
	});
});
