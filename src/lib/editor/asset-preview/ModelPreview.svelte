<!--
@component
`AssetPreview` of a model: a turntable. The app's renderer (`TurntableRenderer`) draws the model on
the preview's canvas, sized in device pixels and resized with it; the preview only turns it, by
calling the view's `setAngle`. It turns by itself, one turn every `secondsPerTurn` seconds, except
under reduced motion, until the user turns it: dragged sideways (one turn across the preview's
width) or with the keyboard on the canvas, a slider of the angle (the arrows by 15°, Shift by 90°,
Home back to 0°); the play button turns it by itself again. A skeleton shows until the renderer's
view is ready, and the failure text if it fails; the view is destroyed with the preview.
-->
<script lang="ts">
	import MingcutePlayFill from '~icons/mingcute/play-fill';
	import MingcutePauseFill from '~icons/mingcute/pause-fill';
	import { pixelRatioOf, windowOf } from '#lib/own-window.js';
	import { cn } from '#lib/utils.js';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { prefersReducedMotion } from '#lib/motion/page-transition.js';
	import { IconButton } from '../../components/icon-button/index.js';
	import { Skeleton } from '../../components/skeleton/index.js';
	import PreviewFailure from './PreviewFailure.svelte';
	import {
		angleAfter,
		angleAfterDrag,
		normalizeAngle,
		wholeDegrees,
		type TurntableRenderer,
		type TurntableView
	} from './turntable';

	let {
		renderer,
		secondsPerTurn,
		labels
	}: {
		/** The app's renderer of the model. */
		renderer: TurntableRenderer;
		/** How long a turn takes while it turns by itself. */
		secondsPerTurn: number;
		/** The controls' texts. */
		labels: {
			rotation: string;
			angle: (degrees: number) => string;
			play: string;
			pause: string;
			failed: string;
		};
	} = $props();

	let status = $state<'loading' | 'ready' | 'failed'>('loading');
	let turning = $state(!prefersReducedMotion());
	/** The angle shown, in whole degrees, for the slider: the angle itself changes every frame. */
	let degrees = $state(0);
	let angle = 0;
	let view: TurntableView | undefined;

	function turnTo(next: number) {
		angle = normalizeAngle(next);
		degrees = wholeDegrees(angle);
		view?.setAngle(angle);
	}

	/**
	 * Mounts the renderer on the canvas, keeps the canvas's drawing size in step with its box, and
	 * turns the view on each animation frame while it turns by itself; destroys the view when the
	 * canvas goes. A view that arrives after the canvas went is destroyed at once.
	 */
	function turntable(canvas: HTMLCanvasElement) {
		let gone = false;
		const resize = () => {
			const ratio = pixelRatioOf(canvas);
			canvas.width = Math.round(canvas.clientWidth * ratio);
			canvas.height = Math.round(canvas.clientHeight * ratio);
			view?.resize(canvas.width, canvas.height);
		};
		resize();
		const observer = new (windowOf(canvas).ResizeObserver)(resize);
		observer.observe(canvas);
		Promise.resolve()
			.then(() => renderer.mount(canvas))
			.then(
				(mounted) => {
					if (gone) {
						mounted.destroy();
						return;
					}
					view = mounted;
					view.resize(canvas.width, canvas.height);
					view.setAngle(angle);
					status = 'ready';
				},
				() => {
					if (!gone) status = 'failed';
				}
			);
		return () => {
			gone = true;
			observer.disconnect();
			view?.destroy();
			view = undefined;
		};
	}

	/** Turns the view on each animation frame of its window, while it turns by itself and is ready. */
	function spin(slider: HTMLElement) {
		if (!turning || status !== 'ready') return;
		const own = windowOf(slider);
		let previous: number | null = null;
		let frame = own.requestAnimationFrame(function step(time) {
			if (previous !== null) turnTo(angleAfter(angle, time - previous, secondsPerTurn));
			previous = time;
			frame = own.requestAnimationFrame(step);
		});
		return () => own.cancelAnimationFrame(frame);
	}

	let dragFrom: number | null = null;

	function startDrag(event: PointerEvent) {
		if (event.button !== 0 || status !== 'ready') return;
		turning = false;
		dragFrom = event.clientX;
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
	}

	function drag(event: PointerEvent) {
		if (dragFrom === null) return;
		const width = (event.currentTarget as HTMLElement).clientWidth;
		turnTo(angleAfterDrag(angle, event.clientX - dragFrom, width));
		dragFrom = event.clientX;
	}

	function handleKeydown(event: KeyboardEvent) {
		const step = ((event.shiftKey ? 90 : 15) * Math.PI) / 180;
		const targets: Record<string, number> = {
			ArrowRight: angle + step,
			ArrowUp: angle + step,
			ArrowLeft: angle - step,
			ArrowDown: angle - step,
			Home: 0
		};
		const target = targets[event.key];
		if (target === undefined || status !== 'ready') return;
		event.preventDefault();
		turning = false;
		turnTo(target);
	}
</script>

{#if status !== 'failed'}
	<div
		role="slider"
		tabindex={status === 'ready' ? 0 : -1}
		aria-label={labels.rotation}
		aria-valuemin={0}
		aria-valuemax={359}
		aria-valuenow={degrees}
		aria-valuetext={labels.angle(degrees)}
		data-slot="asset-preview-turntable"
		class={cn('absolute inset-0 cursor-grab touch-none active:cursor-grabbing', focusRing.row)}
		{@attach spin}
		onpointerdown={startDrag}
		onpointermove={drag}
		onpointerup={() => (dragFrom = null)}
		onpointercancel={() => (dragFrom = null)}
		onkeydown={handleKeydown}
	>
		<canvas class="size-full" aria-hidden="true" {@attach turntable}></canvas>
	</div>
{/if}
{#if status === 'loading'}
	<Skeleton class="absolute inset-0 rounded-none" />
{:else if status === 'failed'}
	<PreviewFailure text={labels.failed} />
{:else}
	<IconButton
		label={turning ? labels.pause : labels.play}
		size="sm"
		variant="ghost"
		class="absolute bottom-2 left-2 touch:size-touch-target"
		onclick={() => (turning = !turning)}
	>
		{#if turning}
			<MingcutePauseFill aria-hidden="true" />
		{:else}
			<MingcutePlayFill aria-hidden="true" />
		{/if}
	</IconButton>
{/if}
