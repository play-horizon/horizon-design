<!--
@component
A spinning loading indicator, for an action in progress inside a control (a button). Pages and
lists show skeletons instead. With `label`, the text shows beside it and is announced; with only
`aria-label`, it is announced without text; with neither, it is decorative. When the system asks
for reduced motion, it keeps turning, slowly (one turn in 2 s): a still spinner would read as
stuck, and the turn is the feedback itself.
-->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import MingcuteLoading3Fill from '~icons/mingcute/loading-3-fill';

	// Layered and important, these win over `base.css`'s reduced-motion rule, which is important
	// but unlayered and would stop the spin after one turn.
	const spin =
		'animate-spin motion-reduce:[animation-duration:2s]! motion-reduce:[animation-iteration-count:infinite]!';

	const sizes = {
		sm: 'size-3',
		md: 'size-4',
		lg: 'size-5',
		xl: 'size-6'
	};

	let {
		class: className = '',
		size = 'md',
		label,
		'aria-label': ariaLabel,
		...rest
	}: {
		/** Classes added to the spinner, or to its wrapper when it has a `label`. */
		class?: string;
		/** The spinner's size, from `sm` (12 px) to `xl` (24 px). */
		size?: keyof typeof sizes;
		/** Text shown beside the spinner and announced. */
		label?: string;
		/** Announced when there is no visible label. */
		'aria-label'?: string;
		/** Other attributes, passed on to the `<span>`. */
		[key: string]: unknown;
	} = $props();
</script>

{#if label}
	<span
		class={cn('inline-flex items-center gap-2', className)}
		data-slot="spinner-wrapper"
		role="status"
		{...rest}
	>
		<MingcuteLoading3Fill
			aria-hidden="true"
			class={cn('shrink-0', spin, sizes[size])}
			data-slot="spinner"
		/>
		<span data-slot="spinner-label">{label}</span>
	</span>
{:else}
	<MingcuteLoading3Fill
		aria-label={ariaLabel}
		aria-hidden={ariaLabel ? undefined : 'true'}
		role={ariaLabel ? 'status' : undefined}
		class={cn(spin, sizes[size], className)}
		data-slot="spinner"
		{...rest}
	/>
{/if}
