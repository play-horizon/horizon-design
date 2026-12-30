<!--
@component
Docs: Frame. A playground over every prop, a frame with and without a title bar (the window
controls sit at the bar's end), and a frame whose content overflows: a named region the keyboard
reaches and scrolls.
-->
<script lang="ts">
	import { Card } from '#lib/components/card/index.js';
	import { Frame } from '#lib/components/frame/index.js';
	import Playground from '../playground/Playground.svelte';
	import { text } from '../playground/controls';

	const lines = Array.from({ length: 12 }, (_, index) => ({
		id: index + 1,
		text: `let value${index + 1} = $state(${index + 1});`
	}));
</script>

{#snippet code()}
	<div class="p-4 font-mono text-xs text-muted">
		<span class="text-primary-strong">&lt;script&gt;</span><br />
		&nbsp;&nbsp;let count = $state(0);<br />
		<span class="text-primary-strong">&lt;/script&gt;</span>
	</div>
{/snippet}

<div class="grid gap-4">
	<Playground
		description="An empty title removes the title bar; the label then names the content."
		controls={{ title: text('my-app.svelte'), label: text('Code sample') }}
	>
		{#snippet example(values)}
			<Frame title={values.title} label={values.label} class="h-32 w-full">
				{@render code()}
			</Frame>
		{/snippet}
	</Playground>
	<Card title="With and without a title">
		<div class="grid gap-4 sm:grid-cols-2">
			<Frame title="my-app.svelte" class="h-32">{@render code()}</Frame>
			<Frame label="Untitled code sample" class="h-32">{@render code()}</Frame>
		</div>
	</Card>
	<Card
		title="Overflowing content"
		description="Content taller than the frame scrolls; the keyboard reaches it then."
	>
		<Frame title="state.svelte.ts" class="h-36">
			<div class="p-4 font-mono text-xs text-muted">
				{#each lines as line (line.id)}
					<p>{line.text}</p>
				{/each}
			</div>
		</Frame>
	</Card>
</div>
