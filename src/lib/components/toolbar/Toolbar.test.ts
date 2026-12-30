/**
 * Tests of `Toolbar`: a toolbar named by its label, whose arrow keys follow its layout (Left and
 * Right along a row, Up and Down along a column, and not the others), and whose separator lies
 * across it, also after the layout changes. `ActionBar`'s tests cover the rest of its keyboard.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import ToolbarFixture from './Toolbar.test.svelte';

const focused = () => document.activeElement?.textContent;

describe('Toolbar', () => {
	it('is a row named by its label, moved along by Left and Right only', async () => {
		const user = userEvent.setup();
		const { getByRole } = render(ToolbarFixture);
		const bar = getByRole('toolbar', { name: 'Tools' });
		expect(bar.getAttribute('aria-orientation')).toBe('horizontal');
		expect(getByRole('separator').getAttribute('aria-orientation')).toBe('vertical');

		await user.tab();
		await user.keyboard('{ArrowRight}');
		expect(focused()).toBe('Rotate');
		await user.keyboard('{ArrowDown}');
		expect(focused()).toBe('Rotate');
		await user.keyboard('{ArrowLeft}{ArrowLeft}');
		expect(focused()).toBe('Frame');
	});

	it('is a column moved along by Up and Down only', async () => {
		const user = userEvent.setup();
		const { getByRole, rerender } = render(ToolbarFixture);
		await rerender({ orientation: 'vertical' });
		expect(getByRole('toolbar').getAttribute('aria-orientation')).toBe('vertical');
		expect(getByRole('separator').getAttribute('aria-orientation')).toBe('horizontal');

		await user.tab();
		await user.keyboard('{ArrowDown}');
		expect(focused()).toBe('Rotate');
		await user.keyboard('{ArrowRight}');
		expect(focused()).toBe('Rotate');
		await user.keyboard('{ArrowUp}{ArrowUp}');
		expect(focused()).toBe('Frame');
	});
});
