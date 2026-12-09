/**
 * Tests of the `horizon-design` entry point: the components it exports.
 * @module
 */
import { describe, expect, it } from 'vitest';
import * as kit from './index';
import { focusRing } from './focus/focus-ring';

describe('horizon-design', () => {
	it('has SegmentGroup for tabbed views, and no separate Tabs component', () => {
		expect(kit.SegmentGroup).toBeTypeOf('function');
		expect('Tabs' in kit).toBe(false);
	});

	it('has AngleSlider for dials and rings, and no separate CircularSlider', () => {
		expect(kit.AngleSlider).toBeTypeOf('function');
		expect('CircularSlider' in kit).toBe(false);
	});

	it('exports the focus rings, so the elements of an app draw the same rings', () => {
		expect(kit.focusRing).toBe(focusRing);
		expect(Object.keys(kit.focusRing)).toEqual(['control', 'field', 'stretched', 'row']);
	});

	it('has NavLink and navLinkVariants for the navigation of a header', () => {
		expect(kit.NavLink).toBeTypeOf('function');
		expect(kit.navLinkVariants).toBeTypeOf('function');
	});

	it('exports loadTooltipMachine, which a test on a fake clock awaits before rendering', async () => {
		await expect(kit.loadTooltipMachine()).resolves.toBeUndefined();
	});
});
