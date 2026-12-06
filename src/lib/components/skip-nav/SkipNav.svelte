<!--
@component
A link, shown on keyboard focus, that skips to the page's main content. Its text, required, names
it.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { cn } from '#lib/utils.js';

	let {
		href = '#main-content',
		class: className = '',
		children,
		...rest
	}: {
		/** The `#id` of the main content, which the link skips to. */
		href?: string;
		/** Classes added to the link. */
		class?: string;
		/** The link's text, translated, such as "Skip to content". */
		children: Snippet;
		/** Other attributes, passed on to the `<a>`. */
		[key: string]: unknown;
	} = $props();
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- the app passes hrefs it has already resolved -->

<a
	class={cn(
		'sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:top-4 focus-visible:left-4 focus-visible:z-100 focus-visible:rounded-lg focus-visible:bg-primary focus-visible:px-4 focus-visible:py-2 focus-visible:text-on-primary focus-visible:shadow-lg',
		focusRing.control,
		className
	)}
	{href}
	data-slot="skip-nav"
	{...rest}
>
	{@render children()}
</a>
