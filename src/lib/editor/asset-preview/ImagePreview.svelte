<!--
@component
`AssetPreview` of an image: a thumbnail or a turntable rendered as an animated image, fitted inside
the preview without cropping. A skeleton shows until the image has loaded, and the failure text
if it can't.
-->
<script lang="ts">
	import { Skeleton } from '../../components/skeleton/index.js';
	import PreviewFailure from './PreviewFailure.svelte';

	let {
		src,
		alt,
		failedText
	}: {
		/** The image's URL. */
		src: string;
		/** The image's text alternative. */
		alt: string;
		/** Shown if the image can't load. */
		failedText: string;
	} = $props();

	let status = $state<'loading' | 'loaded' | 'failed'>('loading');

	/**
	 * Gives the image its URL once its listeners are on, so its load or its failure can't come
	 * before them, as they could from a page rendered before it ran.
	 */
	function load(element: HTMLImageElement) {
		element.src = src;
	}
</script>

{#if status === 'loading'}
	<Skeleton class="absolute inset-0 rounded-none" />
{/if}
{#if status === 'failed'}
	<PreviewFailure text={failedText} />
{:else}
	<img
		{@attach load}
		{alt}
		data-slot="asset-preview-image"
		class="absolute inset-0 size-full object-contain"
		onload={() => (status = 'loaded')}
		onerror={() => (status = 'failed')}
	/>
{/if}
