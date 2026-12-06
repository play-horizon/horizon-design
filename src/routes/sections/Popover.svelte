<!--
@component
Docs: Popover. A playground over every prop (title, or the label that names it without one,
description, footer, the close button, an icon trigger with its required label, the surface, the
placement and Ark's focus and dismissal options), then a popover with a form and text close
buttons, one opened by an icon with its close button, a frosted one, and one whose long title
wraps beside its close button.
-->
<script lang="ts">
	import { buttonVariants, iconButtonVariants } from '#lib/components/button/index.js';
	import { Card } from '#lib/components/card/index.js';
	import { Input } from '#lib/components/input/index.js';
	import { Popover, PopoverClose } from '#lib/components/popover/index.js';
	import MingcuteFilter2Line from '~icons/mingcute/filter-2-line';
	import MingcuteLayout4Line from '~icons/mingcute/layout-4-line';
	import Playground from '../playground/Playground.svelte';
	import { boolean, choice, text } from '../playground/controls';

	const placements = [
		'bottom',
		'bottom-start',
		'bottom-end',
		'top',
		'top-start',
		'top-end',
		'left',
		'right'
	] as const;
</script>

{#snippet sizeFields(prefix: string)}
	<div class="grid gap-2">
		<div class="grid grid-cols-3 items-center gap-4">
			<label for="{prefix}-width" class="text-sm text-muted">Width</label>
			<Input id="{prefix}-width" size="sm" class="col-span-2" value="100px" />
		</div>
		<div class="grid grid-cols-3 items-center gap-4">
			<label for="{prefix}-height" class="text-sm text-muted">Height</label>
			<Input id="{prefix}-height" size="sm" class="col-span-2" value="auto" />
		</div>
	</div>
{/snippet}

{#snippet cancelAndApply()}
	<PopoverClose class={buttonVariants({ variant: 'ghost', size: 'sm' })}>Cancel</PopoverClose>
	<PopoverClose class={buttonVariants({ variant: 'primary', size: 'sm' })}>Apply</PopoverClose>
{/snippet}

<div class="grid gap-4">
	<Playground
		description="An icon trigger (triggerIcon) requires its triggerLabel: its name and its tooltip. closeLabel adds a close button. Without a title, label names the popover."
		controls={{
			title: text('Layer size'),
			label: text('Layer size'),
			description: text('The width and height of the layer.'),
			footer: boolean(true),
			showClose: boolean(),
			closeLabel: text('Close'),
			iconOnly: boolean(),
			triggerLabel: text('Resize'),
			frosted: boolean(),
			placement: choice(placements),
			modal: boolean(),
			autoFocus: boolean(true),
			closeOnInteractOutside: boolean(true),
			closeOnEscape: boolean(true)
		}}
	>
		{#snippet example(values)}
			{#snippet textTrigger()}
				<MingcuteLayout4Line class="size-4" aria-hidden="true" />
				{values.triggerLabel}
			{/snippet}
			{#snippet iconTrigger()}
				<MingcuteLayout4Line class="size-4" aria-hidden="true" />
			{/snippet}
			<Popover
				{...values.title ? { title: values.title } : { label: values.label }}
				description={values.description || undefined}
				closeLabel={values.showClose ? values.closeLabel : undefined}
				{...values.iconOnly
					? { triggerIcon: iconTrigger, triggerLabel: values.triggerLabel }
					: { trigger: textTrigger }}
				triggerClass={values.iconOnly
					? iconButtonVariants()
					: buttonVariants({ variant: 'default' })}
				frosted={values.frosted}
				positioning={{ placement: values.placement }}
				modal={values.modal}
				autoFocus={values.autoFocus}
				closeOnInteractOutside={values.closeOnInteractOutside}
				closeOnEscape={values.closeOnEscape}
				footer={values.footer ? cancelAndApply : undefined}
			>
				{@render sizeFields('playground')}
			</Popover>
		{/snippet}
	</Playground>
	<Card title="Variants">
		<div class="flex flex-wrap items-center gap-3">
			<Popover
				title="Layer size"
				description="The width and height of the layer."
				triggerClass={buttonVariants({ variant: 'default' })}
			>
				{#snippet trigger()}
					<MingcuteLayout4Line class="size-4" aria-hidden="true" />
					With a form
				{/snippet}
				{@render sizeFields('form')}
				{#snippet footer()}
					<PopoverClose class={buttonVariants({ variant: 'primary', size: 'sm' })}>
						Done
					</PopoverClose>
				{/snippet}
			</Popover>
			<Popover
				title="Filters"
				triggerLabel="Filters"
				triggerClass={iconButtonVariants()}
				closeLabel="Close the filters"
			>
				{#snippet triggerIcon()}
					<MingcuteFilter2Line class="size-4" aria-hidden="true" />
				{/snippet}
				<p class="text-sm text-muted">An icon trigger and the close button, each with a tooltip.</p>
			</Popover>
			<Popover
				title="Frosted"
				description="A translucent surface, for overlays above busy content."
				frosted
				triggerClass={buttonVariants({ variant: 'tint' })}
			>
				{#snippet trigger()}Frosted{/snippet}
			</Popover>
			<Popover
				title="Layer size and position, in pixels from the top left corner of the canvas"
				description="A long title wraps onto more lines, clear of the close button."
				closeLabel="Close"
				triggerClass={buttonVariants({ variant: 'default' })}
			>
				{#snippet trigger()}Long title{/snippet}
			</Popover>
		</div>
	</Card>
</div>
