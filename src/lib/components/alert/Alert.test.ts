/**
 * Tests of `Alert`: warnings and errors interrupt assistive technology, other messages don't, and
 * every variant, the neutral one included, has an icon in its tint's colour.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import Alert from './Alert.svelte';

describe('Alert', () => {
	it('is an alert for an error and a status for information', () => {
		const error = render(Alert, { variant: 'error', title: 'Upload failed' });
		expect(error.getByRole('alert').textContent).toContain('Upload failed');
		const info = render(Alert, { variant: 'info', title: 'Saving' });
		expect(info.getByRole('status').textContent).toContain('Saving');
	});

	it('has an icon in its tint, the neutral one muted', () => {
		const colours = {
			default: 'text-muted',
			info: 'text-info',
			success: 'text-success',
			warning: 'text-warning',
			error: 'text-danger',
			destructive: 'text-danger'
		};
		for (const [variant, colour] of Object.entries(colours)) {
			const { container, unmount } = render(Alert, {
				variant: variant as keyof typeof colours,
				title: 'Title'
			});
			const icon = container.querySelector('[data-slot="alert-icon"]');
			expect(icon?.querySelector('svg'), variant).toBeTruthy();
			expect(icon?.classList.contains(colour), variant).toBe(true);
			unmount();
		}
	});
});
