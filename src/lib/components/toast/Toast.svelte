<!--
@component
One toast message: an info, success, warning or error tint (or, while loading, a neutral one with
a spinner), a title, a description and a close button (a small `IconButton`, on the title's first
line) named by `closeLabel`, its tooltip and its accessible name. Where the pointer can hover, the
close button shows while the toast is hovered or holds the focus (its button's, or an action's);
on a touch screen it always shows.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Toast } from '@ark-ui/svelte';
	import MingcuteCloseLine from '~icons/mingcute/close-line';
	import { cn } from '#lib/utils.js';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import IconButton from '../icon-button/IconButton.svelte';
	import Spinner from '../spinner/Spinner.svelte';

	let {
		class: className = '',
		title,
		description,
		type = 'info',
		closeLabel,
		children,
		...rest
	}: {
		/** Classes merged onto Ark's `Toast.Root`. */
		class?: string;
		/** The toast's title, translated. */
		title?: string;
		/** Its message, translated. */
		description?: string;
		/** The tint: info, success, warning or error; loading shows a spinner, for work in progress. */
		type?: 'info' | 'success' | 'warning' | 'error' | 'loading';
		/** The close button's tooltip and accessible name, such as "Close". */
		closeLabel: string;
		/** More content under the description, such as an action. */
		children?: Snippet;
		/** Other props of Ark's `Toast.Root`. */
		[key: string]: unknown;
	} = $props();

	// The tints are translucent: laid as a gradient over the opaque raised fill, so the page behind
	// never shows through the toast.
	const typeStyles = {
		info: 'border-info-border from-info-subtle to-info-subtle',
		success: 'border-success-border from-success-subtle to-success-subtle',
		warning: 'border-warning-border from-warning-subtle to-warning-subtle',
		error: 'border-danger-border from-danger-subtle to-danger-subtle',
		loading: 'border-border'
	};
</script>

<Toast.Root
	class={cn(
		// Ark positions and stacks toasts through these variables.
		'z-(--z-index,auto) [height:var(--height,auto)] [translate:0_var(--y,0)] [scale:var(--scale,1)] opacity-(--opacity,1) transition-[translate,opacity,scale,height] duration-400 ease-emphasized',
		'group pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-xl border bg-raised bg-linear-to-r p-4 shadow-md',
		focusRing.control,
		typeStyles[type],
		className
	)}
	data-slot="toast"
	{...rest}
>
	{#if type === 'loading'}
		<Spinner class="mt-px shrink-0 text-muted" />
	{/if}
	<!-- Clear of the close button: its 12 px inset and 26 px width, less the toast's 16 px padding. -->
	<div class="flex min-w-0 flex-1 flex-col gap-1 pr-6">
		{#if title}
			<Toast.Title class="text-sm font-semibold">
				{title}
			</Toast.Title>
		{/if}
		{#if description}
			<Toast.Description class="text-sm text-muted">
				{description}
			</Toast.Description>
		{/if}
		{#if children}
			{@render children()}
		{/if}
	</div>
	<!-- Centred on the title's first line: the toast's 16 px padding plus half the title's 18 px
	     line, less half the 26 px button. -->
	<Toast.CloseTrigger>
		{#snippet asChild(props)}
			<IconButton
				{...props()}
				label={closeLabel}
				size="sm"
				class="absolute top-3 right-3 text-muted transition-[color,opacity] group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0"
				data-slot="toast-close"
			>
				<MingcuteCloseLine aria-hidden="true" />
			</IconButton>
		{/snippet}
	</Toast.CloseTrigger>
</Toast.Root>
