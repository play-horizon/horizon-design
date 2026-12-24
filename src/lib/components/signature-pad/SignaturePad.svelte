<!--
@component
A pad to draw a signature or a sketch (Ark SignaturePad), with a clear button, a `Button` of size
`sm`, off while nothing is drawn or the pad is read-only or disabled (it stays in place and
focusable, `aria-disabled`, and keeps focus once it has cleared the pad). Keyboard focus on the pad
turns its border primary with the soft ring of a field. `label` shows above the pad and names it (a
click on it focuses the pad without drawing a focus ring), `roleDescription` is the role it is
announced as, and `clearLabel` names the clear button. `disabled` dims the pad and `readOnly` keeps
it as it is; in a form, Ark's `name` submits the drawn paths as JSON.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { SignaturePad } from '@ark-ui/svelte';
	import { cn } from '#lib/utils.js';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { buttonVariants } from '../button/button-variants';
	import { focusableDisabled } from '#lib/focus/focusable-disabled.js';

	let {
		class: className = '',
		label,
		roleDescription,
		clearLabel,
		readOnly = false,
		disabled = false,
		children,
		...rest
	}: {
		/** Classes added to the root, around the label, the pad and the button. */
		class?: string;
		/** The pad's label, such as "Signature". */
		label: string;
		/** The role the pad is announced as, such as "signature pad". */
		roleDescription: string;
		/** The clear button's text, such as "Clear". */
		clearLabel: string;
		/** Keeps the drawing as it is: the pad takes no stroke and the clear button is off. */
		readOnly?: boolean;
		/** Turns the pad off: dimmed, it takes no stroke, and the clear button is off. */
		disabled?: boolean;
		/** Content after the clear button, such as a hint. */
		children?: Snippet;
		/** Other props of Ark's `SignaturePad.Root`. */
		[key: string]: unknown;
	} = $props();

	let pad = $state<HTMLElement | null>(null);

	/**
	 * Focuses the pad on a click on its label, as Ark does, but without a focus ring, which Chrome
	 * would otherwise draw when the focus before the click came from the keyboard. It runs before
	 * Ark's handler, which leaves a prevented click alone.
	 */
	function focusPad(event: MouseEvent) {
		event.preventDefault();
		pad?.focus({ preventScroll: true, focusVisible: false });
	}
</script>

<SignaturePad.Root
	class={cn('flex flex-col gap-1.5', className)}
	data-slot="signature-pad"
	translations={{ control: label, clearTrigger: clearLabel }}
	{readOnly}
	{disabled}
	{...rest}
>
	<SignaturePad.Label class="text-sm font-medium text-fg" onclickcapture={focusPad}>
		{label}
	</SignaturePad.Label>
	<SignaturePad.Control
		bind:ref={pad}
		aria-roledescription={roleDescription}
		class={cn(
			'relative h-40 w-full cursor-crosshair overflow-hidden rounded-xl border border-border bg-surface transition-[border-color,box-shadow] data-disabled:cursor-not-allowed data-disabled:opacity-50',
			focusRing.field
		)}
	>
		<SignaturePad.Context>
			{#snippet render(api)}
				{@const current = api().currentPath}
				<!-- Drawn here rather than by Ark's Segment, which gives the drawing a fixed English
				     <title>, shown by browsers as a tooltip; the control already names the pad, so the
				     drawing is hidden from assistive technology. Strokes are only ever added at the end or
				     all cleared, so a stroke's index keys it. -->
				<svg
					{...api().getSegmentProps()}
					aria-hidden="true"
					class="absolute inset-0 [&_path]:fill-fg [&_path]:stroke-none"
				>
					{#each api().paths as path, index (index)}
						<path {...api().getSegmentPathProps({ path })} />
					{/each}
					{#if current}
						<path {...api().getSegmentPathProps({ path: current })} />
					{/if}
				</svg>
			{/snippet}
		</SignaturePad.Context>
		<SignaturePad.Guide
			class="absolute right-4 bottom-3 left-4 h-px border-b border-dashed border-border text-xs text-muted"
		/>
	</SignaturePad.Control>
	<SignaturePad.Context>
		{#snippet render(api)}
			{@const off = api().empty || readOnly || disabled}
			<!-- Ark hides the button while the pad is empty: what follows would move as strokes come
			     and go, and the button would lose focus once it cleared the pad. It stays, marked
			     `aria-disabled`, which keeps it focusable; Ark would still clear a read-only or disabled pad. -->
			<div class="flex justify-end">
				<SignaturePad.ClearTrigger
					hidden={false}
					{...focusableDisabled(off)}
					class={buttonVariants({ size: 'sm', disabled: off })}
				>
					{clearLabel}
				</SignaturePad.ClearTrigger>
			</div>
			<SignaturePad.HiddenInput value={JSON.stringify(api().paths)} />
		{/snippet}
	</SignaturePad.Context>
	{@render children?.()}
</SignaturePad.Root>
