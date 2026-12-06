<!--
@component
Docs: Menu. A playground over every prop (an icon trigger with its required label, the surface,
the placement and Ark's selection and keyboard options), then a menu with groups, separators and a
disabled item, an icon trigger and a frosted menu, a menu of icon items named by their labels, then
a menu with a long label and one with more items than fit.
-->
<script lang="ts">
	import { buttonVariants, iconButtonVariants } from '#lib/components/button/index.js';
	import { Card } from '#lib/components/card/index.js';
	import {
		Menu,
		MenuGroup,
		MenuGroupLabel,
		MenuItem,
		MenuSeparator
	} from '#lib/components/menu/index.js';
	import MingcuteCardPayLine from '~icons/mingcute/card-pay-line';
	import MingcuteEmojiLine from '~icons/mingcute/emoji-line';
	import MingcuteExitDoorLine from '~icons/mingcute/exit-door-line';
	import MingcuteFireLine from '~icons/mingcute/fire-line';
	import MingcuteHeartLine from '~icons/mingcute/heart-line';
	import MingcuteThumbUp2Line from '~icons/mingcute/thumb-up-2-line';
	import MingcuteMore2Line from '~icons/mingcute/more-2-line';
	import MingcuteSettings3Line from '~icons/mingcute/settings-3-line';
	import MingcuteUser2Line from '~icons/mingcute/user-2-line';
	import Playground from '../playground/Playground.svelte';
	import { boolean, choice, text } from '../playground/controls';

	const placements = [
		'bottom-start',
		'bottom',
		'bottom-end',
		'top-start',
		'top',
		'top-end',
		'left',
		'right'
	] as const;

	let selected = $state('nothing yet');

	const manyWorlds = Array.from({ length: 40 }, (_, index) => `World ${index + 1}`);

	const reactions = [
		{ value: 'like', label: 'Like', Icon: MingcuteThumbUp2Line },
		{ value: 'love', label: 'Love', Icon: MingcuteHeartLine },
		{ value: 'hot', label: 'Hot', Icon: MingcuteFireLine }
	];
</script>

{#snippet accountItems(billingDisabled: boolean)}
	<MenuGroup>
		<MenuGroupLabel>Account</MenuGroupLabel>
		<MenuItem value="profile">
			<MingcuteUser2Line aria-hidden="true" />
			Profile
		</MenuItem>
		<MenuItem value="settings">
			<MingcuteSettings3Line aria-hidden="true" />
			Settings
		</MenuItem>
		<MenuItem value="billing" disabled={billingDisabled}>
			<MingcuteCardPayLine aria-hidden="true" />
			Billing
		</MenuItem>
	</MenuGroup>
	<MenuSeparator />
	<MenuItem value="logout">
		<MingcuteExitDoorLine aria-hidden="true" />
		Log out
	</MenuItem>
{/snippet}

<div class="grid gap-4">
	<Playground
		description="An icon trigger (triggerIcon) requires its triggerLabel: its name and its tooltip."
		controls={{
			iconOnly: boolean(),
			triggerLabel: text('Account menu'),
			frosted: boolean(),
			placement: choice(placements),
			closeOnSelect: boolean(true),
			loopFocus: boolean(),
			typeahead: boolean(true),
			billingDisabled: boolean(true)
		}}
	>
		{#snippet example(values)}
			{#snippet textTrigger()}
				<MingcuteMore2Line class="size-4" aria-hidden="true" />
				{values.triggerLabel}
			{/snippet}
			{#snippet iconTrigger()}
				<MingcuteMore2Line class="size-4" aria-hidden="true" />
			{/snippet}
			<div class="grid justify-items-center gap-2">
				<Menu
					{...values.iconOnly
						? { triggerIcon: iconTrigger, triggerLabel: values.triggerLabel }
						: { trigger: textTrigger }}
					triggerClass={values.iconOnly
						? iconButtonVariants()
						: buttonVariants({ variant: 'default' })}
					frosted={values.frosted}
					positioning={{ placement: values.placement }}
					closeOnSelect={values.closeOnSelect}
					loopFocus={values.loopFocus}
					typeahead={values.typeahead}
					onSelect={(details: { value: string }) => (selected = details.value)}
				>
					{@render accountItems(values.billingDisabled)}
				</Menu>
				<p class="text-xs text-muted">Last chosen: {selected}</p>
			</div>
		{/snippet}
	</Playground>
	<Card title="Triggers and surfaces" description="Billing is a disabled item.">
		<div class="flex flex-wrap items-center gap-3">
			<Menu triggerClass={buttonVariants({ variant: 'default' })}>
				{#snippet trigger()}
					<MingcuteUser2Line class="size-4" aria-hidden="true" />
					Account
				{/snippet}
				{@render accountItems(true)}
			</Menu>
			<Menu triggerLabel="More actions" triggerClass={iconButtonVariants()}>
				{#snippet triggerIcon()}
					<MingcuteMore2Line class="size-4" aria-hidden="true" />
				{/snippet}
				{@render accountItems(true)}
			</Menu>
			<Menu frosted triggerClass={buttonVariants({ variant: 'tint' })}>
				{#snippet trigger()}Frosted{/snippet}
				{@render accountItems(false)}
			</Menu>
		</div>
	</Card>
	<Card
		title="Icon items"
		description="An item showing only an icon requires its label: its name and its tooltip."
	>
		<Menu
			triggerLabel="React"
			triggerClass={iconButtonVariants({ variant: 'default', size: 'md' })}
			contentClass="flex min-w-0 gap-1"
			onSelect={(details: { value: string }) => (selected = details.value)}
		>
			{#snippet triggerIcon()}<MingcuteEmojiLine aria-hidden="true" />{/snippet}
			{#each reactions as reaction (reaction.value)}
				<MenuItem value={reaction.value} label={reaction.label} class="size-control-md px-0">
					{#snippet icon()}<reaction.Icon aria-hidden="true" />{/snippet}
				</MenuItem>
			{/each}
		</Menu>
	</Card>
	<Card
		title="Long and tall menus"
		description="The menu stays in the window: a long label wraps, and items that don't fit scroll."
	>
		<div class="flex flex-wrap items-center gap-3">
			<Menu triggerClass={buttonVariants({ variant: 'default' })}>
				{#snippet trigger()}Long label{/snippet}
				<MenuItem value="duplicate">Duplicate</MenuItem>
				<MenuItem value="delete-everything">
					Delete the game, every one of its saved worlds and all of its published releases
				</MenuItem>
			</Menu>
			<Menu triggerClass={buttonVariants({ variant: 'default' })}>
				{#snippet trigger()}Many items{/snippet}
				{#each manyWorlds as world (world)}
					<MenuItem value={world}>{world}</MenuItem>
				{/each}
			</Menu>
		</div>
	</Card>
</div>
