<!--
@component
Docs: Announcement. A playground over its content (the text, an icon, a tag, an arrow), then a
plain pill, one with an icon, one with a tag and one inside a link, a long text cut short in a narrow
column, and pills in a flex column, as wide as their text and stretched.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { Announcement } from '#lib/components/announcement/index.js';
	import { Card } from '#lib/components/card/index.js';
	import MingcuteArrowRightLine from '~icons/mingcute/arrow-right-line';
	import MingcuteLightningLine from '~icons/mingcute/lightning-line';
	import Playground from '../playground/Playground.svelte';
	import { boolean, text } from '../playground/controls';
</script>

<!-- A solid tag: a tinted badge on the pill's own tint would be too faint to read. A tag is never
     a pill: it is rounded like the controls. -->
{#snippet tag(text: string)}
	<span class="-ml-1.5 rounded-md bg-primary px-2 text-xs font-semibold text-on-primary">
		{text}
	</span>
{/snippet}

{#snippet lightning()}
	<MingcuteLightningLine class="size-3.5" aria-hidden="true" />
{/snippet}

{#snippet arrow()}
	<MingcuteArrowRightLine class="size-3.5" aria-hidden="true" />
{/snippet}

<div class="grid gap-4">
	<Playground
		description="An empty tag hides it. A long text is cut short on one line."
		controls={{
			text: text('Playgrounds on every page'),
			icon: boolean(true),
			tag: text('New'),
			arrow: boolean()
		}}
	>
		{#snippet example(values)}
			<Announcement end={values.arrow ? arrow : undefined}>
				{#snippet start()}
					{#if values.tag}{@render tag(values.tag)}{/if}
					{#if values.icon}{@render lightning()}{/if}
				{/snippet}
				{values.text}
			</Announcement>
		{/snippet}
	</Playground>
	<Card title="Content" description="An icon or a tag before the text, an arrow after it.">
		<div class="flex flex-wrap items-center gap-3">
			<Announcement>Version 1.0 is out</Announcement>
			<Announcement start={lightning}>Faster uploads</Announcement>
			<Announcement>
				{#snippet start()}{@render tag('New')}{/snippet}
				Dark and light themes
			</Announcement>
			<a href={resolve('/[section]', { section: 'button' })} class="hit-area rounded-full">
				<Announcement class="transition-colors hover:border-primary-strong" end={arrow}>
					See the buttons
				</Announcement>
			</a>
		</div>
	</Card>
	<Card title="A long text" description="Cut short on one line, its tag and arrow kept.">
		<div class="max-w-xs" data-testid="long-text">
			<Announcement end={arrow}>
				{#snippet start()}{@render tag('New')}{/snippet}
				Every component of the kit now has a playground with controls for each of its props
			</Announcement>
		</div>
	</Card>
	<Card title="In a column" description="As wide as its content; the class w-full stretches it.">
		<div class="flex w-80 max-w-full flex-col gap-3" data-testid="column">
			<Announcement>Version 1.0 is out</Announcement>
			<Announcement class="w-full">Version 1.0 is out</Announcement>
		</div>
	</Card>
</div>
