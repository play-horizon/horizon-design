<!--
@component
Docs: Clipboard. A playground over every prop (the value, the label and whether it shows, the copy
button's two names, how long the copy is confirmed), then a field with a label, one whose label is
hidden, and a long value cut short at the field's end, which scrolls. The copy button shows its name
in a tooltip, which turns to the copied name on a copy.
-->
<script lang="ts">
	import { Card } from '#lib/components/card/index.js';
	import { Clipboard } from '#lib/components/clipboard/index.js';
	import Playground from '../playground/Playground.svelte';
	import { boolean, number, text } from '../playground/controls';

	const translations = { triggerLabel: (copied: boolean) => (copied ? 'Copied' : 'Copy') };
</script>

<div class="grid gap-4">
	<Playground
		description="timeout is how long the copy is confirmed, in milliseconds."
		controls={{
			value: text('pnpm add horizon-design'),
			label: text('Install command'),
			hideLabel: boolean(),
			copyLabel: text('Copy'),
			copiedLabel: text('Copied'),
			timeout: number(3000, { min: 500, max: 10000, step: 500 })
		}}
	>
		{#snippet example(values)}
			<Clipboard
				class="w-full max-w-sm"
				value={values.value}
				label={values.label}
				hideLabel={values.hideLabel}
				timeout={values.timeout}
				translations={{
					triggerLabel: (copied) => (copied ? values.copiedLabel : values.copyLabel)
				}}
			/>
		{/snippet}
	</Playground>
	<Card
		title="Variants"
		description="With a label, with a hidden one, and a long value cut short at the field's end: it scrolls, by the arrow keys, a drag or the wheel."
	>
		<div class="grid max-w-sm gap-4">
			<Clipboard value="https://horizon.example/invite/7Kq2" label="Invite link" {translations} />
			<Clipboard value="7Kq2-Xr9P" label="Invite code" hideLabel {translations} />
			<Clipboard
				value="https://horizon.example/games/sky-racer/places/lobby?session=4f1c9e2a7b3d"
				label="Place link"
				{translations}
			/>
		</div>
	</Card>
</div>
