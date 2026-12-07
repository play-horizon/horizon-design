<!--
@component
What `AssetPreview` shows when its asset can't be shown: the text the app gives, centred, with a
warning icon, over the preview's background.
-->
<script lang="ts">
	import MingcuteWarningLine from '~icons/mingcute/warning-line';

	let {
		text
	}: {
		/** What happened, translated, such as "The preview couldn't load." */
		text: string;
	} = $props();
</script>

<p
	role="status"
	data-slot="asset-preview-failure"
	class="absolute inset-0 flex flex-col items-center justify-center gap-1.5 p-4 text-center text-xs text-muted"
>
	<MingcuteWarningLine class="size-5" aria-hidden="true" />
	{text}
</p>
