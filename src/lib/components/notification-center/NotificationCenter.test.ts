/**
 * Tests of `NotificationCenter`: the heading's level, the empty state, unread notifications and "mark all as read",
 * each notification's actions, described by its text, and the focus kept in the centre once "mark all as read" goes.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet } from 'svelte';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import NotificationCenter, { type NotificationEntry } from './NotificationCenter.svelte';

const texts = {
	heading: 'Notifications',
	emptyText: 'You are all caught up.',
	markAllLabel: 'Mark all as read',
	unreadLabel: 'unread'
};

const items: NotificationEntry[] = [
	{ id: 'i', title: 'sam_j invites you to Neon Drift', time: '5 minutes ago', unread: true },
	{ id: 'p', title: 'Harbor Tycoon was published', time: 'Yesterday', unread: false, href: '/g/h' }
];

describe('NotificationCenter', () => {
	it('has a heading of level 2, or of the level given', async () => {
		const { getByRole, rerender } = render(NotificationCenter, { ...texts, items: [] });
		expect(getByRole('heading', { name: 'Notifications', level: 2 })).toBeTruthy();
		await rerender({ headingLevel: 1 });
		expect(getByRole('heading', { name: 'Notifications', level: 1 })).toBeTruthy();
		expect(getByRole('region', { name: 'Notifications' })).toBeTruthy();
	});

	it('says so when there is no notification', () => {
		const { getByText, queryByRole } = render(NotificationCenter, { ...texts, items: [] });
		expect(getByText('You are all caught up.')).toBeTruthy();
		expect(queryByRole('button', { name: 'Mark all as read' })).toBeNull();
	});

	it('lists notifications, marks the unread ones, and offers to mark all read', async () => {
		const onMarkAllRead = vi.fn();
		const actions = createRawSnippet((item: () => NotificationEntry) => ({
			render: () => `<button type="button">Accept ${item().id}</button>`
		}));
		const { getByRole, getAllByRole, getByText } = render(NotificationCenter, {
			...texts,
			items,
			onMarkAllRead,
			actions
		});
		expect(getByRole('region', { name: 'Notifications' })).toBeTruthy();
		expect(getAllByRole('listitem')).toHaveLength(2);
		expect(getByText('unread', { exact: true })).toBeTruthy();
		expect(getByRole('link', { name: 'Harbor Tycoon was published' }).getAttribute('href')).toBe(
			'/g/h'
		);
		expect(getByRole('button', { name: 'Accept i' })).toBeTruthy();
		await fireEvent.click(getByRole('button', { name: 'Mark all as read' }));
		expect(onMarkAllRead).toHaveBeenCalledOnce();
	});

	it("gives the actions the id of the notification's text, a link's too", () => {
		const actions = createRawSnippet((item: () => NotificationEntry, titleId: () => string) => ({
			render: () =>
				`<button type="button" aria-describedby="${titleId()}">Open ${item().id}</button>`
		}));
		const spaced = { ...items[0], id: 'a "b" c' };
		const { getAllByRole } = render(NotificationCenter, {
			...texts,
			items: [spaced, items[1]],
			actions
		});
		const described = getAllByRole('button').map(
			(button) =>
				document.getElementById(button.getAttribute('aria-describedby') ?? '')?.textContent
		);
		expect(described.map((text) => text?.trim())).toEqual([
			'sam_j invites you to Neon Drift',
			'Harbor Tycoon was published'
		]);
	});

	it('gives the focus to the heading once "mark all as read" goes', async () => {
		const view = render(NotificationCenter, {
			...texts,
			items,
			onMarkAllRead: () => {
				void view.rerender({ items: items.map((item) => ({ ...item, unread: false })) });
			}
		});
		const button = view.getByRole('button', { name: 'Mark all as read' });
		button.focus();
		await fireEvent.click(button);
		await waitFor(() =>
			expect(document.activeElement).toBe(view.getByRole('heading', { name: 'Notifications' }))
		);
		expect(view.queryByRole('button', { name: 'Mark all as read' })).toBeNull();
	});
});
