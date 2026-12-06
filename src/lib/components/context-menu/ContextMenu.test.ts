/**
 * Tests of `ContextMenu`: a titled group is a menu group named by its title and holding its items,
 * an untitled group's items sit in the menu itself, and a line separates the groups; its area is in
 * the tab order, named by its `label` (required by the types), and Shift+F10 or the Menu key opens
 * the menu from it, other keys don't.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { createRawSnippet, type ComponentProps } from 'svelte';
import { fireEvent, render, waitFor, within } from '@testing-library/svelte';
import ContextMenu from './ContextMenu.svelte';

const groups = [
	{
		id: 'actions',
		label: 'Actions',
		items: [
			{ id: 'edit', label: 'Edit' },
			{ id: 'copy', label: 'Copy', disabled: true }
		]
	},
	{ id: 'danger', items: [{ id: 'delete', label: 'Delete' }] }
];

describe('ContextMenu', () => {
	it('names each titled group by its title and separates the groups', async () => {
		const { findByRole } = render(ContextMenu, { label: 'Scene', groups, open: true });
		const menu = await findByRole('menu');
		const actions = within(menu).getByRole('group', { name: 'Actions' });
		expect(
			within(actions)
				.getAllByRole('menuitem')
				.map((item) => item.textContent?.trim())
		).toEqual(['Edit', 'Copy']);
		expect(within(actions).getByRole('menuitem', { name: 'Copy' }).dataset.disabled).toBe('');
		expect(within(menu).getAllByRole('group')).toHaveLength(1);
		expect(within(menu).getAllByRole('separator')).toHaveLength(1);
		const remove = within(menu).getByRole('menuitem', { name: 'Delete' });
		expect(remove.parentElement).toBe(menu);
	});

	it.each([
		['Shift+F10', { key: 'F10', shiftKey: true }],
		['the Menu key', { key: 'ContextMenu' }]
	])('opens from its focused area by %s', async (_name, key) => {
		const children = createRawSnippet(() => ({ render: () => '<p>Scene</p>' }));
		const { getByRole } = render(ContextMenu, { label: 'Scene', groups, children });
		const area = getByRole('group', { name: 'Scene' });
		expect(area.dataset.slot).toBe('context-menu-trigger');
		expect(area.tabIndex).toBe(0);
		expect(area.getAttribute('aria-keyshortcuts')).toBe('Shift+F10 ContextMenu');

		await fireEvent.keyDown(area, { key: 'F10' });
		expect(area.dataset.state).toBe('closed');
		await fireEvent.keyDown(area, key);
		await waitFor(() => expect(area.dataset.state).toBe('open'));
		expect(getByRole('menu', { hidden: true })).toBeTruthy();
	});

	it('requires the label of its area', () => {
		// @ts-expect-error The focusable area needs `label`, its accessible name.
		const props: ComponentProps<typeof ContextMenu> = { groups };
		expect(props.label).toBeUndefined();
	});
});
