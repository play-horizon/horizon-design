<!--
@component
Docs: Drawer, the touch panel swiped away. A playground over its texts, parts, surface and closing
behaviour, then a filters drawer with a footer (which focuses its first field as it opens), one
opened by an icon, a drawer opened from outside (`bind:open`) with `DrawerClose`'s icon form, a
frosted one, one whose long title wraps clear of the close button, one whose long content scrolls,
and one the app keeps open while a switch says so.
-->
<script lang="ts">
	import { Button, buttonVariants, iconButtonVariants } from '#lib/components/button/index.js';
	import { Card } from '#lib/components/card/index.js';
	import { Checkbox } from '#lib/components/checkbox/index.js';
	import { Drawer, DrawerClose } from '#lib/components/drawer/index.js';
	import { Switch } from '#lib/components/switch/index.js';
	import MingcuteFilterLine from '~icons/mingcute/filter-line';
	import MingcuteUserLine from '~icons/mingcute/user-3-line';
	import Playground from '../playground/Playground.svelte';
	import { boolean, text } from '../playground/controls';

	let friendsOpen = $state(false);
	let nameOpen = $state(false);
	let isKept = $state(true);

	// Enough of them to scroll in any window.
	const notifications = Array.from({ length: 40 }, (_, index) => `Notify me of event ${index + 1}`);
</script>

<div class="grid gap-4">
	<Playground
		description="The touch panel: swiped right to dismiss it. For a panel from another side, or a pointer, use Sheet."
		controls={{
			title: text('Settings'),
			description: text('Changes apply to this device only.'),
			closeLabel: text('Close'),
			showClose: boolean(true),
			body: boolean(true),
			footer: boolean(true),
			frosted: boolean(),
			modal: boolean(true),
			closeOnEscape: boolean(true),
			closeOnInteractOutside: boolean(true)
		}}
	>
		{#snippet example(values)}
			{#snippet body()}
				<p class="text-sm text-muted">Audio, graphics and controls.</p>
			{/snippet}
			{#snippet footer()}
				<DrawerClose class={buttonVariants({ variant: 'default' })}>Cancel</DrawerClose>
				<DrawerClose class={buttonVariants({ variant: 'primary' })}>Save</DrawerClose>
			{/snippet}
			<Drawer
				title={values.title}
				description={values.description}
				closeLabel={values.closeLabel}
				showClose={values.showClose}
				frosted={values.frosted}
				modal={values.modal}
				closeOnEscape={values.closeOnEscape}
				closeOnInteractOutside={values.closeOnInteractOutside}
				triggerClass={buttonVariants({ variant: 'default' })}
				children={values.body ? body : undefined}
				footer={values.footer ? footer : undefined}
			>
				{#snippet trigger()}Open the drawer{/snippet}
			</Drawer>
		{/snippet}
	</Playground>
	<Card
		title="Filters"
		description="A body and a footer with its actions. Opened, it focuses its first field."
	>
		<Drawer
			closeLabel="Close"
			title="Filters"
			description="Narrow the list of games."
			triggerClass={buttonVariants({ variant: 'default' })}
		>
			{#snippet trigger()}
				<MingcuteFilterLine class="size-4" aria-hidden="true" />
				Filters
			{/snippet}
			<div class="grid gap-3">
				<Checkbox label="Multiplayer" defaultChecked />
				<Checkbox label="Free to play" />
				<Checkbox label="Controller support" />
			</div>
			{#snippet footer()}
				<DrawerClose class={buttonVariants({ variant: 'default' })}>Cancel</DrawerClose>
				<DrawerClose class={buttonVariants({ variant: 'primary' })}>Apply</DrawerClose>
			{/snippet}
		</Drawer>
	</Card>
	<Card
		title="Icon trigger"
		description="triggerIcon with triggerLabel, required: the button's name and its tooltip."
	>
		<Drawer
			closeLabel="Close"
			title="Profile"
			triggerLabel="Show the profile"
			triggerClass={iconButtonVariants({ variant: 'default' })}
		>
			{#snippet triggerIcon()}<MingcuteUserLine aria-hidden="true" />{/snippet}
			<p class="text-sm text-muted">Nova, level 12.</p>
		</Drawer>
	</Card>
	<Card
		title="Opened from outside"
		description="No trigger: the app opens it with bind:open, here from a button. showClose off, with DrawerClose's icon form, named by its label."
	>
		<Button onclick={() => (friendsOpen = true)}>Show friends</Button>
		<Drawer bind:open={friendsOpen} closeLabel="Close" showClose={false} title="Friends">
			<DrawerClose label="Close the friends" />
			<p class="text-sm text-muted">3 friends are online.</p>
		</Drawer>
	</Card>
	<Card title="Frosted" description="A translucent, blurred surface, for overlays over a game.">
		<Drawer
			frosted
			closeLabel="Close"
			title="Players"
			description="12 players in this world."
			triggerClass={buttonVariants({ variant: 'default' })}
		>
			{#snippet trigger()}Open a frosted drawer{/snippet}
		</Drawer>
	</Card>
	<Card title="Long title" description="The title wraps before the close button.">
		<Drawer
			closeLabel="Close"
			title="Players in this world, with their roles and how long they have played"
			triggerClass={buttonVariants({ variant: 'default' })}
		>
			{#snippet trigger()}Open a drawer with a long title{/snippet}
			<p class="text-sm text-muted">12 players in this world.</p>
		</Drawer>
	</Card>
	<Card title="Long content" description="The body scrolls, under the title.">
		<Drawer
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
		</Drawer>
	</Card>
	<Card
		title="Kept open"
		description="The app refuses to close it, with a setter of bind:open, while the switch is on: a swipe comes back."
	>
		<Button onclick={() => (nameOpen = true)}>Change the name</Button>
		<Drawer
			bind:open={() => nameOpen, (open) => (nameOpen = open || isKept)}
			closeLabel="Close"
			title="Name"
		>
			<Switch label="Keep it open" bind:checked={isKept} />
		</Drawer>
	</Card>
</div>
