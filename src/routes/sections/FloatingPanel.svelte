<!--
@component
Docs: FloatingPanel. A playground over its texts, surface, size and how it moves and resizes,
then a resizable panel, one opened by an icon named by its label, a fixed-size one opened from
outside (`bind:open`), a frosted one, one whose long title wraps beside the close button, one whose
long content scrolls, and one the app keeps open while a switch says so.
-->
<script lang="ts">
	import { Button, buttonVariants, iconButtonVariants } from '#lib/components/button/index.js';
	import { Card } from '#lib/components/card/index.js';
	import { FloatingPanel } from '#lib/components/floating-panel/index.js';
	import { Switch } from '#lib/components/switch/index.js';
	import MingcuteEdit2Line from '~icons/mingcute/edit-2-line';
	import MingcuteLayoutLine from '~icons/mingcute/layout-line';
	import MingcuteSettings3Line from '~icons/mingcute/settings-3-line';
	import Playground from '../playground/Playground.svelte';
	import { boolean, number, text } from '../playground/controls';

	let layersOpen = $state(false);
	let nameOpen = $state(false);
	let isKept = $state(true);

	// Enough of them to scroll in any window.
	const notifications = Array.from({ length: 40 }, (_, index) => `Notify me of event ${index + 1}`);
</script>

<div class="grid gap-4">
	<Playground
		description="Open the panel, then drag its header and pull its edges."
		controls={{
			title: text('Inspector'),
			closeLabel: text('Close'),
			frosted: boolean(),
			draggable: boolean(true),
			resizable: boolean(true),
			lockAspectRatio: boolean(),
			allowOverflow: boolean(true),
			closeOnEscape: boolean(true),
			width: number(320, { min: 200, max: 640, step: 10 }),
			height: number(240, { min: 120, max: 480, step: 10 })
		}}
	>
		{#snippet example(values)}
			<!-- defaultSize is read once, when the panel mounts. -->
			{#key `${values.width}x${values.height}`}
				<FloatingPanel
					title={values.title}
					closeLabel={values.closeLabel}
					frosted={values.frosted}
					draggable={values.draggable}
					resizable={values.resizable}
					lockAspectRatio={values.lockAspectRatio}
					allowOverflow={values.allowOverflow}
					closeOnEscape={values.closeOnEscape}
					defaultSize={{ width: values.width, height: values.height }}
					minSize={{ width: 200, height: 120 }}
					triggerClass={buttonVariants({ variant: 'default' })}
				>
					{#snippet trigger()}
						<MingcuteLayoutLine class="size-4" aria-hidden="true" />
						Open the panel
					{/snippet}
					<p class="text-sm text-muted">The selected object's properties.</p>
				</FloatingPanel>
			{/key}
		{/snippet}
	</Playground>
	<div class="grid gap-4 md:grid-cols-3">
		<Card title="Resizable" description="Dragged by its header, resized by its edges.">
			<FloatingPanel
				closeLabel="Close"
				title="Settings"
				defaultSize={{ width: 320, height: 220 }}
				triggerClass={buttonVariants({ variant: 'default' })}
			>
				{#snippet trigger()}Open the settings{/snippet}
				<p class="text-sm text-muted">Drag the header to move this panel around the screen.</p>
			</FloatingPanel>
		</Card>
		<Card
			title="Icon trigger"
			description="triggerIcon with triggerLabel, required: the button's name and its tooltip."
		>
			<FloatingPanel
				closeLabel="Close"
				title="Inspector"
				defaultSize={{ width: 320, height: 220 }}
				triggerLabel="Open the inspector"
				triggerClass={iconButtonVariants({ variant: 'default' })}
			>
				{#snippet triggerIcon()}<MingcuteSettings3Line aria-hidden="true" />{/snippet}
				<p class="text-sm text-muted">The selected object's properties.</p>
			</FloatingPanel>
		</Card>
		<Card title="Opened from outside" description="Fixed size, opened with bind:open.">
			<Button onclick={() => (layersOpen = true)}>Show the layers</Button>
			<FloatingPanel
				bind:open={layersOpen}
				closeLabel="Close"
				title="Layers"
				resizable={false}
				defaultSize={{ width: 260, height: 180 }}
			>
				<p class="text-sm text-muted">Terrain, props and lights.</p>
			</FloatingPanel>
		</Card>
		<Card title="Frosted" description="A translucent, blurred surface, over a game.">
			<FloatingPanel
				frosted
				closeLabel="Close"
				title="Chat"
				defaultSize={{ width: 300, height: 220 }}
				triggerClass={buttonVariants({ variant: 'default' })}
			>
				{#snippet trigger()}Open the chat{/snippet}
				<p class="text-sm text-muted">Nova: see you at the finish line.</p>
			</FloatingPanel>
		</Card>
		<Card title="Long title" description="The title wraps beside the close button.">
			<FloatingPanel
				closeLabel="Close"
				title="Properties of the selected object and of every one of its children"
				defaultSize={{ width: 280, height: 200 }}
				triggerClass={buttonVariants({ variant: 'default' })}
			>
				{#snippet trigger()}Open the properties{/snippet}
				<p class="text-sm text-muted">Position, rotation and scale.</p>
			</FloatingPanel>
		</Card>
		<Card title="Long content" description="The body scrolls, under the title.">
			<FloatingPanel
				closeLabel="Close"
				title="Notifications"
				defaultSize={{ width: 300, height: 220 }}
				triggerClass={buttonVariants({ variant: 'default' })}
			>
				{#snippet trigger()}Choose the notifications{/snippet}
				<div class="grid gap-3">
					{#each notifications as notification (notification)}
						<Switch label={notification} />
					{/each}
				</div>
			</FloatingPanel>
		</Card>
		<Card
			title="Kept open"
			description="The app refuses to close it, with a setter of bind:open, while the switch is on."
		>
			<FloatingPanel
				bind:open={() => nameOpen, (open) => (nameOpen = open || isKept)}
				closeLabel="Close"
				title="Name"
				defaultSize={{ width: 260, height: 160 }}
				triggerLabel="Change the name"
				triggerClass={iconButtonVariants({ variant: 'default' })}
			>
				{#snippet triggerIcon()}<MingcuteEdit2Line aria-hidden="true" />{/snippet}
				<Switch label="Keep it open" bind:checked={isKept} />
			</FloatingPanel>
		</Card>
	</div>
</div>
