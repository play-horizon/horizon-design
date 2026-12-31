/**
 * Tests of the fields and cards of a view in a document other than the page's (`ViewWindow`, in an
 * iframe): a number dragged by its name follows the pointer and the Escape key of that document and
 * none of the page's, a rotation's drag ends as the pointer is let go there, the colour dragged there
 * is kept, a card is moved by its handle, a slider follows the app after a form there is reset, a rating tells the keys from the pointer there, and the focus goes to an element of it
 * after a card is removed or a key moves it between a carousel's dots.
 * @module
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, tick, unmount } from 'svelte';
import { fireEvent, waitFor, within } from '@testing-library/svelte';
import { drop, startDrag } from '../../../test/drag';
import { moveScrubber, pressScrubber, scrub } from '../../../test/scrub';
import { setMedia } from '../../../test/setup';
import { propertyGridLabels as labels } from '../../../test/property-grid-labels';
import { values } from '../../../routes/property-schema';
import ViewFixture from './ViewWindowFields.test.svelte';

let frame: HTMLIFrameElement;
let view: ReturnType<typeof mount> | undefined;
const onValueChange = vi.fn();
const onValueChangeEnd = vi.fn();

/** The document the view is in. */
function own(): Document {
	const { contentDocument } = frame;
	if (!contentDocument) throw new Error('The frame has no document');
	return contentDocument;
}

const inView = () => within(own().body);

/** Shows the fields of `component` in `target` of the frame, with `changed` over its value, or the cards. */
async function show(
	component?: 'Body' | 'Lamp' | 'Placement',
	changed: object = {},
	target: HTMLElement = own().body
) {
	const props = $state({
		component,
		value: { ...(component && (values[component] as object)), ...changed } as Record<
			string,
			unknown
		>,
		labels,
		onValueChange,
		onValueChangeEnd
	});
	view = mount(ViewFixture, { target, props });
	await tick();
	return props;
}

beforeEach(() => {
	frame = document.body.appendChild(document.createElement('iframe'));
	// The carousel makes its observers from the window it is in, and jsdom has none.
	Object.assign(frame.contentWindow!, { IntersectionObserver, ResizeObserver });
});

afterEach(async () => {
	if (view) await unmount(view);
	view = undefined;
	frame.remove();
	vi.clearAllMocks();
	setMedia('(prefers-reduced-motion: reduce)', false);
});

describe('the fields of a view in a window of its own', () => {
	it('drags a number by its name there, and gives it up with Escape there', async () => {
		await show('Lamp');
		const name = inView().getByText('Intensity');
		await scrub(name, 2);
		expect(onValueChangeEnd).toHaveBeenCalledExactlyOnceWith(['intensity'], 800.2);

		onValueChange.mockClear();
		await pressScrubber(name);
		await moveScrubber(1, {}, own());
		await fireEvent.keyDown(document.body, { key: 'Escape' });
		await moveScrubber(1, {}, own());
		expect(onValueChange).toHaveBeenLastCalledWith(['intensity'], 800.2);
		await fireEvent.keyDown(own().body, { key: 'Escape' });
		expect(onValueChange).toHaveBeenLastCalledWith(['intensity'], 800);
		await fireEvent.mouseUp(own());
		expect(onValueChangeEnd).toHaveBeenCalledOnce();
	});

	it('forgets the drag of a rotation once the pointer is let go there', async () => {
		const props = await show('Placement', { rotation: { x: 0, y: 0, z: 0, w: 1 } });
		const rotation = within(
			inView()
				.getAllByRole('group', { name: 'Rotation' })
				.filter((group) => group.dataset.slot === 'property-row')[0]!
		);
		await scrub(rotation.getByText('X'), [1, -1]);
		// The app writes the rotation the drag went through: its angle shows, not the drag's last.
		const [, through] = onValueChange.mock.calls[0]!;
		props.value = { ...props.value, rotation: through };
		await tick();
		expect(rotation.getByRole('spinbutton', { name: 'X' })).toHaveProperty('value', '1');
	});

	it('keeps the colour a pointer held there drags, whatever is written meanwhile', async () => {
		const props = await show('Lamp');
		await fireEvent.click(inView().getByRole('button', { name: /Choose a colour/ }));
		const hue = await waitFor(() => inView().getByRole('slider', { name: labels.color.hue }));
		const slider = hue.closest<HTMLElement>('[data-part=channel-slider]')!;
		const track = slider.querySelector<HTMLElement>('[data-part=channel-slider-track]')!;
		// A track of 100 px from the window's left edge: jsdom has no layout.
		for (const element of [slider, track]) {
			element.getBoundingClientRect = () => new DOMRect(0, 0, 100, 12);
		}
		await fireEvent.pointerDown(slider, { button: 0, buttons: 1, clientX: 50, clientY: 6 });
		expect(hue.getAttribute('aria-valuenow')).toBe('180');
		props.value = { ...props.value, colour: { r: 1, g: 0, b: 0, a: 1 } };
		await tick();
		expect(hue.getAttribute('aria-valuenow')).toBe('180');
		await fireEvent.pointerUp(own(), { button: 0, clientX: 50, clientY: 6 });
	});

	it('follows the app after a reset of a form there around a slider', async () => {
		const form = own().body.appendChild(own().createElement('form'));
		const props = await show('Body', { bounce: 0.35 }, form);
		props.value = { ...props.value, bounce: 0.6 };
		await tick();
		const slider = inView().getByRole('slider', { name: 'Bounce' });
		form.reset();
		await waitFor(() => expect(slider.getAttribute('aria-valuenow')).toBe('0.35'));
		props.value = { ...props.value, bounce: 0.2 };
		await tick();
		expect(slider.getAttribute('aria-valuenow')).toBe('0.2');
		expect(onValueChange).not.toHaveBeenCalled();
	});

	it('focuses the next card there once one is removed', async () => {
		await show();
		await fireEvent.click(inView().getByRole('button', { name: 'More for Mesh' }));
		await fireEvent.click(
			await waitFor(() => inView().getByRole('menuitem', { name: 'Remove Mesh' }))
		);
		await waitFor(() =>
			expect(own().activeElement).toBe(inView().getByRole('button', { name: 'Collider' }))
		);
	});

	it('moves a card dragged there', async () => {
		await show();
		const rows = () => [...own().querySelectorAll('[data-slot=inspector-panel-card]')];
		const titles = () =>
			rows().map((row) =>
				row.querySelector('[data-slot=inspector-panel-header]')?.textContent?.trim()
			);
		const [transform, , collider] = rows();
		collider.getBoundingClientRect = () => new DOMRect(0, 80, 200, 40);
		const handle = transform.querySelector('[data-slot=inspector-panel-handle]')!;
		const drag = await startDrag(handle, { clientX: 10, clientY: 10 });
		// Collider's lower half: after it.
		await drop(collider, { clientX: 10, clientY: 110 }, drag);
		expect(titles()).toEqual(['Mesh', 'Collider', 'Transform']);
	});

	it('tells the keys from the pointer there, for the ring of a star', async () => {
		await show();
		const stars = inView().getByRole('radiogroup');
		await fireEvent.pointerDown(document.body);
		expect(stars.hasAttribute('data-keyboard-modality')).toBe(true);
		await fireEvent.pointerDown(own().body);
		expect(stars.hasAttribute('data-keyboard-modality')).toBe(false);
		await fireEvent.keyDown(own().body, { key: 'Tab' });
		expect(stars.hasAttribute('data-keyboard-modality')).toBe(true);
	});

	it('moves the focus between the dots of a carousel there', async () => {
		setMedia('(prefers-reduced-motion: reduce)', true);
		await show();
		// Without a layout the carousel has a single page, the first, whatever the key.
		const dot = inView().getByRole('button', { name: 'Show 2' });
		dot.focus();
		await fireEvent.keyDown(dot, { key: 'End' });
		await waitFor(() =>
			expect(own().activeElement).toBe(inView().getByRole('button', { name: 'Show 1' }))
		);
	});
});
