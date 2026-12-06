/**
 * Tests of `Toaster`: its region and each toast's close button are named by the app's labels, the
 * close button's tooltip says its name, and a loading toast shows a spinner.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { flushSync } from 'svelte';
import { render } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { createToaster } from '@ark-ui/svelte';
import Toaster from './Toaster.svelte';
import { tooltipOpenDelay } from '../../../test/tooltip';

describe('Toaster', () => {
	it('names its region and the close buttons', async () => {
		const toaster = createToaster({ placement: 'bottom-end' });
		const { getByRole, findByRole } = render(Toaster, {
			toaster,
			label: 'Notifications',
			closeLabel: 'Close'
		});
		expect(getByRole('region', { name: 'Notifications' })).toBeTruthy();

		flushSync(() => toaster.create({ title: 'Saved', type: 'success' }));
		expect(await findByRole('button', { name: 'Close' })).toBeTruthy();
		expect(getByRole('status', { name: 'Saved' })).toBeTruthy();
	});

	it('shows a spinner on a loading toast, and only there', async () => {
		const toaster = createToaster({ placement: 'bottom-end' });
		const { findByRole } = render(Toaster, {
			toaster,
			label: 'Notifications',
			closeLabel: 'Close'
		});
		flushSync(() => toaster.create({ title: 'Uploading', type: 'loading' }));
		flushSync(() => toaster.create({ title: 'Saved', type: 'success' }));
		const loading = await findByRole('status', { name: 'Uploading' });
		const saved = await findByRole('status', { name: 'Saved' });
		expect(loading.querySelector('[data-slot="spinner"]')).not.toBeNull();
		expect(loading.className).toContain('border-border');
		expect(saved.querySelector('[data-slot="spinner"]')).toBeNull();
	});

	it("shows the close button's name as its tooltip", async () => {
		vi.useFakeTimers();
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const toaster = createToaster({ placement: 'bottom-end' });
		const { getByRole } = render(Toaster, {
			toaster,
			label: 'Notifications',
			closeLabel: 'Dismiss'
		});
		flushSync(() => toaster.create({ title: 'Saved', type: 'success' }));
		// The toast shows once its group has taken it in; its own timer, which dismisses it, runs on.
		await vi.advanceTimersByTimeAsync(0);
		await user.hover(getByRole('button', { name: 'Dismiss' }));
		await vi.advanceTimersByTimeAsync(tooltipOpenDelay);
		expect(getByRole('tooltip').textContent?.trim()).toBe('Dismiss');
	});
});
