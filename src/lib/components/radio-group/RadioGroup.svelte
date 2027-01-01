<!--
@component
A group of radio buttons to choose one option (Ark RadioGroup): from `items`, or Ark's
`RadioGroup.Item` parts in `children`. `value` binds the chosen option; without it, Ark's
`defaultValue` sets the first one. The group's name is required: its visible `label`, or an
`aria-label` when it shows none. Under the pointer, an unchosen circle's border turns stronger.
Ark's `orientation="horizontal"` lays the options out in a row, and its `invalid` turns the circles
danger. Each circle is centred on its label's first line. At touch density it sits in the
middle of the option and the keyboard focus ring surrounds the label as well as the circle.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { RadioGroup, type RadioGroupValueChangeDetails } from '@ark-ui/svelte';
	import { cn } from '#lib/utils.js';

	/** One option: its value, its label (text or a snippet) and whether it can be chosen. */
	type Item = { value: string; label: string | Snippet; disabled?: boolean };

	type SizeConfig = { control: string; dot: string; label: string };

	// An option's text size is set on the option, so its circle's `1lh` is the label's line height:
	// the top margin centres the circle on the label's first line.
	const sizes: Record<'sm' | 'md' | 'lg', SizeConfig> = {
		sm: { control: 'size-3.5 mt-[calc((1lh-0.875rem)/2)]', dot: 'size-1.5', label: 'text-xs' },
		md: { control: 'size-4 mt-[calc((1lh-1rem)/2)]', dot: 'size-2', label: 'text-sm' },
		lg: { control: 'size-5 mt-[calc((1lh-1.25rem)/2)]', dot: 'size-2.5', label: 'text-base' }
	};

	/** The group's name: its visible label, or an `aria-label` when it shows none. */
	type Name =
		| {
				/** The group's label, which names it. */
				label: string;
				'aria-label'?: never;
		  }
		| {
				/** The group's name, for assistive technology, when it shows no label. */
				'aria-label': string;
				label?: never;
		  };

	type Props = Name & {
		/** Classes added to the group. */
		class?: string;
		/** The size of the circles and of the text. */
		size?: 'sm' | 'md' | 'lg';
		/** The options; without them, `children` renders Ark's parts. */
		items?: Item[];
		/** Ark's `RadioGroup.Item` parts, used when there are no `items`. */
		children?: Snippet;
		/** The chosen option's value; `null` when none is. */
		value?: string | null;
		/** Called on every change of the value, after `value` is updated. */
		onValueChange?: (details: RadioGroupValueChangeDetails) => void;
		/** Other props of Ark's `RadioGroup.Root`. */
		[key: string]: unknown;
	};

	let {
		class: className = '',
		size = 'md',
		label,
		items,
		children,
		value = $bindable(),
		onValueChange,
		...rest
	}: Props = $props();

	const sizeClasses = $derived(sizes[size]);
</script>

<RadioGroup.Root
	class={cn('group/radio-group flex flex-col gap-1.5', className)}
	data-slot="radio-group"
	{value}
	onValueChange={(details) => {
		value = details.value;
		onValueChange?.(details);
	}}
	{...rest}
>
	{#if label}
		<RadioGroup.Label class={cn('font-medium', sizeClasses.label)} data-slot="radio-group-label">
			{label}
		</RadioGroup.Label>
	{/if}
	<div
		class="flex flex-col gap-3 group-data-[orientation=horizontal]/radio-group:flex-row group-data-[orientation=horizontal]/radio-group:flex-wrap group-data-[orientation=horizontal]/radio-group:gap-x-5"
	>
		{#if items}
			{#each items as item (item.value)}
				<RadioGroup.Item
					value={item.value}
					disabled={item.disabled}
					class={cn(
						'relative flex items-start gap-2 data-disabled:cursor-not-allowed data-disabled:opacity-50 touch:min-h-touch-target touch:min-w-touch-target touch:items-center touch:rounded-md touch:data-focus-visible:ring-[length:var(--focus-ring-width)] touch:data-focus-visible:ring-primary-strong touch:data-focus-visible:ring-offset-[length:var(--focus-ring-offset)] touch:data-focus-visible:ring-offset-background',
						sizeClasses.label
					)}
					data-slot="radio-group-item"
				>
					<RadioGroup.ItemControl
						class={cn(
							'hit-area group relative aspect-square rounded-full border border-faint/75 bg-sunken transition-colors outline-none not-touch:data-focus-visible:ring-[length:var(--focus-ring-width)] not-touch:data-focus-visible:ring-primary-strong not-touch:data-focus-visible:ring-offset-[length:var(--focus-ring-offset)] not-touch:data-focus-visible:ring-offset-background data-invalid:border-danger data-[state=checked]:border-primary data-[state=checked]:bg-primary data-invalid:data-[state=checked]:bg-danger data-hover:not-data-disabled:not-data-invalid:data-[state=unchecked]:border-muted focus-lift:data-focus-visible:[scale:var(--focus-lift-scale)]',
							sizeClasses.control
						)}
					>
						<div
							class={cn(
								'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 scale-0 rounded-full bg-paper transition-transform group-data-[state=checked]:scale-100',
								sizeClasses.dot
							)}
						></div>
					</RadioGroup.ItemControl>
					{#if typeof item.label === 'string'}
						<RadioGroup.ItemText>{item.label}</RadioGroup.ItemText>
					{:else}
						<RadioGroup.ItemText class="contents">{@render item.label()}</RadioGroup.ItemText>
					{/if}
					<RadioGroup.ItemHiddenInput />
				</RadioGroup.Item>
			{/each}
		{:else}
			{@render children?.()}
		{/if}
	</div>
</RadioGroup.Root>
