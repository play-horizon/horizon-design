<!--
@component
`AssetPreview` of a sound: the browser's own audio element plays the asset's file (Ogg Opus, as
it is), with the kit's controls instead of the browser's: a play and pause button, the position,
a slider that shows and sets it, and the length, both formatted by the app. While the length isn't
known, it isn't shown and the slider is off. The failure text shows if the file can't load or play.
-->
<script lang="ts">
	import MingcutePlayFill from '~icons/mingcute/play-fill';
	import MingcutePauseFill from '~icons/mingcute/pause-fill';
	import MingcuteMusic2Line from '~icons/mingcute/music-2-line';
	import { IconButton } from '../../components/icon-button/index.js';
	import { Slider } from '../../components/slider/index.js';
	import PreviewFailure from './PreviewFailure.svelte';

	let {
		src,
		labels
	}: {
		/** The sound file's URL. */
		src: string;
		/** The controls' texts. */
		labels: {
			play: string;
			pause: string;
			position: string;
			time: (seconds: number) => string;
			failed: string;
		};
	} = $props();

	/** The audio element, while it is mounted. */
	let audio: HTMLAudioElement | undefined;

	/**
	 * Keeps the audio element, and gives it its file once its listeners are on, so none of its
	 * events (its length known, an error) can come before them, as they could from a page rendered
	 * before it ran.
	 */
	function load(element: HTMLAudioElement) {
		audio = element;
		element.src = src;
		return () => {
			audio = undefined;
		};
	}
	let playing = $state(false);
	let failed = $state(false);
	let current = $state(0);
	/** The sound's length, in seconds; 0 while it isn't known. */
	let duration = $state(0);

	async function toggle() {
		if (!audio) return;
		if (!audio.paused) {
			audio.pause();
			return;
		}
		try {
			await audio.play();
		} catch (error) {
			// Refused before the user's gesture (a browser's autoplay rule), or paused before it
			// started (a pause rejects the play it interrupts): it simply stays paused.
			const stopped =
				error instanceof DOMException &&
				(error.name === 'NotAllowedError' || error.name === 'AbortError');
			if (!stopped) failed = true;
		}
	}
</script>

<audio
	{@attach load}
	preload="metadata"
	data-slot="asset-preview-audio"
	ondurationchange={(event) => {
		// A file whose length the browser doesn't know yet (its server gives neither its size nor
		// parts of it) is infinitely long until it has played through.
		const { duration: seconds } = event.currentTarget;
		duration = Number.isFinite(seconds) ? seconds : 0;
	}}
	ontimeupdate={(event) => (current = event.currentTarget.currentTime)}
	onplay={() => (playing = true)}
	onpause={() => (playing = false)}
	onended={() => (playing = false)}
	onerror={() => (failed = true)}
></audio>
{#if failed}
	<PreviewFailure text={labels.failed} />
{:else}
	<div class="absolute inset-0 flex flex-col">
		<div class="flex min-h-0 flex-1 items-center justify-center text-faint">
			<MingcuteMusic2Line class="size-10" aria-hidden="true" />
		</div>
		<div class="flex items-center gap-2 p-2" data-slot="asset-preview-controls">
			<IconButton
				label={playing ? labels.pause : labels.play}
				size="sm"
				class="touch:size-touch-target"
				onclick={toggle}
			>
				{#if playing}
					<MingcutePauseFill aria-hidden="true" />
				{:else}
					<MingcutePlayFill aria-hidden="true" />
				{/if}
			</IconButton>
			<span class="shrink-0 text-xs text-muted tabular-nums" data-slot="asset-preview-position">
				{labels.time(current)}
			</span>
			<Slider
				class="min-w-0 flex-1"
				label={labels.position}
				hideLabel
				value={[duration ? current : 0]}
				min={0}
				max={duration || 1}
				step={0.1}
				disabled={!duration}
				getAriaValueText={(details: { value: number }) => labels.time(details.value)}
				onValueChange={(details: { value: number[] }) => {
					current = details.value[0];
					if (audio) audio.currentTime = current;
				}}
			/>
			{#if duration}
				<span class="shrink-0 text-xs text-muted tabular-nums" data-slot="asset-preview-length">
					{labels.time(duration)}
				</span>
			{/if}
		</div>
	</div>
{/if}
