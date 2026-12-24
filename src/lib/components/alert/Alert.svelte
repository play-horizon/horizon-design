<!--
@component
An inline message (a banner): a neutral, info, success, warning or error tint, an icon centred on
its first line and drawn in the tint's colour (the neutral one an info icon in the muted text
colour, so stacked alerts line up), a title and a description. A long word wraps rather than
overflowing it. What `children` holds, such as a `Button`, keeps its own width, up to
the text's.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import MingcuteInformationLine from '~icons/mingcute/information-line';
	import MingcuteCheckCircleLine from '~icons/mingcute/check-circle-line';
	import MingcuteAlertLine from '~icons/mingcute/alert-line';
	import MingcuteCloseCircleLine from '~icons/mingcute/close-circle-line';

	let {
		variant = 'default',
		title,
		description,
		icon,
		children,
		class: className = '',
		...rest
	}: {
		/** The tint and its icon; `destructive` is the same as `error`. */
		variant?: 'default' | 'info' | 'success' | 'warning' | 'error' | 'destructive';
		/** The message's title. */
		title?: string;
		/** The message's text, under the title. */
		description?: string;
		/** Replaces the variant's icon; drawn in `currentColor`, it takes the tint's colour. */
		icon?: Snippet;
		/**
		 * More content under the description, such as an action, at its own width, up to the
		 * text's: `w-full` on it fills the alert.
		 */
		children?: Snippet;
		/** Classes merged onto the alert. */
		class?: string;
		/** Other attributes of the alert. */
		[key: string]: unknown;
	} = $props();

	const base = 'flex gap-3 items-start p-4 rounded-lg border inset-shadow-highlight';

	const variants: Record<string, string> = {
		default: 'bg-hover border-border',
		info: 'bg-info-subtle border-info-border',
		success: 'bg-success-subtle border-success-border',
		warning: 'bg-warning-subtle border-warning-border',
		error: 'bg-danger-subtle border-danger-border',
		destructive: 'bg-danger-subtle border-danger-border'
	};

	const iconColours: Record<string, string> = {
		default: 'text-muted',
		info: 'text-info',
		success: 'text-success',
		warning: 'text-warning',
		error: 'text-danger',
		destructive: 'text-danger'
	};

	/** Warnings and errors interrupt assistive technology (`alert`); the others wait their turn. */
	const urgent = $derived(
		variant === 'warning' || variant === 'error' || variant === 'destructive'
	);
</script>

<div
	class={cn(base, variants[variant], className)}
	role={urgent ? 'alert' : 'status'}
	data-slot="alert"
	data-variant={variant}
	{...rest}
>
	<!-- One line of the title tall, so the icon is centred on the first line of text. -->
	<div
		class={cn('flex h-[1lh] shrink-0 items-center', iconColours[variant])}
		data-slot="alert-icon"
	>
		{#if icon}
			{@render icon()}
		{:else if variant === 'default' || variant === 'info'}
			<MingcuteInformationLine class="size-4" aria-hidden="true" />
		{:else if variant === 'success'}
			<MingcuteCheckCircleLine class="size-4" aria-hidden="true" />
		{:else if variant === 'warning'}
			<MingcuteAlertLine class="size-4" aria-hidden="true" />
		{:else}
			<MingcuteCloseCircleLine class="size-4" aria-hidden="true" />
		{/if}
	</div>
	<!-- A long word (a link, a file name) wraps instead of running out of the alert, and what
	     `children` holds, at its own width, is never wider than the text: one that truncates does.
	     `:where` lets a child's own maximum width win. -->
	<div
		class="flex min-w-0 flex-1 flex-col items-start gap-0.5 wrap-anywhere [:where(&>*)]:max-w-full"
	>
		{#if title}
			<p class="font-semibold tracking-tight" data-slot="alert-title">
				{title}
			</p>
		{/if}
		{#if description}
			<p class="text-sm opacity-90" data-slot="alert-description">{description}</p>
		{/if}
		{@render children?.()}
	</div>
</div>
