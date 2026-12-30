<!--
@component
Docs: HoverCard and HoverCardGroup. A playground of each over its surface, placement, delays and
disabled state, then a profile card on a button, a card on an inline link, one on an icon trigger
named by its label, a frosted card over game art, a preview on a poster card that is a link of the
page's own (`asTrigger`), and one preview a row of poster cards shares (`HoverCardGroup`).
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { Avatar } from '#lib/components/avatar/index.js';
	import { buttonVariants, iconButtonVariants } from '#lib/components/button/index.js';
	import { Card } from '#lib/components/card/index.js';
	import { resolve } from '$app/paths';
	import { HoverCard, HoverCardGroup, HoverCardTrigger } from '#lib/components/hover-card/index.js';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { cn } from '#lib/utils.js';
	import MingcuteInformationLine from '~icons/mingcute/information-line';
	import Playground from '../playground/Playground.svelte';
	import { boolean, choice, number } from '../playground/controls';
	import { art } from '../examples';

	const placements = ['bottom', 'top', 'left', 'right', 'bottom-start', 'bottom-end'] as const;

	/** The row of the shared preview: each title, by the id its trigger's value is. */
	const titles = [
		{ id: 'skyline-rush', name: 'Skyline Rush', art: art.skyline, about: '2026 · Racing, Arcade' },
		{ id: 'frost-line', name: 'Frost Line', art: art.frost, about: '2025 · Adventure' },
		{ id: 'deep-woods', name: 'Deep Woods', art: art.woods, about: '2026 · Survival' }
	];
</script>

{#snippet poster(props: HTMLAttributes<HTMLElement>, name: string, image: string)}
	<a
		href={resolve('/[section]', { section: 'game-card' })}
		{...props}
		class={cn(
			'block w-28 overflow-hidden rounded-lg border border-border bg-surface',
			focusRing.control
		)}
	>
		<img src={image} alt="" class="aspect-2/3 w-full object-cover" />
		<span class="block truncate px-2 py-1.5 text-sm font-medium">{name}</span>
	</a>
{/snippet}

{#snippet profile()}
	<div class="flex items-start gap-3">
		<Avatar size="md" personId="studio-north" fallback="NS" />
		<div>
			<p class="text-sm font-semibold">Nova Studio</p>
			<p class="mt-0.5 text-xs text-muted">Makes racing games since 2024.</p>
			<p class="mt-2 text-xs text-muted">12 games</p>
		</div>
	</div>
{/snippet}

{#snippet titleRow()}
	<div class="flex flex-wrap gap-3">
		{#each titles as title (title.id)}
			<HoverCardTrigger value={title.id}>
				{#snippet asTrigger(props)}
					{@render poster(props, title.name, title.art)}
				{/snippet}
			</HoverCardTrigger>
		{/each}
	</div>
{/snippet}

{#snippet titleCard(value: string)}
	{@const title = titles.find((candidate) => candidate.id === value)}
	{#if title}
		<p class="text-sm font-semibold">{title.name}</p>
		<p class="mt-0.5 text-xs text-muted">{title.about}</p>
	{/if}
{/snippet}

<div class="grid gap-4">
	<Playground
		description="Hover or focus the trigger."
		controls={{
			frosted: boolean(),
			placement: choice(placements),
			openDelay: number(600, { min: 0, max: 2000, step: 100 }),
			focusOpenDelay: number(600, { min: 0, max: 2000, step: 100 }),
			closeDelay: number(300, { min: 0, max: 2000, step: 100 }),
			disabled: boolean()
		}}
	>
		{#snippet example(values)}
			<HoverCard
				frosted={values.frosted}
				positioning={{ placement: values.placement }}
				openDelay={values.openDelay}
				focusOpenDelay={values.focusOpenDelay}
				closeDelay={values.closeDelay}
				disabled={values.disabled}
				triggerClass={buttonVariants({ variant: 'default' })}
			>
				{#snippet trigger()}Nova Studio{/snippet}
				{@render profile()}
			</HoverCard>
		{/snippet}
	</Playground>
	<Playground
		title="HoverCardGroup playground"
		description="Hover or focus a poster: one card for the row."
		controls={{
			frosted: boolean(),
			placement: choice(placements),
			openDelay: number(600, { min: 0, max: 2000, step: 100 }),
			focusOpenDelay: number(1000, { min: 0, max: 2000, step: 100 }),
			closeDelay: number(300, { min: 0, max: 2000, step: 100 }),
			disabled: boolean()
		}}
	>
		{#snippet example(values)}
			<HoverCardGroup
				frosted={values.frosted}
				positioning={{ placement: values.placement }}
				openDelay={values.openDelay}
				focusOpenDelay={values.focusOpenDelay}
				closeDelay={values.closeDelay}
				disabled={values.disabled}
				contentClass="w-56"
				card={titleCard}
			>
				{@render titleRow()}
			</HoverCardGroup>
		{/snippet}
	</Playground>
	<div class="grid gap-4 md:grid-cols-2">
		<Card title="On a button">
			<HoverCard triggerClass={buttonVariants({ variant: 'default' })}>
				{#snippet trigger()}Nova Studio{/snippet}
				{@render profile()}
			</HoverCard>
		</Card>
		<Card title="Inline" description="A trigger styled as a link, inside a sentence.">
			<p class="text-sm">
				Made by
				<HoverCard
					triggerClass="hit-area font-medium text-primary-strong underline underline-offset-2"
					contentClass="w-64"
				>
					{#snippet trigger()}Nova Studio{/snippet}
					{@render profile()}
				</HoverCard>
				for Horizon.
			</p>
		</Card>
		<Card
			title="Icon trigger"
			description="triggerIcon with triggerLabel, required: the button's name and its tooltip."
		>
			<HoverCard triggerLabel="About the studio" triggerClass={iconButtonVariants()}>
				{#snippet triggerIcon()}<MingcuteInformationLine aria-hidden="true" />{/snippet}
				{@render profile()}
			</HoverCard>
		</Card>
		<Card title="Frosted" description="A translucent, blurred surface over busy content.">
			<div class="relative overflow-hidden rounded-lg p-6">
				<img src={art.neon} alt="" class="absolute inset-0 size-full object-cover" />
				<HoverCard frosted triggerClass="relative {buttonVariants({ variant: 'default' })}">
					{#snippet trigger()}Nova Studio{/snippet}
					{@render profile()}
				</HoverCard>
			</div>
		</Card>
		<Card
			title="On a link"
			description="asTrigger: a poster card that stays a link, with its own role, name and address, opens a preview on hover and on keyboard focus."
		>
			<HoverCard openDelay={500} positioning={{ placement: 'right-start' }}>
				{#snippet asTrigger(props)}
					{@render poster(props, 'Skyline Rush', art.skyline)}
				{/snippet}
				<p class="text-sm font-semibold">Skyline Rush</p>
				<p class="mt-0.5 text-xs text-muted">2026 · Racing, Arcade</p>
				<p class="mt-2 text-xs text-fg-2">Race across rooftops before the city wakes up.</p>
			</HoverCard>
		</Card>
		<Card
			title="Shared by many triggers"
			description="HoverCardGroup: one preview for a row of poster cards, each a HoverCardTrigger. It opens on the card the pointer rests on, moves with the pointer, and waits longer on keyboard focus (focusOpenDelay), so a remote can cross the row."
		>
			<HoverCardGroup
				openDelay={500}
				focusOpenDelay={1000}
				positioning={{ placement: 'bottom-start' }}
				contentClass="w-56"
				card={titleCard}
			>
				{@render titleRow()}
			</HoverCardGroup>
		</Card>
	</div>
</div>
