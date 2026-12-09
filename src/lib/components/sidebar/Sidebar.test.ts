/**
 * Tests of `Sidebar`, `SidebarSection` and `SidebarItem`: the navigation landmark named by
 * `label`, holding the footer's entries too and not the header, the section named by its label,
 * links and buttons with `aria-current`, and the collapsed sidebar keeping its names and showing
 * each item's text as its tooltip, one tooltip moving from item to item, finding an item by the id
 * the app gives it, and closing when the item it is on goes. The tooltip mounts only once the
 * pointer rests on an item of the collapsed sidebar, never while it is expanded.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import type { ComponentProps } from 'svelte';
import { fireEvent, render, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import Sidebar from './Sidebar.svelte';
import SidebarItem from './SidebarItem.svelte';
import SidebarFixture from './Sidebar.test.svelte';
import { tooltipOpenDelay } from '../../../test/tooltip';

describe('Sidebar', () => {
	it('names its section and marks the current link', () => {
		const { getByRole } = render(SidebarFixture);
		expect(getByRole('navigation', { name: 'Main' })).toBeTruthy();
		expect(getByRole('group', { name: 'General' })).toBeTruthy();
		const home = getByRole('link', { name: 'Home 12' });
		expect(home.getAttribute('href')).toBe('/home');
		expect(home.getAttribute('aria-current')).toBe('page');
		const button = getByRole('button', { name: 'New game' });
		expect(button.getAttribute('type')).toBe('button');
		expect(button.hasAttribute('aria-current')).toBe(false);
	});

	it("holds the footer's entries in the navigation landmark, and not the header", () => {
		const { getByRole } = render(SidebarFixture);
		const navigation = within(getByRole('navigation', { name: 'Main' }));
		expect(navigation.getByRole('link', { name: 'Settings' })).toBeTruthy();
		expect(navigation.getByRole('link', { name: 'Home 12' })).toBeTruthy();
		expect(navigation.queryByText('Brand')).toBeNull();
		expect(within(getByRole('complementary')).getByText('Brand')).toBeTruthy();
	});

	it('keeps every name when collapsed, with the count hidden and the header told', () => {
		const { getByRole } = render(SidebarFixture, { collapsed: true });
		const sidebar = getByRole('complementary');
		expect(sidebar.getAttribute('data-collapsed')).toBe('true');
		expect(getByRole('group', { name: 'General' })).toBeTruthy();
		// The name is the label alone, the text of the tooltip: the count isn't shown.
		expect(getByRole('link', { name: 'Home' })).toBeTruthy();
		expect(within(sidebar).queryByText('12')).toBeNull();
		expect(within(sidebar).getByText('B')).toBeTruthy();
	});

	it("shows an item's text as its tooltip only while collapsed", async () => {
		const user = userEvent.setup();
		const collapsed = render(SidebarFixture, { collapsed: true });
		await user.tab();
		const collapsedHome = collapsed.getByRole('link', { name: 'Home' });
		expect(document.activeElement).toBe(collapsedHome);
		await waitFor(() => {
			const id = collapsedHome.getAttribute('aria-describedby');
			expect(id && document.getElementById(id)?.textContent?.trim()).toBe('Home');
		});
		collapsed.unmount();

		const expanded = render(SidebarFixture);
		await user.tab();
		const home = expanded.getByRole('link', { name: 'Home 12' });
		expect(document.activeElement).toBe(home);
		// Ark opens a tooltip on focus at once: the expanded item's stays closed.
		expect(home.hasAttribute('aria-describedby')).toBe(false);
		expect(expanded.queryByRole('tooltip', { hidden: true })).toBeNull();
	});

	it('mounts its tooltip once the pointer rests on an item, only while collapsed', async () => {
		vi.useFakeTimers();
		const content = () => document.querySelector('[data-scope=tooltip][data-part=content]');
		const expanded = render(SidebarFixture);
		await fireEvent.pointerEnter(expanded.getByRole('link', { name: 'Home 12' }), {
			pointerType: 'mouse'
		});
		await vi.advanceTimersByTimeAsync(tooltipOpenDelay);
		expect(content()).toBeNull();
		expanded.unmount();

		const collapsed = render(SidebarFixture, { collapsed: true });
		await fireEvent.pointerEnter(collapsed.getByRole('link', { name: 'Home' }), {
			pointerType: 'mouse'
		});
		await vi.advanceTimersByTimeAsync(tooltipOpenDelay);
		expect(content()?.textContent?.trim()).toBe('Home');
		expect(content()?.getAttribute('data-state')).toBe('open');
	});

	it('moves its one tooltip from item to item as the focus does, describing that one alone', async () => {
		vi.useFakeTimers();
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const { getByRole } = render(SidebarFixture, { collapsed: true });
		const home = getByRole('link', { name: 'Home' });
		const newGame = getByRole('button', { name: 'New game' });
		await user.tab();
		await user.tab();
		expect(document.activeElement).toBe(newGame);
		await vi.advanceTimersByTimeAsync(0);
		const id = newGame.getAttribute('aria-describedby');
		expect(id && document.getElementById(id)?.textContent?.trim()).toBe('New game');
		expect(home.hasAttribute('aria-describedby')).toBe(false);
		expect(document.querySelectorAll('[data-slot="tooltip-content"]')).toHaveLength(1);
	});

	it('closes its tooltip when the item it is on goes', async () => {
		vi.useFakeTimers();
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const { getByRole, rerender } = render(SidebarFixture, { collapsed: true });
		await user.hover(getByRole('button', { name: 'New game' }));
		await vi.advanceTimersByTimeAsync(tooltipOpenDelay);
		expect(getByRole('tooltip').textContent?.trim()).toBe('New game');
		await rerender({ collapsed: true, newGame: false });
		await vi.runAllTimersAsync();
		expect(document.querySelector('[data-slot="tooltip-content"]')).toBeNull();
	});

	it('finds an item by the id the app gives it, closing its tooltip when the page scrolls', async () => {
		vi.useFakeTimers();
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const { getByRole, getByTestId, queryByRole } = render(SidebarFixture, {
			collapsed: true,
			homeId: 'home-entry'
		});
		const home = getByRole('link', { name: 'Home' });
		expect(home.id).toBe('home-entry');
		await user.hover(home);
		await vi.advanceTimersByTimeAsync(tooltipOpenDelay);
		expect(getByRole('tooltip').textContent?.trim()).toBe('Home');
		await fireEvent.scroll(getByTestId('scroller'));
		await vi.runAllTimersAsync();
		expect(queryByRole('tooltip')).toBeNull();
	});

	it('makes an id for an item whose id is empty, and takes only a string', () => {
		const { getByRole } = render(SidebarFixture, { collapsed: true, homeId: '' });
		expect(getByRole('link', { name: 'Home' }).id).not.toBe('');
		const item: ComponentProps<typeof SidebarItem> = {
			label: 'Home',
			// @ts-expect-error An entry's id is a string: the sidebar's tooltip finds the entry by it.
			id: 5
		};
		expect(item.id).toBe(5);
	});

	it("requires the navigation's name and each item's text", () => {
		// @ts-expect-error `label` is required: it names the navigation landmark.
		const sidebar: ComponentProps<typeof Sidebar> = { collapsed: true };
		expect(sidebar.label).toBeUndefined();
		// @ts-expect-error `label` is required: it is the item's text, and its name once collapsed.
		const item: ComponentProps<typeof SidebarItem> = { href: '/home' };
		expect(item.label).toBeUndefined();
	});
});
