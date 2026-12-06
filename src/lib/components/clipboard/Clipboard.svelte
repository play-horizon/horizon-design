<!--
@component
Copies a value to the clipboard, showing it in a read-only text field, with a copy button that
confirms the copy (Ark Clipboard). The field behaves as a text input: focusing it selects the whole
value, and a long value is cut at the field's end and scrolls (arrow keys, a drag, the wheel). The
field is named by `label`, shown above it unless `hideLabel`. Ark `translations` name the button
(`triggerLabel`), and the button, which has no text, shows the same name in a tooltip, before and
after the copy. The field and the button are as high as an `md` control.
-->
<script lang="ts">
	import { Clipboard, type ClipboardRootProps } from '@ark-ui/svelte';
	import { cn } from '#lib/utils.js';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import Tooltip from '../tooltip/Tooltip.svelte';
	import MingcuteCopy2Line from '~icons/mingcute/copy-2-line';
	import MingcuteCheckLine from '~icons/mingcute/check-line';

	let {
		value,
		label,
		hideLabel = false,
		translations,
		class: className = '',
		...rest
	}: {
		/** The text copied, and shown. */
		value: string;
		/** The field's name, such as "Invite link", shown above it. */
		label: string;
		/** Keeps `label` for assistive technology only, without showing it above the field. */
		hideLabel?: boolean;
		/**
		 * `triggerLabel(copied)` names the copy button, before and after the copy: its accessible
		 * name and its tooltip.
		 */
		translations: Required<NonNullable<ClipboardRootProps['translations']>>;
		/** Classes merged onto the root. */
		class?: string;
		/** Other props of Ark's `Clipboard.Root`, such as `onStatusChange` and `timeout`. */
		[key: string]: unknown;
	} = $props();
</script>

<Clipboard.Root
	{value}
	{translations}
	class={cn('flex min-w-0 flex-col gap-1.5', className)}
	data-slot="clipboard"
	{...rest}
>
	<Clipboard.Label
		class={cn('mb-1 block text-sm font-medium text-fg', hideLabel && 'sr-only')}
		data-slot="clipboard-label"
	>
		{label}
	</Clipboard.Label>
	<Clipboard.Control class="flex min-w-0 items-center gap-2" data-slot="clipboard-control">
		<!-- A focused text field keeps its ring, as `Input`'s does. -->
		<Clipboard.Input
			class={cn(
				'h-control-md min-w-0 flex-1 rounded-lg border border-border bg-sunken px-2.5 text-sm text-fg transition-[border-color,box-shadow]',
				focusRing.field
			)}
			data-slot="clipboard-input"
		/>
		<Clipboard.Context>
			{#snippet render(clipboard)}
				{@const name = translations.triggerLabel(clipboard().copied)}
				<!-- Kept open on click, so the tooltip turns to the copied label under the pointer. -->
				<Tooltip content={name} closeOnClick={false}>
					{#snippet trigger(props)}
						<Clipboard.Trigger
							{...props}
							aria-label={name}
							class={cn(
								'hit-area relative inline-flex size-control-md shrink-0 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:bg-hover hover:text-fg',
								focusRing.control
							)}
							data-slot="clipboard-trigger"
						>
							<Clipboard.Indicator>
								<MingcuteCopy2Line class="size-4" aria-hidden="true" />
								{#snippet copied()}
									<MingcuteCheckLine class="size-4 text-success" aria-hidden="true" />
								{/snippet}
							</Clipboard.Indicator>
						</Clipboard.Trigger>
					{/snippet}
				</Tooltip>
			{/snippet}
		</Clipboard.Context>
	</Clipboard.Control>
</Clipboard.Root>
