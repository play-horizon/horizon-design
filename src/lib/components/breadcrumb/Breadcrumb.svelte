<!--
@component
The trail of pages leading to the current one, each a link but the last; `label` names the trail.
A page's name longer than 12 rem, or than the trail's width, is cut short with an ellipsis (its
accessible name stays whole), so one long name doesn't push the trail onto another line. Under the
touch density, each link's hit area is 48 px each way.
-->
<script lang="ts">
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { cn } from '#lib/utils.js';
	import MingcuteRightLine from '~icons/mingcute/right-line';

	interface BreadcrumbItemConfig {
		/** The page's name, cut short with an ellipsis past 12 rem. */
		label: string;
		/** The page's link, already resolved by the app; the current page, last, has none. */
		href?: string;
	}

	let {
		items = [],
		label,
		class: className = '',
		...rest
	}: {
		/** The pages from the first to the current one, which comes last. */
		items?: BreadcrumbItemConfig[];
		/** The trail's accessible name, such as "Breadcrumb". */
		label: string;
		/** Classes merged onto the trail. */
		class?: string;
		/** Other attributes of the trail. */
		[key: string]: unknown;
	} = $props();
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- the app passes hrefs it has already resolved -->

<nav class={cn(className)} aria-label={label} data-slot="breadcrumb" {...rest}>
	<ol class="flex flex-wrap items-center gap-1.5 text-sm text-muted" data-slot="breadcrumb-list">
		{#each items as item, i (`${item.label}:${item.href ?? ''}`)}
			<li
				class="inline-flex min-w-0 items-center gap-1.5 touch:min-h-touch-target"
				data-slot="breadcrumb-item"
			>
				{#if item.href}
					<!-- The name is cut short inside the link, which clips nothing, so its hit area
					     (under the touch density) shows past it. -->
					<a
						class={cn(
							'hit-area inline-flex max-w-48 min-w-0 rounded-sm transition-colors hover:text-fg',
							focusRing.control
						)}
						href={item.href}
						data-slot="breadcrumb-link"
					>
						<span class="min-w-0 truncate" data-slot="breadcrumb-link-label">{item.label}</span>
					</a>
				{:else}
					<span
						class="max-w-48 min-w-0 truncate font-medium text-fg"
						aria-current={i === items.length - 1 ? 'page' : undefined}
						data-slot="breadcrumb-page"
					>
						{item.label}
					</span>
				{/if}
			</li>
			{#if i < items.length - 1}
				<li class="flex shrink-0 items-center" aria-hidden="true" data-slot="breadcrumb-separator">
					<MingcuteRightLine class="size-3" aria-hidden="true" />
				</li>
			{/if}
		{/each}
	</ol>
</nav>
