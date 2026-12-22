/**
 * Tests of `HorizonLayout`'s own part: the bar of a maximised view, shown only while a view is
 * maximised, with the view's title and the restore button, named and tooltipped by `restoreLabel`,
 * restoring the layout when pressed, showing the restored view in its tab group and giving that
 * group the focus, and replaced by `restoreButton`; the `translations` it passes on, which name the
 * split handles, the tab lists and the floating panels; `formatRatio`, which writes a split's
 * ratio; and `focusView`, which shows a view in its tab group and focuses the group.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import type { Id, LayoutConfig, LayoutTranslations, View } from 'horizon-layout';
import { expectTooltip } from '../../../test/tooltip';
import HorizonLayout from './HorizonLayout.svelte';

/** A view whose body is its title, for `views`. */
function view(title: string): View {
	return { title, snippet: createRawSnippet(() => ({ render: () => `<p>${title} body</p>` })) };
}

function setup(
	config: LayoutConfig,
	extra: { restoreButton?: ReturnType<typeof createRawSnippet<[Id]>>; hideTabBar?: boolean } = {}
) {
	return render(HorizonLayout, {
		config,
		views: new SvelteMap<Id, View>([
			['scene', view('Scene')],
			['console', view('Console')],
			['assets', view('Assets')]
		]),
		restoreLabel: 'Restore view',
		translations,
		formatRatio: (ratio: number) => `${ratio * 100} pour cent`,
		...extra
	});
}

/** Text unlike horizon-layout's English, to tell it apart. */
const translations: LayoutTranslations = {
	resizePane: (pane) => `Redimensionner le panneau ${pane}`,
	floatingPanel: (title) => `${title}, panneau flottant`,
	tabList: (title) => `Onglets, ${title} affiché`
};

const split: LayoutConfig['root'] = {
	direction: 'horizontal',
	views: [
		{ tabs: ['scene'], activeTabIndex: 0 },
		{ tabs: ['console'], activeTabIndex: 0 }
	],
	splitPoints: [0.5]
};

describe('HorizonLayout', () => {
	it('shows no bar and no restore button while no view is maximised', () => {
		const { container, queryByRole } = setup({ root: split });
		expect(queryByRole('button', { name: 'Restore view' })).toBeNull();
		expect(container.querySelector('[data-slot=horizon-layout-maximized-bar]')).toBeNull();
	});

	it("shows a maximised view's title and the restore button in its bar", () => {
		const { container, getByRole } = setup({ root: split, maximizedView: 'console' });
		const bar = container.querySelector('[data-slot=horizon-layout-maximized-bar]');
		expect(bar?.textContent?.trim()).toBe('Console');
		expect(bar?.contains(getByRole('button', { name: 'Restore view' }))).toBe(true);
	});

	it('restores a maximised view with its restore button', async () => {
		const { getByRole, queryByRole } = setup({ root: split, maximizedView: 'scene' });
		await fireEvent.click(getByRole('button', { name: 'Restore view' }));
		expect(queryByRole('button', { name: 'Restore view' })).toBeNull();
	});

	it("gives the focus to the restored view's tab list", async () => {
		vi.useFakeTimers();
		const { getByRole } = setup({ root: split, maximizedView: 'console' });
		await fireEvent.click(getByRole('button', { name: 'Restore view' }));
		await vi.runAllTimersAsync();
		expect(document.activeElement).toBe(getByRole('tablist', { name: 'Onglets, Console affiché' }));
	});

	it("shows the restored view in its group, and gives that group's tab list the focus", async () => {
		vi.useFakeTimers();
		const { getByRole } = setup({
			root: { tabs: ['scene', 'console'], activeTabIndex: 1 },
			maximizedView: 'scene'
		});
		await fireEvent.click(getByRole('button', { name: 'Restore view' }));
		await vi.runAllTimersAsync();
		expect(document.activeElement).toBe(getByRole('tablist', { name: 'Onglets, Scene affiché' }));
	});

	it('focuses the layout when the tab bar is hidden, until the focus leaves it', async () => {
		const { getByRole, container } = setup(
			{ root: split, maximizedView: 'scene' },
			{ hideTabBar: true }
		);
		await fireEvent.click(getByRole('button', { name: 'Restore view' }));
		const layout = container.querySelector<HTMLElement>('[data-slot=horizon-layout]')!;
		await waitFor(() => expect(document.activeElement).toBe(layout));
		layout.blur();
		expect(layout.hasAttribute('tabindex')).toBe(false);
	});

	it('shows the restore label as the restore button tooltip', async () => {
		vi.useFakeTimers();
		const { getByRole } = setup({ root: split, maximizedView: 'scene' });
		await expectTooltip(getByRole('button', { name: 'Restore view' }), 'Restore view');
	});

	it('renders restoreButton instead, with the maximised view', () => {
		const restoreButton = createRawSnippet<[Id]>((id) => ({
			render: () => `<button type="button">Restore ${id()}</button>`
		}));
		const { getByRole, queryByRole } = setup(
			{ root: split, maximizedView: 'console' },
			{ restoreButton }
		);
		expect(getByRole('button', { name: 'Restore console' })).toBeTruthy();
		expect(queryByRole('button', { name: 'Restore view' })).toBeNull();
	});

	it('names the split handles and tab lists with its translations', () => {
		const { getByRole } = setup({ root: split });
		expect(getByRole('separator', { name: 'Redimensionner le panneau 1' })).toBeTruthy();
		expect(getByRole('tablist', { name: 'Onglets, Scene affiché' })).toBeTruthy();
		expect(getByRole('tablist', { name: 'Onglets, Console affiché' })).toBeTruthy();
	});

	it("writes a split's ratio with formatRatio", () => {
		const { getByRole } = setup({ root: split });
		expect(getByRole('separator').getAttribute('aria-valuetext')).toBe('50 pour cent');
	});

	it('names a floating panel with its translations', () => {
		const { getByRole } = setup({
			root: { tabs: ['scene'], activeTabIndex: 0 },
			floating: [
				{ tabs: ['console'], activeTabIndex: 0, rect: { x: 10, y: 10, width: 200, height: 120 } }
			]
		});
		expect(getByRole('dialog', { name: 'Console, panneau flottant' })).toBeTruthy();
	});

	it('shows a view in its tab group and focuses the group with focusView', async () => {
		const { component, getByRole } = setup({
			root: {
				direction: 'horizontal',
				views: [
					{ tabs: ['scene'], activeTabIndex: 0 },
					{ tabs: ['console', 'assets'], activeTabIndex: 1 }
				],
				splitPoints: [0.5]
			}
		});
		expect(await component.focusView('console')).toBe(true);
		expect(document.activeElement).toBe(getByRole('tablist', { name: 'Onglets, Console affiché' }));
	});

	it('focuses nothing with focusView while a view is maximised', async () => {
		const { component, getByRole } = setup({ root: split, maximizedView: 'scene' });
		expect(await component.focusView('console')).toBe(false);
		expect(document.activeElement).toBe(document.body);
		expect(getByRole('button', { name: 'Restore view' })).toBeTruthy();
	});

	it('focuses nothing with focusView when no tab group holds the view', async () => {
		const { component } = setup({ root: split });
		expect(await component.focusView('assets')).toBe(false);
		expect(document.activeElement).toBe(document.body);
	});
});
