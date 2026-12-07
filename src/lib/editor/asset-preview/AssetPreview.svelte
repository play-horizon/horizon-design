<!--
@component
Previews an asset in a framed box (16:9 unless `class` sizes it otherwise), by `source`'s kind:

- `image`: a picture of it, such as its thumbnail, or its turntable rendered as an animated image,
  fitted inside the box without cropping;
- `audio`: a sound, played by the browser's own audio element on the asset's file (Ogg Opus, as it
  is), with a play and pause button, the position, a position slider and the length, formatted by
  `labels.time` (the slider is off until the length is known);
- `model`: a live 3D turntable, drawn by the app's renderer (`TurntableRenderer`) on the box's
  canvas: the preview never draws a model itself, so the kit depends on no engine. It turns by
  itself (one turn every `secondsPerTurn` seconds, 12 by default) unless the system asks for
  reduced motion, and is turned by a drag sideways or the keyboard (it is a slider of the angle,
  `labels.rotation`), with a button that sets it turning again.

A skeleton shows while a picture or a model loads, and `labels.failed` if the asset can't be
shown. A new `source` starts over.
Under the touch densities, the buttons are 48 px targets.
-->
<script module lang="ts">
	import type { TurntableRenderer } from './turntable';

	/** What `AssetPreview` shows. */
	export type AssetPreviewSource =
		| {
				kind: 'image';
				/** The image's URL: a still picture or an animated one. */
				src: string;
				/** The image's text alternative, such as the asset's name. */
				alt: string;
		  }
		| {
				kind: 'audio';
				/** The sound file's URL (Ogg Opus, or anything else the browser plays). */
				src: string;
		  }
		| {
				kind: 'model';
				/** The app's renderer of the model. */
				renderer: TurntableRenderer;
		  };
</script>

<script lang="ts">
	import { cn } from '#lib/utils.js';
	import AudioPreview from './AudioPreview.svelte';
	import ImagePreview from './ImagePreview.svelte';
	import ModelPreview from './ModelPreview.svelte';

	let {
		class: className = '',
		source,
		labels,
		secondsPerTurn = 12
	}: {
		/** Classes merged onto the box, such as a size or `aspect-square`. */
		class?: string;
		/** What is previewed. */
		source: AssetPreviewSource;
		/** The preview's texts, translated. */
		labels: {
			/** Shown when the asset can't be shown, such as "The preview couldn't load." */
			failed: string;
			/** The play button's name and tooltip, such as "Play". */
			play: string;
			/** The pause button's name and tooltip, such as "Pause". */
			pause: string;
			/** A sound's position slider's name, such as "Position". */
			position: string;
			/** A time in seconds, formatted, such as `0:42`. */
			time: (seconds: number) => string;
			/** A model's turntable's name, as a slider of its angle, such as "Rotation". */
			rotation: string;
			/** The turntable's angle as announced, in whole degrees, such as `${degrees} degrees`. */
			angle: (degrees: number) => string;
		};
		/** How long a model's turn takes while it turns by itself, in seconds. */
		secondsPerTurn?: number;
	} = $props();
</script>

<div
	data-slot="asset-preview"
	data-kind={source.kind}
	class={cn(
		'relative isolate aspect-video overflow-hidden rounded-lg border border-border bg-sunken',
		className
	)}
>
	<!-- A new source starts over: its own load, its own audio element, its own renderer. -->
	{#key source}
		{#if source.kind === 'image'}
			<ImagePreview src={source.src} alt={source.alt} failedText={labels.failed} />
		{:else if source.kind === 'audio'}
			<AudioPreview src={source.src} {labels} />
		{:else}
			<ModelPreview renderer={source.renderer} {secondsPerTurn} {labels} />
		{/if}
	{/key}
</div>
