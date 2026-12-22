<!--
@component
A number field with increment and decrement buttons (Ark NumberInput), drawn as every field of the
kit (`fieldVariants`) at its `size`, with `children` (a hint) under it. `value` binds the text of
the field; without it, Ark's `defaultValue` sets the first value. `translations` names the two
buttons (`incrementLabel`, `decrementLabel`), which show their names as tooltips too, and gives the
field's announced role (`roleDescription`). Ark's `invalid` turns the border danger. A step button
is dimmed while it can't step (the value is at its bound), like the whole field when disabled.
Under the touch density, the buttons sit side by side at the field's end, each 48 px wide, and the
field is at least 10 rem wide, which leaves the text box at least 48 px wide; at any density, a
press on the field's frame focuses its text. `onValueCommit` reports the value as the focus leaves
the field, on Enter, and when a finger that changed it is lifted from a step button: a tap leaves
the field unfocused, so the on-screen keyboard stays closed, and no focus leaves it afterwards.
-->
<script lang="ts">
	import { onMount, type ComponentProps, type Snippet } from 'svelte';
	import {
		NumberInput,
		type NumberInputRootProps,
		type NumberInputValueChangeDetails
	} from '@ark-ui/svelte';
	import MingcuteUpLine from '~icons/mingcute/up-line';
	import MingcuteDownLine from '~icons/mingcute/down-line';
	import { cn } from '#lib/utils.js';
	import { fieldVariants } from '../input/field-variants.js';
	import { focusInputOnFramePress } from '../input/frame-press.js';
	import { fieldSizes, type FieldSize } from '../input/sizes.js';
	import { handFocusToMachine } from '../input/focused-before-hydration.js';
	import { textsTypedBeforeHydration } from '../input/typed-before-hydration.js';
	import Tooltip from '../tooltip/Tooltip.svelte';

	let {
		class: className = '',
		size = 'md',
		label,
		children,
		value = $bindable(),
		onValueChange,
		onValueCommit,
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
		/** The field's text, such as `"5"`, text typed before the page hydrates included. */
		value?: string;
		/** Called on every change of the value, after `value` is updated. */
		onValueChange?: (details: NumberInputValueChangeDetails) => void;
		/**
		 * Called with the value each time it is settled: as the focus leaves the field and on Enter,
		 * whether or not it has changed, and at the end of a touch on a step button that changed it.
		 */
		onValueCommit?: (details: NumberInputValueChangeDetails) => void;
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
	// The text typed into the input before hydration is read once, as the component starts, and
	// kept: the machine starts from it.
	const hydrationKey = `${id}-input`;
	const typed = textsTypedBeforeHydration([hydrationKey]);
	if (typed) value = typed[0];
	// A field the user focused before hydration is handed to the machine once it has started.
	onMount(() => handFocusToMachine([hydrationKey]));

	/** The last change since a step button was pressed; not shown, so not reactive. */
	let stepped: NumberInputValueChangeDetails | undefined;

	/** Commits what a touch on a step button changed. */
	function endStep(event: PointerEvent) {
		if (event.pointerType === 'touch' && stepped) onValueCommit?.(stepped);
		stepped = undefined;
	}

	// Under the touch density the buttons sit side by side and the frame no longer clips them (so
	// their hit areas reach its edges): the last one rounds its own outer corners.
	const lastStepRadius: Record<FieldSize, string> = {
		sm: 'touch:rounded-r-[calc(var(--radius-md)-1px)]',
		md: 'touch:rounded-r-[calc(var(--radius-lg)-1px)]',
		lg: 'touch:rounded-r-[calc(var(--radius-lg)-1px)]'
	};
</script>

<NumberInput.Root
	ids={{ ...appIds, ...ids }}
	translations={arkTranslations}
	class={cn('flex min-w-12 flex-col gap-1.5 touch:min-w-40', className)}
	data-slot="number-input"
	{value}
	onValueChange={(details) => {
		value = details.value;
		stepped = details;
		onValueChange?.(details);
	}}
	{onValueCommit}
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
			className: 'group/control items-stretch gap-0 overflow-hidden px-0 touch:overflow-visible'
		})}
		data-field-frame
		onpointerdown={focusInputOnFramePress}
	>
		<NumberInput.Input
			data-hydration-key={hydrationKey}
			aria-roledescription={roleDescription}
			class={cn(
				'min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted disabled:cursor-not-allowed',
				fieldSizes[size].padding
			)}
		/>
		<!-- A step button at its bound is dimmed, but not again inside a disabled field, which is. -->
		<div
			role="presentation"
			class="flex shrink-0 flex-col border-l border-border touch:flex-row"
			onpointerdowncapture={() => (stepped = undefined)}
			onpointerup={endStep}
			onpointercancel={endStep}
		>
			<Tooltip
				content={translations.incrementLabel}
				triggerId={ids.incrementTrigger}
				positioning={{ placement: 'right' }}
			>
				{#snippet trigger(props)}
					<NumberInput.IncrementTrigger
						{...props}
						class="hit-area flex flex-1 items-center justify-center px-1.5 text-muted transition-colors outline-none hover:bg-hover hover:text-fg disabled:pointer-events-none disabled:not-group-data-disabled/control:opacity-50 touch:w-touch-target touch:flex-none"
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
						class={cn(
							'hit-area flex flex-1 items-center justify-center border-t border-border px-1.5 text-muted transition-colors outline-none hover:bg-hover hover:text-fg disabled:pointer-events-none disabled:not-group-data-disabled/control:opacity-50',
							// Its hit area stays inside its own box, past the border it gains: centred on what lies
							// inside its borders, it would cover half a pixel of the other button.
							'touch:w-touch-target touch:flex-none touch:border-t-0 touch:border-l touch:before:w-full',
							lastStepRadius[size]
						)}
					>
						<MingcuteDownLine class="size-3" aria-hidden="true" />
					</NumberInput.DecrementTrigger>
				{/snippet}
			</Tooltip>
		</div>
	</NumberInput.Control>
	{@render children?.()}
</NumberInput.Root>
