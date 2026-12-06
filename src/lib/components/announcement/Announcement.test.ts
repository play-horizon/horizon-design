/**
 * Tests of `Announcement`: its text sits between `start` and `end`, in a part of its own that a
 * long text is cut short in.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import Announcement from './Announcement.svelte';

const snippetOf = (text: string) =>
	createRawSnippet(() => ({ render: () => `<span>${text}</span>` }));

describe('Announcement', () => {
	it('lays out start, the text, then end', () => {
		const { getByText } = render(Announcement, {
			start: snippetOf('New'),
			end: snippetOf('→'),
			children: snippetOf('Faster uploads')
		});
		const parts = [...getByText('Faster uploads').closest('[data-slot=announcement]')!.children];
		expect(parts.map((part) => part.getAttribute('data-slot'))).toEqual([
			'announcement-start',
			'announcement-text',
			'announcement-end'
		]);
		expect(parts.map((part) => part.textContent?.trim())).toEqual(['New', 'Faster uploads', '→']);
		expect(parts[1].classList.contains('truncate')).toBe(true);
	});
});
