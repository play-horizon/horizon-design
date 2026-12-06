/**
 * Tests of `Pagination`: the page links and their names, Ark's `defaultPage`, an `onPageChange`
 * of the app running without breaking the bound `page`, the compact text shown on narrow screens,
 * `children` composed from the parts in place of the built-in controls, the arrows showing their
 * names as tooltips, an arrow staying focusable while it is off at the end of the pages, and the
 * types requiring the compact text and the arrows' names.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import type { ComponentProps } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import Pagination from './Pagination.svelte';
import PaginationNextTrigger from './PaginationNextTrigger.svelte';
import PaginationPreviousTrigger from './PaginationPreviousTrigger.svelte';
import PaginationFixture from './Pagination.test.svelte';
import { expectTooltip } from '../../../test/tooltip';

const translations = {
	rootLabel: 'Pages',
	prevTriggerLabel: 'Previous page',
	nextTriggerLabel: 'Next page',
	itemLabel: ({ page }: { page: number }) => `Page ${page}`
};

const compactText = ({ page, totalPages }: { page: number; totalPages: number }) =>
	`Page ${page} of ${totalPages}`;

function currentPage(container: HTMLElement): string | undefined {
	return container.querySelector('[aria-current="page"]')?.textContent?.trim();
}

describe('Pagination', () => {
	it('starts from defaultPage, with the pages around it and ellipses', () => {
		const { container, getByRole, getAllByRole } = render(Pagination, {
			count: 100,
			defaultPage: 5,
			translations,
			compactText
		});
		expect(currentPage(container)).toBe('5');
		const names = getAllByRole('button').map((button) => button.getAttribute('aria-label'));
		expect(names).toEqual([
			'Previous page',
			'Page 1',
			'Page 4',
			'Page 5',
			'Page 6',
			'Page 10',
			'Next page'
		]);
		expect(container.textContent?.match(/…/g)).toHaveLength(2);
		expect(getByRole('navigation', { name: 'Pages' })).toBeTruthy();
	});

	it('keeps the page in step with an onPageChange of the app', async () => {
		const onPageChange = vi.fn();
		let bound = 1;
		const { getByRole } = render(Pagination, {
			count: 100,
			// An accessor pair is how Svelte passes `bind:page`.
			get page() {
				return bound;
			},
			set page(next: number) {
				bound = next;
			},
			onPageChange,
			translations,
			compactText
		});
		await fireEvent.click(getByRole('button', { name: 'Next page' }));
		expect(onPageChange).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
		expect(bound).toBe(2);
	});

	it('composes the parts given as children in place of the built-in controls', async () => {
		const { getByRole, getAllByRole, getByTestId } = render(PaginationFixture);
		expect(getByRole('navigation', { name: 'Pages' })).toBeTruthy();
		expect(getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual([
			'Previous page',
			'Next page'
		]);
		expect(getByTestId('position').textContent).toBe('1 of 3');
		await fireEvent.click(getByRole('button', { name: 'Next page' }));
		expect(getByTestId('position').textContent).toBe('2 of 3');
	});

	it("stops an arrow's capture-phase click handler of the app while the arrow is off", async () => {
		const onPreviousCapture = vi.fn();
		const { getByRole } = render(PaginationFixture, { onPreviousCapture });
		// On the first page: the previous arrow is off.
		await fireEvent.click(getByRole('button', { name: 'Previous page' }));
		expect(onPreviousCapture).not.toHaveBeenCalled();
		await fireEvent.click(getByRole('button', { name: 'Next page' }));
		await fireEvent.click(getByRole('button', { name: 'Previous page' }));
		expect(onPreviousCapture).toHaveBeenCalledTimes(1);
	});

	it('shows the built-in arrows by their names as tooltips', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(Pagination, {
			count: 100,
			defaultPage: 5,
			translations,
			compactText
		});
		const previous = getByRole('button', { name: 'Previous page' });
		await expectTooltip(previous, 'Previous page');
		await expectTooltip(getByRole('button', { name: 'Next page' }), 'Next page');
	});

	it('keeps an arrow focusable and off at the end of the pages, the focus on it', async () => {
		const onPageChange = vi.fn();
		const { getByRole } = render(Pagination, {
			count: 30,
			defaultPage: 2,
			onPageChange,
			translations,
			compactText
		});
		const previous = getByRole('button', { name: 'Previous page' });
		previous.focus();
		await fireEvent.click(previous);
		expect(onPageChange).toHaveBeenCalledTimes(1);
		expect(previous.getAttribute('aria-disabled')).toBe('true');
		expect(previous.hasAttribute('disabled')).toBe(false);
		expect(document.activeElement).toBe(previous);
		await fireEvent.click(previous);
		expect(onPageChange).toHaveBeenCalledTimes(1);

		const next = getByRole('button', { name: 'Next page' });
		expect(next.hasAttribute('aria-disabled')).toBe(false);
		await fireEvent.click(next);
		await fireEvent.click(next);
		expect(onPageChange).toHaveBeenLastCalledWith(expect.objectContaining({ page: 3 }));
		expect(next.getAttribute('aria-disabled')).toBe('true');
		expect(next.hasAttribute('disabled')).toBe(false);
		await fireEvent.click(next);
		expect(onPageChange).toHaveBeenCalledTimes(3);
	});

	it('writes the compact text of the current page, kept up to date', async () => {
		const { container, getByRole } = render(Pagination, {
			count: 100,
			defaultPage: 5,
			translations,
			compactText
		});
		const text = container.querySelector('[data-slot=pagination-compact-text]');
		expect(text?.textContent?.trim()).toBe('Page 5 of 10');
		expect(text?.getAttribute('aria-live')).toBe('polite');
		await fireEvent.click(getByRole('button', { name: 'Next page' }));
		expect(text?.textContent?.trim()).toBe('Page 6 of 10');
	});

	it('requires the compact text of the built-in controls, and the arrows their names', () => {
		// @ts-expect-error The built-in controls need `compactText`, their text on a phone.
		const builtIn: ComponentProps<typeof Pagination> = { count: 100, translations };
		// @ts-expect-error An arrow, an icon only, needs `label`, its name and tooltip.
		const previous: ComponentProps<typeof PaginationPreviousTrigger> = {};
		// @ts-expect-error An arrow, an icon only, needs `label`, its name and tooltip.
		const next: ComponentProps<typeof PaginationNextTrigger> = {};
		expect([builtIn.compactText, previous.label, next.label]).toEqual([
			undefined,
			undefined,
			undefined
		]);
	});
});
