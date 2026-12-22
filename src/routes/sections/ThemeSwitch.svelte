<!--
@component
Docs: ThemeSwitch. A playground over every prop, both sizes (the round thumb slides to the chosen
mode, and each button's tooltip names it), a switch under the touch density alone, and
switches in a flex column, at their own width and stretched.
-->
<script lang="ts">
	import { Card } from '#lib/components/card/index.js';
	import { ThemeSwitch } from '#lib/components/theme-switch/index.js';
	import Playground from '../playground/Playground.svelte';
	import { choice } from '../playground/controls';

	const labels = { group: 'Theme', system: 'System', dark: 'Dark', light: 'Light' };
</script>

<div class="grid gap-4">
	<Playground
		controls={{
			size: choice(['md', 'sm']),
			tooltipSide: choice(['bottom', 'top', 'left', 'right'])
		}}
	>
		{#snippet example(values)}
			<ThemeSwitch {labels} size={values.size} tooltipSide={values.tooltipSide} />
		{/snippet}
	</Playground>
	<Card title="Sizes">
		<div class="flex items-center gap-4">
			<ThemeSwitch {labels} />
			<ThemeSwitch size="sm" {labels} />
		</div>
	</Card>
	<Card
		title="48 px targets"
		description="With data-density set to touch on the switch alone, each button is 48 px, as three 48 px targets need."
	>
		<ThemeSwitch data-density="touch" {labels} />
	</Card>
	<Card title="In a column" description="As wide as its content; the class w-full stretches it.">
		<div class="flex w-80 max-w-full flex-col gap-3" data-testid="column">
			<ThemeSwitch {labels} />
			<ThemeSwitch class="w-full" {labels} />
		</div>
	</Card>
</div>
