<!--
@component
One entry of a `Sidebar`: a link when `href` is set, otherwise a button. `label` is its text,
cut short with an ellipsis when too long, and `icon` the icon before it. The current entry
(`active`) is tinted with the primary colour, its icon primary, and marked with `aria-current`.
`end` renders at the far end, such as an unread count. While the sidebar is collapsed to its
icons, `end` is hidden and `label` is both the entry's tooltip and its accessible name.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { mergeProps } from '@ark-ui/svelte/utils';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { cn } from '#lib/utils.js';
	import Tooltip from '../tooltip/Tooltip.svelte';
	import { sidebarContext } from './context';

	let {
		class: className = '',
		active = false,
		href,
		label,
		icon,
		end,
		...rest
	}: {
		/** Classes added to the link or button. */
		class?: string;
		/** Marks the entry as the current page. */
		active?: boolean;
		/** Where the entry leads; without it, the entry is a button (pass its `onclick`). */
		href?: string;
		/**
		 * The entry's text, translated: shown beside the icon, and its tooltip and accessible name
		 * while the sidebar is collapsed.
		 */
		label: string;
		/** The entry's icon, with `aria-hidden`; all that shows while the sidebar is collapsed. */
		icon?: Snippet;
		/** Content at the far end of the entry, such as a count; hidden while collapsed. */
		end?: Snippet;
		/** Other attributes, passed on to the `<a>` or `<button>`. */
		[key: string]: unknown;
	} = $props();

	const sidebar = sidebarContext();
	const collapsed = $derived(sidebar?.collapsed ?? false);

	const itemClass = $derived(
		cn(
			'flex h-nav-item w-full shrink-0 items-center gap-2.5 overflow-hidden rounded-lg px-2.5 text-left text-base transition-colors [&_svg]:size-4 [&_svg]:shrink-0',
			focusRing.row,
			active
				? 'bg-primary-subtle text-fg font-semibold [&_svg]:text-primary'
				: 'text-fg-2 hover:bg-hover hover:text-fg',
			className
		)
	);
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- the app passes hrefs it has already resolved -->

{#snippet content()}
	{@render icon?.()}
	<span class="min-w-0 flex-1 truncate" data-slot="sidebar-item-label">{label}</span>
	{#if end && !collapsed}
		<span class="flex shrink-0 items-center">{@render end()}</span>
	{/if}
{/snippet}

<!-- The tooltip stays mounted and is only disabled while the text shows, so collapsing the sidebar
     never remounts the entry (and never takes its focus away). -->
<Tooltip
	content={label}
	disabled={!collapsed}
	positioning={{ placement: 'right' }}
	lazyMount
	unmountOnExit
>
	{#snippet trigger(props: HTMLAttributes<HTMLElement>)}
		{#if href}
			<a
				{...mergeProps(props, rest)}
				{href}
				class={itemClass}
				aria-current={active ? 'page' : undefined}
				data-slot="sidebar-item"
			>
				{@render content()}
			</a>
		{:else}
			<button
				{...mergeProps(props, rest)}
				type="button"
				class={itemClass}
				aria-current={active ? 'true' : undefined}
				data-slot="sidebar-item"
			>
				{@render content()}
			</button>
		{/if}
	{/snippet}
</Tooltip>
