/**
 * Tests of `ActionBar`: a toolbar named by its label, one stop of the Tab order that comes back to
 * the action focused last, and the arrow keys, Home and End moving between its enabled actions,
 * wrapping at the ends and swapped in a right-to-left bar, past an action CSS hides.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { render, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import ActionBarFixture from './ActionBar.test.svelte';

describe('ActionBar', () => {
	it('is a toolbar named by its label', () => {
		const { getByRole } = render(ActionBarFixture);
		expect(getByRole('toolbar', { name: 'Selection actions' })).toBeTruthy();
	});

	it('is one Tab stop, back on the action focused last', async () => {
		const user = userEvent.setup();
		const { getByRole } = render(ActionBarFixture);
		const focused = () => document.activeElement?.textContent;

		await user.tab();
		expect(focused()).toBe('Before');
		await user.tab();
		expect(focused()).toBe('Archive');
		await user.tab();
		expect(focused()).toBe('After');

		await user.tab({ shift: true });
		expect(focused()).toBe('Archive');
		await user.keyboard('{ArrowRight}');
		expect(focused()).toBe('Duplicate');
		await user.tab();
		expect(focused()).toBe('After');
		await user.tab({ shift: true });
		expect(getByRole('button', { name: 'Duplicate' })).toBe(document.activeElement);
	});

	it('moves with the arrow keys, Home and End, past a disabled action', async () => {
		const user = userEvent.setup();
		const { getByRole } = render(ActionBarFixture);
		getByRole('button', { name: 'Archive' }).focus();
		const focused = () => document.activeElement?.textContent;

		await user.keyboard('{ArrowRight}');
		expect(focused()).toBe('Duplicate');
		await user.keyboard('{ArrowRight}');
		expect(focused()).toBe('Delete');
		await user.keyboard('{ArrowRight}');
		expect(focused()).toBe('Archive');
		await user.keyboard('{ArrowLeft}');
		expect(focused()).toBe('Delete');
		await user.keyboard('{Home}');
		expect(focused()).toBe('Archive');
		await user.keyboard('{End}');
		expect(focused()).toBe('Delete');
	});

	it('swaps the arrow keys in a right-to-left bar', async () => {
		const user = userEvent.setup();
		const { getByRole } = render(ActionBarFixture, { dir: 'rtl' });
		getByRole('button', { name: 'Archive' }).focus();

		await user.keyboard('{ArrowLeft}');
		expect(document.activeElement?.textContent).toBe('Duplicate');
		await user.keyboard('{ArrowRight}');
		expect(document.activeElement?.textContent).toBe('Archive');
	});

	it('leaves an action CSS hides out of the Tab stop and the arrow keys', async () => {
		const user = userEvent.setup();
		render(ActionBarFixture, { hideFirst: true });
		const focused = () => document.activeElement?.textContent;

		await user.tab();
		expect(focused()).toBe('Before');
		await user.tab();
		expect(focused()).toBe('Duplicate');
		await user.keyboard('{End}');
		expect(focused()).toBe('Delete');
		await user.keyboard('{ArrowRight}');
		expect(focused()).toBe('Duplicate');
		await user.keyboard('{ArrowLeft}');
		expect(focused()).toBe('Delete');
	});

	it('moves its Tab stop off an action a style hides without changing its size', async () => {
		const user = userEvent.setup();
		const { getByRole } = render(ActionBarFixture);
		const archive = getByRole('button', { name: 'Archive' });
		await waitFor(() => expect(archive.tabIndex).toBe(0));
		archive.style.visibility = 'hidden';
		await waitFor(() => expect(archive.tabIndex).toBe(-1));

		await user.tab();
		await user.tab();
		expect(document.activeElement?.textContent).toBe('Duplicate');
	});
});
