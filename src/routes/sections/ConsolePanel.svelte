<!--
@component
Docs: ConsolePanel. A console of a running game's output, 200 lines of every level from a server
and a client, some with a location and a stack trace, in a panel 20 rem high: filter them by text
and level, choose one to read it whole, open its location (written under the panel), add a line
(the list follows it while scrolled to its end, as long as a chosen line other than the last stays in
view; the oldest lines past 250 are dropped) or clear the console. Then an empty console, and a narrow
one whose line has a long address and a long location.
-->
<script lang="ts">
	import { Button } from '#lib/components/button/index.js';
	import { Card } from '#lib/components/card/index.js';
	import {
		ConsolePanel,
		type ConsoleLevel,
		type ConsoleLine
	} from '#lib/editor/console-panel/index.js';

	const labels = {
		list: 'Output',
		search: 'Filter',
		level: (level: ConsoleLevel, count: number) =>
			`${count} ${{ log: 'log lines', info: 'info lines', warning: 'warnings', error: 'errors' }[level]}`,
		clear: 'Clear the console',
		openLocation: (location: string) => `Open ${location}`,
		empty: 'No output yet.',
		noMatch: 'No line matches the filters.'
	};

	const messages: { level: ConsoleLevel; message: string; location?: string; details?: string }[] =
		[
			{ level: 'log', message: 'Round started with 6 players' },
			{ level: 'info', message: 'Loaded the arena cells near the spawn point' },
			{
				level: 'warning',
				message: 'Coin spawner is above its most copies; the oldest coin was removed',
				location: 'Coin spawner:14'
			},
			{
				level: 'error',
				message: 'Index 7 is out of range for a list of 3 items',
				location: 'Score saver:8',
				details: 'at saveScore (Score saver:8)\nat onRoundEnd (Round manager:31)'
			},
			{ level: 'log', message: 'Player Ada joined the red team' }
		];

	/** The `index`th line of the example: the messages in turn, from the server and the client. */
	function exampleLine(index: number): ConsoleLine {
		const seconds = 31 + index;
		return {
			id: String(index),
			...messages[index % messages.length],
			source: index % 3 === 0 ? 'Client' : 'Server',
			time: `12:${String(4 + Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
		};
	}

	const longLines: ConsoleLine[] = [
		{
			id: 'long',
			level: 'error',
			message: `Couldn't load https://assets.example.com/${'0123456789abcdef'.repeat(4)}.glb`,
			source: 'Server',
			time: '12:04:31',
			location: 'Weather and time of day controller, second version:128',
			details: `at loadAsset_${'0123456789abcdef'.repeat(4)}`
		}
	];

	let lines = $state(Array.from({ length: 200 }, (_, index) => exampleLine(index)));
	let opened = $state('Nothing opened');

	/** Adds the line after the last, and drops the oldest ones past 250. */
	function addLine() {
		const next = Number(lines.at(-1)?.id ?? -1) + 1;
		lines = [...lines, exampleLine(next)].slice(-250);
	}
</script>

<div class="grid gap-4">
	<Card
		title="A running game's output"
		description="Filter by text and level, choose a line to read it whole and open its location, add a line or clear the console."
	>
		<div class="grid gap-2">
			<div class="h-80 overflow-hidden rounded-xl border border-border">
				<ConsolePanel
					class="h-full"
					{lines}
					{labels}
					onClear={() => (lines = [])}
					onOpenLocation={(line) => (opened = `Opened ${line.location}`)}
				/>
			</div>
			<div class="flex items-center gap-2">
				<Button size="sm" onclick={addLine}>Add a line</Button>
				<p class="text-xs text-muted" data-slot="console-opened">{opened}</p>
			</div>
		</div>
	</Card>
	<Card title="No output" description="A console with no line yet.">
		<div class="h-40 overflow-hidden rounded-xl border border-border">
			<ConsolePanel class="h-full" lines={[]} {labels} />
		</div>
	</Card>
	<Card title="Long texts" description="A narrow console: choose the line to read it whole.">
		<div class="h-60 max-w-xs overflow-hidden rounded-xl border border-border">
			<ConsolePanel class="h-full" lines={longLines} {labels} onOpenLocation={() => {}} />
		</div>
	</Card>
</div>
