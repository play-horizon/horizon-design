<!--
@component
A link of a header's navigation (a top bar), as `navLinkVariants` draws it: `href`, already
resolved, and its content, the text and an optional icon (`aria-hidden`); `current` marks the
current page's link (`aria-current="page"`), drawn in the primary tint. It takes the control focus
ring and, under the touch density, a 48 px hit area.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { navLinkVariants } from './nav-link-variants.js';

	let {
		href,
		current = false,
		class: className = '',
		children,
		...rest
	}: {
		/** Where the link leads, already resolved by the app. */
		href: string;
		/** Marks the link of the current page: `aria-current="page"`, in the primary tint. */
		current?: boolean;
		/** Classes merged onto the link. */
		class?: string;
		/** The link's content: its text, translated, and an optional icon before it. */
		children: Snippet;
		/** Other attributes, passed on to the `<a>`. */
		[key: string]: unknown;
	} = $props();
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- the app passes hrefs it has already resolved -->

<a
	{href}
	aria-current={current ? 'page' : undefined}
	class={navLinkVariants({ className })}
	data-slot="nav-link"
	{...rest}
>
	{@render children()}
</a>
