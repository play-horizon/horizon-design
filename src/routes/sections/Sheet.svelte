<!--
@component
Docs: Sheet. A playground over every prop (the side, the title or the label that names it without
one, description and footer, the close button and its tooltip, an icon trigger with its required
label, the surface and Ark's dismissal options), then a sheet from each side, a frosted one, one
opened by an icon, one that focuses its first field, one whose long content scrolls, and one that
holds a menu and a context menu.
-->
<script lang="ts">
	import { Button, buttonVariants, iconButtonVariants } from '#lib/components/button/index.js';
	import { Card } from '#lib/components/card/index.js';
	import { ContextMenu } from '#lib/components/context-menu/index.js';
	import { Field } from '#lib/components/field/index.js';
	import { Input } from '#lib/components/input/index.js';
	import { Menu, MenuItem } from '#lib/components/menu/index.js';
	import { Sheet } from '#lib/components/sheet/index.js';
	import { Switch } from '#lib/components/switch/index.js';
	import MingcuteMenuLine from '~icons/mingcute/menu-line';
	import Playground from '../playground/Playground.svelte';
	import { boolean, choice, text } from '../playground/controls';

	const sides = ['top', 'right', 'bottom', 'left'] as const;

	let open = $state(false);

	// Enough of them to scroll in any window.
	const notifications = Array.from({ length: 40 }, (_, index) => `Notify me of event ${index + 1}`);
</script>

{#snippet closeFooter()}
	<Button variant="primary" onclick={() => (open = false)}>Done</Button>
{/snippet}

<div class="grid gap-4">
	<Playground
		description="An icon trigger (triggerIcon) requires its triggerLabel: its name and its tooltip. Without a title, label names the sheet."
		controls={{
			side: choice(sides, 'right'),
			title: text('Filters'),
			label: text('Filters'),
			description: text('Narrow the games you see.'),
			footer: boolean(true),
			showClose: boolean(true),
			closeLabel: text('Close'),
			iconOnly: boolean(),
			triggerLabel: text('Show filters'),
			frosted: boolean(),
			closeOnInteractOutside: boolean(true),
			closeOnEscape: boolean(true)
		}}
	>
		{#snippet example(values)}
			{#snippet textTrigger()}
				<MingcuteMenuLine class="size-4" aria-hidden="true" />
				{values.triggerLabel}
			{/snippet}
			{#snippet iconTrigger()}
				<MingcuteMenuLine class="size-4" aria-hidden="true" />
			{/snippet}
			<Sheet
				bind:open
				side={values.side}
				{...values.title ? { title: values.title } : { label: values.label }}
				description={values.description || undefined}
				showClose={values.showClose}
				closeLabel={values.closeLabel}
				{...values.iconOnly
					? { triggerIcon: iconTrigger, triggerLabel: values.triggerLabel }
					: { trigger: textTrigger }}
				triggerClass={values.iconOnly
					? iconButtonVariants()
					: buttonVariants({ variant: 'default' })}
				frosted={values.frosted}
				closeOnInteractOutside={values.closeOnInteractOutside}
				closeOnEscape={values.closeOnEscape}
				footer={values.footer ? closeFooter : undefined}
			>
				<p class="text-sm text-muted">The content scrolls when it is taller than the sheet.</p>
			</Sheet>
		{/snippet}
	</Playground>
	<Card title="Sides and surfaces">
		<div class="flex flex-wrap items-center gap-3">
			{#each sides as side (side)}
				<Sheet
					{side}
					closeLabel="Close"
					title="From the {side}"
					description="Slides in from the {side} of the window."
					triggerClass={buttonVariants({ variant: 'default' })}
				>
					{#snippet trigger()}Open from the {side}{/snippet}
					<p class="text-sm text-muted">Great for side panels and mobile action sheets.</p>
				</Sheet>
			{/each}
			<Sheet
				frosted
				closeLabel="Close"
				title="Frosted"
				description="A translucent surface, for overlays above busy content."
				triggerClass={buttonVariants({ variant: 'tint' })}
			>
				{#snippet trigger()}Frosted{/snippet}
			</Sheet>
			<Sheet
				side="left"
				closeLabel="Close the menu"
				title="Menu"
				triggerLabel="Open the menu"
				triggerClass={iconButtonVariants()}
			>
				{#snippet triggerIcon()}<MingcuteMenuLine class="size-4" aria-hidden="true" />{/snippet}
				<p class="text-sm text-muted">An icon trigger, named by its tooltip.</p>
			</Sheet>
			<Sheet
				closeLabel="Close"
				title="Rename the world"
				description="Opened, the sheet focuses its first field, never the close button."
				triggerClass={buttonVariants({ variant: 'default' })}
			>
				{#snippet trigger()}First focus{/snippet}
				<Field label="Name">
					<Input value="Sunken City" />
				</Field>
				{#snippet footer()}
					<Button variant="primary">Rename</Button>
				{/snippet}
			</Sheet>
		</div>
	</Card>
	<Card title="Long content" description="The body scrolls, under the title.">
		<Sheet
			closeLabel="Close"
			title="Notifications"
			triggerClass={buttonVariants({ variant: 'default' })}
		>
			{#snippet trigger()}Choose the notifications{/snippet}
			<div class="grid gap-3">
				{#each notifications as notification (notification)}
					<Switch label={notification} />
				{/each}
			</div>
		</Sheet>
	</Card>
	<Card title="Menus inside" description="They open over the sheet.">
		<Sheet closeLabel="Close" title="World" triggerClass={buttonVariants({ variant: 'default' })}>
			{#snippet trigger()}Open the world{/snippet}
			<div class="grid justify-items-start gap-3">
				<Menu triggerClass={buttonVariants({ variant: 'default' })}>
					{#snippet trigger()}Actions{/snippet}
					<MenuItem value="rename">Rename</MenuItem>
					<MenuItem value="copy">Copy</MenuItem>
				</Menu>
				<ContextMenu
					label="Terrain"
					groups={[{ id: 'terrain', items: [{ id: 'delete', label: 'Delete the terrain' }] }]}
				>
					<p class="p-3 text-sm text-muted">Right-click the terrain.</p>
				</ContextMenu>
			</div>
		</Sheet>
	</Card>
</div>
