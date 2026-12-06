/**
 * Tests of `QrCode`: the code is an image named by `label`, drawn with a quiet zone of 4 modules.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import QrCode from './QrCode.svelte';

describe('QrCode', () => {
	it('is an image named by its label', () => {
		const { getByRole } = render(QrCode, { value: 'https://example.com', label: 'Invite link' });
		const image = getByRole('img', { name: 'Invite link' });
		expect(image.getAttribute('style')).toContain('width: 160px');
	});

	it('draws a quiet zone of 4 modules around the code, whatever its error correction', () => {
		const { getByRole } = render(QrCode, {
			value: 'https://example.com',
			label: 'Invite link',
			encoding: { ecc: 'H', border: 0 }
		});
		const image = getByRole('img', { name: 'Invite link' });
		// 19 bytes at level H take version 3: 29 modules, and 4 more on each side, of 10 units each.
		expect(image.getAttribute('viewBox')).toBe('0 0 370 370');
		// The top left finder pattern, the first module drawn, starts 4 modules in.
		expect(image.querySelector('path')?.getAttribute('d')).toMatch(/^M40,40h10/);
	});
});
