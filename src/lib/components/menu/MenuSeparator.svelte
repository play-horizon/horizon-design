<!--
@component
A divider between groups of a `Menu` (or of a `ContextMenu`).
-->
<script lang="ts">
	import { Menu } from '@ark-ui/svelte';
	import { cn } from '#lib/utils.js';

	let {
		class: className = '',
		...rest
	}: {
		/** Classes merged onto the divider. */
		class?: string;
		/** Other props of Ark's `Menu.Separator`. */
		[key: string]: unknown;
	} = $props();
</script>

<Menu.Separator
	class={cn('-mx-1 my-1 h-px bg-border', className)}
	data-slot="menu-separator"
	{...rest}
/>
