<!--
@component
A number field with increment and decrement buttons (Ark NumberInput), drawn as every field of the
kit (`fieldVariants`) at its `size`, with `children` (a hint) under it. `value` binds the text of
the field; without it, Ark's `defaultValue` sets the first value. `translations` names the two
buttons (`incrementLabel`, `decrementLabel`), which show their names as tooltips too, and gives the
field's announced role (`roleDescription`). Ark's `invalid` turns the border danger. A step button
is dimmed while it can't step (the value is at its bound), like the whole field when disabled.
-->
<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import {
		NumberInput,
		type NumberInputRootProps,
		type NumberInputValueChangeDetails
	} from '@ark-ui/svelte';
	import MingcuteUpLine from '~icons/mingcute/up-line';
	import MingcuteDownLine from '~icons/mingcute/down-line';
	import { cn } from '#lib/utils.js';
	import { fieldVariants } from '../input/field-variants.js';
	import { fieldSizes, type FieldSize } from '../input/sizes.js';
	import Tooltip from '../tooltip/Tooltip.svelte';

	let {
		class: className = '',
		size = 'md',
		label,
		children,
		value = $bindable(),
		onValueChange,
		translations,
		ids: appIds,
		...rest
	}: {
		/** Classes added to the root, around the label, the field and the hint. */
		class?: string;
		/** The field's height, radius, padding and text size. */
		size?: FieldSize;
		/** The field's label, tied to the input. */
		label?: string;
		/** Content under the field, such as a hint. */
		children?: Snippet;
		/** The field's text, such as `"5"`. */
		value?: string;
		/** Called on every change of the value, after `value` is updated. */
		onValueChange?: (details: NumberInputValueChangeDetails) => void;
		/**
		 * Names of the step buttons (`incrementLabel`, `decrementLabel`), the role the field is
		 * announced as (`roleDescription`, such as "number field"), and optionally `valueText`, the
		 * value as announced.
		 */
		translations: Required<
			Pick<NonNullable<NumberInputRootProps['translations']>, 'incrementLabel' | 'decrementLabel'>
		> &
			NonNullable<NumberInputRootProps['translations']> & { roleDescription: string };
		/** Ark's `ids`, merged with the ids the kit gives the buttons it adds a tooltip to, which win. */
		ids?: ComponentProps<typeof NumberInput.Root>['ids'];
		/** Other props of Ark's `NumberInput.Root`. */
		[key: string]: unknown;
	} = $props();

	const { roleDescription, ...arkTranslations } = $derived(translations);
	// Each step button is also its tooltip's trigger, so both must know it by the same id.
	const id = $props.id();
	const ids = { incrementTrigger: `${id}-increment`, decrementTrigger: `${id}-decrement` };
</script>

<NumberInput.Root
	ids={{ ...appIds, ...ids }}
	translations={arkTranslations}
	class={cn('flex min-w-12 flex-col gap-1.5', className)}
	data-slot="number-input"
	{value}
	onValueChange={(details) => {
		value = details.value;
		onValueChange?.(details);
	}}
	{...rest}
>
	{#if label}
		<NumberInput.Label class="text-sm font-medium" data-slot="number-input-label">
			{label}
		</NumberInput.Label>
	{/if}
	<!-- The input carries the side padding, so the step buttons reach the field's edge. -->
	<NumberInput.Control
		class={fieldVariants({
			size,
			frame: true,
			className: 'group/control items-stretch gap-0 overflow-hidden px-0'
		})}
	>
		<NumberInput.Input
			aria-roledescription={roleDescription}
			class={cn(
				'min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted disabled:cursor-not-allowed',
				fieldSizes[size].padding
			)}
		/>
		<!-- A step button at its bound is dimmed, but not again inside a disabled field, which is. -->
		<div class="flex shrink-0 flex-col border-l border-border">
			<Tooltip
				content={translations.incrementLabel}
				triggerId={ids.incrementTrigger}
				positioning={{ placement: 'right' }}
			>
				{#snippet trigger(props)}
					<NumberInput.IncrementTrigger
						{...props}
						class="flex flex-1 items-center justify-center px-1.5 text-muted transition-colors outline-none hover:bg-hover hover:text-fg disabled:pointer-events-none disabled:not-group-data-disabled/control:opacity-50"
					>
						<MingcuteUpLine class="size-3" aria-hidden="true" />
					</NumberInput.IncrementTrigger>
				{/snippet}
			</Tooltip>
			<Tooltip
				content={translations.decrementLabel}
				triggerId={ids.decrementTrigger}
				positioning={{ placement: 'right' }}
			>
				{#snippet trigger(props)}
					<NumberInput.DecrementTrigger
						{...props}
						class="flex flex-1 items-center justify-center border-t border-border px-1.5 text-muted transition-colors outline-none hover:bg-hover hover:text-fg disabled:pointer-events-none disabled:not-group-data-disabled/control:opacity-50"
					>
						<MingcuteDownLine class="size-3" aria-hidden="true" />
					</NumberInput.DecrementTrigger>
				{/snippet}
			</Tooltip>
		</div>
	</NumberInput.Control>
	{@render children?.()}
</NumberInput.Root>
