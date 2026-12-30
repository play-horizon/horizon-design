<!--
@component
Carries an overlay to the end of the document its component is in: the page's, or that of a window
the page shows a view in (`ViewWindow`). Ark's `Portal` always takes the page's.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { useEnvironmentContext } from '@ark-ui/svelte/environment';
	import { Portal } from '@ark-ui/svelte/portal';

	let {
		children
	}: {
		/** The overlay. */
		children: Snippet;
	} = $props();

	const environment = useEnvironmentContext();
	// Ark asks for the document as a component of its own mounts, which a server never does.
	const container = $derived(
		typeof document === 'undefined' ? undefined : environment().getDocument().body
	);
</script>

<Portal {container} {children} />
