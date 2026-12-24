/**
 * Tests of `AssetPreview`: a picture's skeleton, load and failure; a sound's play and pause button,
 * length (unknown at first or not), position slider and failure (and an autoplay refusal, which
 * isn't one), and the names its button requires; a model's renderer mounted on the canvas, sized,
 * turned by the keyboard and, on the fake clock, by itself (not under reduced motion), its failure,
 * and its view destroyed with the preview, even one that arrives after. Expected angles worked out
 * by hand.
 * @module
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { tick, type ComponentProps } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import { setMedia } from '../../../test/setup';
import AssetPreview from './AssetPreview.svelte';
import type { TurntableRenderer, TurntableView } from './turntable';

const labels = {
	failed: "The preview couldn't load.",
	play: 'Play',
	pause: 'Pause',
	position: 'Position',
	time: (seconds: number) => `${seconds.toFixed(1)} s`,
	rotation: 'Rotation',
	angle: (degrees: number) => `${degrees} degrees`
};

/** A renderer whose view records its calls, and the canvas it was mounted on. */
function recordingRenderer(mounted: Promise<void> = Promise.resolve()) {
	const view = {
		setAngle: vi.fn(),
		resize: vi.fn(),
		destroy: vi.fn()
	} satisfies TurntableView;
	const canvases: HTMLCanvasElement[] = [];
	const renderer: TurntableRenderer = {
		mount: async (canvas) => {
			canvases.push(canvas);
			await mounted;
			return view;
		}
	};
	return { renderer, view, canvases };
}

/** Lets the renderer's promises settle (a few microtasks deep) and the preview update. */
async function settle() {
	for (let round = 0; round < 10; round++) await tick();
}

afterEach(() => setMedia('(prefers-reduced-motion: reduce)', false));

describe('AssetPreview of a picture', () => {
	it('shows a skeleton until the picture loads', async () => {
		const { container, getByRole } = render(AssetPreview, {
			source: { kind: 'image', src: '/frost.webp', alt: 'Frost' },
			labels
		});
		expect(container.querySelector('[data-slot=skeleton]')).not.toBeNull();
		await fireEvent.load(getByRole('img', { name: 'Frost' }));
		expect(container.querySelector('[data-slot=skeleton]')).toBeNull();
	});

	it('says so when the picture fails', async () => {
		const { getByRole, getByText, queryByRole } = render(AssetPreview, {
			source: { kind: 'image', src: '/missing.webp', alt: 'Missing' },
			labels
		});
		await fireEvent.error(getByRole('img', { name: 'Missing' }));
		expect(getByText("The preview couldn't load.")).toBeTruthy();
		expect(queryByRole('img')).toBeNull();
	});
});

describe('AssetPreview of a sound', () => {
	function setup() {
		const result = render(AssetPreview, {
			source: { kind: 'audio', src: '/tone.ogg' },
			labels
		});
		const audio = result.container.querySelector('audio')!;
		return { ...result, audio };
	}

	it('plays the file in an audio element, and pauses it', async () => {
		const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
		const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockReturnValue();
		const { audio, getByRole } = setup();
		expect(audio.getAttribute('src')).toBe('/tone.ogg');
		await fireEvent.click(getByRole('button', { name: 'Play' }));
		expect(play).toHaveBeenCalledOnce();
		// The element says it plays; the button turns into Pause.
		Object.defineProperty(audio, 'paused', { configurable: true, value: false });
		await fireEvent.play(audio);
		await fireEvent.click(getByRole('button', { name: 'Pause' }));
		expect(pause).toHaveBeenCalledOnce();
	});

	it('shows the length and the position, and seeks with the slider', async () => {
		const { audio, getByRole, container } = setup();
		Object.defineProperty(audio, 'duration', { configurable: true, value: 3 });
		await fireEvent.durationChange(audio);
		audio.currentTime = 1.5;
		await fireEvent.timeUpdate(audio);
		const text = (slot: string) =>
			container.querySelector(`[data-slot=${slot}]`)?.textContent?.trim();
		expect(text('asset-preview-position')).toBe('1.5 s');
		expect(text('asset-preview-length')).toBe('3.0 s');
		const slider = getByRole('slider', { name: 'Position' });
		expect(slider.getAttribute('aria-valuetext')).toBe('1.5 s');
		slider.focus();
		await fireEvent.keyDown(slider, { key: 'End' });
		expect(audio.currentTime).toBe(3);
	});

	it('shows no length and leaves the slider off while it is unknown, until the browser finds it', async () => {
		const { audio, getByRole, container } = setup();
		const length = () => container.querySelector('[data-slot=asset-preview-length]')?.textContent;
		// What the browser gives for a file whose server gives no size.
		Object.defineProperty(audio, 'duration', { configurable: true, value: Infinity });
		await fireEvent.durationChange(audio);
		audio.currentTime = 2;
		await fireEvent.timeUpdate(audio);
		const slider = getByRole('slider', { name: 'Position' });
		expect(slider.getAttribute('aria-disabled')).toBe('true');
		expect(slider.getAttribute('aria-valuenow')).toBe('0');
		expect(length()).toBeUndefined();
		Object.defineProperty(audio, 'duration', { configurable: true, value: 3 });
		await fireEvent.durationChange(audio);
		expect(slider.getAttribute('aria-disabled')).not.toBe('true');
		expect(slider.getAttribute('aria-valuenow')).toBe('2');
		expect(length()?.trim()).toBe('3.0 s');
	});

	it('says so when the file fails, but not when playing is refused or interrupted', async () => {
		const play = vi.spyOn(HTMLMediaElement.prototype, 'play');
		const { audio, getByRole, queryByText, getByText } = setup();
		for (const name of ['NotAllowedError', 'AbortError']) {
			play.mockRejectedValueOnce(new DOMException('Stopped', name));
			await fireEvent.click(getByRole('button', { name: 'Play' }));
			await settle();
			expect(queryByText("The preview couldn't load."), name).toBeNull();
		}
		await fireEvent.error(audio);
		expect(getByText("The preview couldn't load.")).toBeTruthy();
	});

	it('requires the names of its icon-only button', () => {
		const source = { kind: 'audio', src: '/rain.ogg' } as const;
		const { play, ...withoutPlay } = labels;
		const { pause, ...withoutPause } = labels;
		// @ts-expect-error the play button's name, its tooltip, is required.
		const noPlay: ComponentProps<typeof AssetPreview> = { source, labels: withoutPlay };
		// @ts-expect-error the pause button's name, its tooltip, is required.
		const noPause: ComponentProps<typeof AssetPreview> = { source, labels: withoutPause };
		expect([play, pause]).toEqual(['Play', 'Pause']);
		expect([noPlay.labels.pause, noPause.labels.play]).toEqual(['Pause', 'Play']);
	});
});

describe('AssetPreview of a model', () => {
	it("mounts the app's renderer on its canvas, then shows the view at 0°", async () => {
		let resolve = () => {};
		const { renderer, view, canvases } = recordingRenderer(new Promise((done) => (resolve = done)));
		const { container, getByRole } = render(AssetPreview, {
			source: { kind: 'model', renderer },
			labels
		});
		await settle();
		expect(canvases).toEqual([container.querySelector('canvas')]);
		expect(container.querySelector('[data-slot=skeleton]')).not.toBeNull();
		resolve();
		await settle();
		expect(container.querySelector('[data-slot=skeleton]')).toBeNull();
		expect(view.resize).toHaveBeenCalled();
		expect(view.setAngle).toHaveBeenLastCalledWith(0);
		const turntable = getByRole('slider', { name: 'Rotation' });
		expect(turntable.getAttribute('aria-valuetext')).toBe('0 degrees');
	});

	it('turns with the keyboard, and stops turning by itself', async () => {
		setMedia('(prefers-reduced-motion: reduce)', true);
		const { renderer, view } = recordingRenderer();
		const { getByRole } = render(AssetPreview, { source: { kind: 'model', renderer }, labels });
		await settle();
		const turntable = getByRole('slider', { name: 'Rotation' });
		await fireEvent.keyDown(turntable, { key: 'ArrowRight' });
		// 15°, π / 12 (the last bits of the float aside).
		expect(view.setAngle.mock.lastCall?.[0]).toBeCloseTo(Math.PI / 12, 12);
		expect(turntable.getAttribute('aria-valuenow')).toBe('15');
		await fireEvent.keyDown(turntable, { key: 'ArrowLeft', shiftKey: true });
		// 15° − 90° = −75°, which is 285°.
		expect(turntable.getAttribute('aria-valuenow')).toBe('285');
		await fireEvent.keyDown(turntable, { key: 'Home' });
		expect(view.setAngle).toHaveBeenLastCalledWith(0);
		expect(getByRole('button', { name: 'Play' })).toBeTruthy();
	});

	it('turns by itself, one turn every 12 seconds, until paused', async () => {
		vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
		const { renderer, view } = recordingRenderer();
		const { getByRole } = render(AssetPreview, { source: { kind: 'model', renderer }, labels });
		await settle();
		await vi.advanceTimersByTimeAsync(3000);
		// The fake clock runs a frame every 16 ms: the first at 16 ms starts the turn, the last at
		// 2,992 ms ends it, 2,976 ms later: 360° × 2,976 / 12,000 = 89.28°.
		expect(getByRole('slider', { name: 'Rotation' }).getAttribute('aria-valuenow')).toBe('89');
		await fireEvent.click(getByRole('button', { name: 'Pause' }));
		const calls = view.setAngle.mock.calls.length;
		await vi.advanceTimersByTimeAsync(1000);
		expect(view.setAngle).toHaveBeenCalledTimes(calls);
	});

	it('stays still under reduced motion', async () => {
		vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
		setMedia('(prefers-reduced-motion: reduce)', true);
		const { renderer, view } = recordingRenderer();
		render(AssetPreview, { source: { kind: 'model', renderer }, labels });
		await settle();
		await vi.advanceTimersByTimeAsync(3000);
		expect(view.setAngle).toHaveBeenCalledExactlyOnceWith(0);
	});

	it('says so when the renderer fails', async () => {
		const renderer: TurntableRenderer = { mount: () => Promise.reject(new Error('No model')) };
		const { getByText } = render(AssetPreview, { source: { kind: 'model', renderer }, labels });
		await settle();
		expect(getByText("The preview couldn't load.")).toBeTruthy();
	});

	it('destroys the view with the preview, even one that arrives after', async () => {
		const ready = recordingRenderer();
		const first = render(AssetPreview, {
			source: { kind: 'model', renderer: ready.renderer },
			labels
		});
		await settle();
		first.unmount();
		expect(ready.view.destroy).toHaveBeenCalledOnce();

		let resolve = () => {};
		const late = recordingRenderer(new Promise((done) => (resolve = done)));
		const second = render(AssetPreview, {
			source: { kind: 'model', renderer: late.renderer },
			labels
		});
		await settle();
		second.unmount();
		resolve();
		await settle();
		expect(late.view.destroy).toHaveBeenCalledOnce();
		expect(late.view.setAngle).not.toHaveBeenCalled();
	});
});
