<!--
@component
What a view is wrapped in when the app lets it into a window of its own (`popouts` in the layout's
config): the menus, lists, tooltips and dialogs opened inside it open in the window the view is in,
its fields listen to the keys and the pointer there, and the browser's own context menu is blocked there
when it is on the page (`theme.initialize`'s `blockContextMenu`). The page's scripts run the view in
every window, so without it they would open in, and listen to, the page's.

It needs Svelte 5.51 or later, unlike the rest of the kit: before it, removing a component with an
overlay stops the clicks of the window's other components.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { on } from 'svelte/events';
	import { EnvironmentProvider } from '@ark-ui/svelte/environment';
	import { theme } from '#lib/theme.svelte.js';

	let {
		children
	}: {
		/** The view. */
		children: Snippet;
	} = $props();

	// Before the view, so it is bound before the view's effects read the document.
	let marker = $state<HTMLElement>();

	$effect(() => {
		const own = marker?.ownerDocument.defaultView;
		if (!own || own === window) return;
		return on(own, 'contextmenu', (event) => {
			if (theme.blocksContextMenu) event.preventDefault();
		});
	});
</script>

<span hidden bind:this={marker}></span>
<EnvironmentProvider value={() => marker?.ownerDocument ?? document}>
	{@render children()}
</EnvironmentProvider>
