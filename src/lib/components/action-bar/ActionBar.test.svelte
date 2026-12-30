<!--
@component
Test fixture of `ActionBar.test.ts`: a bar of four actions, the third one disabled and the first
one hidden by CSS when `hideFirst` says so, between a button before it and one after it.
-->
<script lang="ts">
	import ActionBar from './ActionBar.svelte';
	import ToolbarSeparator from '../toolbar/ToolbarSeparator.svelte';

	let { dir = 'ltr', hideFirst = false }: { dir?: 'ltr' | 'rtl'; hideFirst?: boolean } = $props();
</script>

<button type="button">Before</button>
<div {dir}>
	<ActionBar label="Selection actions">
		<button type="button" style:display={hideFirst ? 'none' : undefined}>Archive</button>
		<button type="button">Duplicate</button>
		<ToolbarSeparator />
		<button type="button" disabled>Move</button>
		<button type="button">Delete</button>
	</ActionBar>
</div>
<button type="button">After</button>
