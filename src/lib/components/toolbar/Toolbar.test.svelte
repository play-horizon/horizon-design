<!--
@component
Test fixture of `Toolbar.test.ts`: a bar of two groups of two tools, in the given layout.
-->
<script lang="ts">
	import Toolbar from './Toolbar.svelte';
	import ToolbarSeparator from './ToolbarSeparator.svelte';
	import type { ToolbarOrientation } from './roving-focus';

	let { orientation }: { orientation?: ToolbarOrientation } = $props();
</script>

<Toolbar label="Tools" {orientation}>
	<button type="button">Move</button>
	<button type="button">Rotate</button>
	<ToolbarSeparator />
	<button type="button">Map</button>
	<button type="button">Frame</button>
</Toolbar>
