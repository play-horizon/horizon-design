<!--
@component
A checkbox with its label (Ark Checkbox); `checked` binds true, false or indeterminate, drawn
as a check or a dash (a rounded bar as thick as the check). Its name is required: the `label` text
or `children`, in the regular weight of an option, or an `aria-label` for a box shown alone. Ark's
`invalid` turns the box danger. Under the pointer, an unchecked box's border turns stronger. The
box is centred on the label's first line, so a label that wraps keeps it at its top.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Checkbox, type CheckboxCheckedChangeDetails } from '@ark-ui/svelte';
	import MingcuteCheckFill from '~icons/mingcute/check-fill';
	import MingcuteMinimizeFill from '~icons/mingcute/minimize-fill';
	import { cn } from '#lib/utils.js';

	type SizeConfig = { control: string; icon: number; label: string };

	// The label's text size is set on the root, so the box's `1lh` is the label's line height: the
	// top margin centres the box on the label's first line.
	const sizes: Record<'sm' | 'md' | 'lg', SizeConfig> = {
		sm: { control: 'size-3.5 rounded-sm mt-[calc((1lh-0.875rem)/2)]', icon: 10, label: 'text-xs' },
		md: { control: 'size-4 rounded-sm mt-[calc((1lh-1rem)/2)]', icon: 12, label: 'text-sm' },
		lg: { control: 'size-5 rounded mt-[calc((1lh-1.25rem)/2)]', icon: 14, label: 'text-base' }
	};

	/** The checkbox's name: its visible label, or an `aria-label` for a box shown alone. */
	type Name =
		| {
				/** The label's text. */
				label: string;
				children?: never;
				'aria-label'?: never;
		  }
		| {
				/** The label's content, instead of `label`. */
				children: Snippet;
				label?: never;
				'aria-label'?: never;
		  }
		| {
				/** The name of a box shown without a label, for assistive technology. */
				'aria-label': string;
				label?: never;
				children?: never;
		  };

	type Props = Name & {
		/** Classes merged onto the root. */
		class?: string;
		/** The box's and the label's size. */
		size?: 'sm' | 'md' | 'lg';
		/** Checked, unchecked or `indeterminate` (bindable); when unset, `defaultChecked` gives the first state. */
		checked?: boolean | 'indeterminate';
		/** Called with the new state when the box is checked or unchecked. */
		onCheckedChange?: (details: CheckboxCheckedChangeDetails) => void;
		/** Other props of Ark's `Checkbox.Root`, such as `defaultChecked`, `disabled` and `name`. */
		[key: string]: unknown;
	};

	let {
		class: className = '',
		size = 'md',
		label,
		children,
		'aria-label': ariaLabel,
		checked = $bindable(),
		onCheckedChange,
		...rest
	}: Props = $props();

	const sizing = $derived(sizes[size]);
</script>

<Checkbox.Root
	class={cn(
		'relative flex cursor-pointer items-start gap-2 data-disabled:pointer-events-none data-disabled:opacity-50 touch:min-h-touch-target touch:min-w-touch-target touch:items-center',
		sizing.label,
		className
	)}
	data-slot="checkbox"
	{checked}
	onCheckedChange={(details) => {
		checked = details.checked;
		onCheckedChange?.(details);
	}}
	{...rest}
>
	<Checkbox.Control
		class={cn(
			'hit-area peer shrink-0 border border-faint/75 bg-sunken shadow-sm transition-colors outline-none data-focus-visible:ring-[length:var(--focus-ring-width)] data-focus-visible:ring-primary-strong data-focus-visible:ring-offset-[length:var(--focus-ring-offset)] data-focus-visible:ring-offset-background data-invalid:border-danger data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-on-primary data-invalid:data-[state=checked]:border-danger data-invalid:data-[state=checked]:bg-danger data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary data-[state=indeterminate]:text-on-primary data-invalid:data-[state=indeterminate]:border-danger data-invalid:data-[state=indeterminate]:bg-danger data-hover:not-data-invalid:data-[state=unchecked]:border-muted focus-lift:data-focus-visible:[scale:var(--focus-lift-scale)]',
			sizing.control
		)}
	>
		<Checkbox.Indicator class="flex items-center justify-center text-current">
			<MingcuteCheckFill width={sizing.icon} height={sizing.icon} aria-hidden="true" />
		</Checkbox.Indicator>
		<Checkbox.Indicator indeterminate class="flex items-center justify-center text-current">
			<MingcuteMinimizeFill width={sizing.icon} height={sizing.icon} aria-hidden="true" />
		</Checkbox.Indicator>
	</Checkbox.Control>
	{#if label || children}
		<Checkbox.Label>
			{#if children}
				{@render children()}
			{:else}
				{label}
			{/if}
		</Checkbox.Label>
	{/if}
	<Checkbox.HiddenInput aria-label={ariaLabel} />
</Checkbox.Root>
