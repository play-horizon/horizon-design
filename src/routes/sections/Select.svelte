<!--
@component
Docs: Select. A playground over every prop (the label, the description, the placeholder,
the size, several choices and Ark's states and behaviour), then every size, a placeholder, a chosen
value, several values, a disabled option, the disabled, read-only and invalid states, long text (a placeholder and options
too long for the field), and people and a badge at the end of an option.
-->
<script lang="ts">
	import { AvatarStack } from '#lib/components/avatar-stack/index.js';
	import { Badge } from '#lib/components/badge/index.js';
	import { Card } from '#lib/components/card/index.js';
	import { Select, type SelectItem } from '#lib/components/select/index.js';
	import Playground from '../playground/Playground.svelte';
	import { boolean, choice, text } from '../playground/controls';

	const genres = [
		{ label: 'Parkour', value: 'parkour' },
		{ label: 'Racing', value: 'racing' },
		{ label: 'Roleplay', value: 'roleplay' },
		{ label: 'Simulator', value: 'simulator' },
		{ label: 'Horror', value: 'horror', disabled: true }
	];
	const regions = [
		{ label: 'Europe West: Frankfurt, Amsterdam, Paris and London', value: 'europe-west' },
		{ label: 'North America East: Virginia, Toronto and Montreal', value: 'america-east' },
		{ label: 'Asia Pacific: Tokyo, Seoul, Singapore and Sydney', value: 'asia-pacific' }
	];
	const people = [
		{ id: 'ada', name: 'Ada Lovelace', initials: 'AL' },
		{ id: 'grace', name: 'Grace Hopper', initials: 'GH' }
	];
	const placements = ['bottom-start', 'bottom', 'bottom-end', 'top-start', 'top'] as const;
	const sizes = ['sm', 'md', 'lg'] as const;

	let chosen = $state<string[]>([]);
</script>

{#snippet genreEnd(item: SelectItem)}
	{#if item.value === 'racing'}
		<AvatarStack {people} size="xs" label="Playing now" overflowText={(hidden) => `+${hidden}`} />
	{:else if item.value === 'simulator'}
		<Badge size="sm" variant="primary">New</Badge>
	{/if}
{/snippet}

<div class="grid gap-4">
	<Playground
		description="Horror is a disabled option."
		controls={{
			label: text('Genre'),
			description: text('Players find the game under it.'),
			placeholder: text('Choose a genre…'),
			size: choice(sizes, 'md'),
			multiple: boolean(),
			deselectable: boolean(),
			closeOnSelect: boolean(true),
			loopFocus: boolean(),
			placement: choice(placements),
			itemEnd: boolean(),
			disabled: boolean(),
			readOnly: boolean(),
			invalid: boolean(),
			required: boolean()
		}}
	>
		{#snippet example(values)}
			<div class="grid w-full max-w-xs gap-2">
				<Select
					items={genres}
					bind:value={chosen}
					label={values.label}
					description={values.description}
					placeholder={values.placeholder}
					size={values.size}
					multiple={values.multiple}
					deselectable={values.deselectable}
					closeOnSelect={values.closeOnSelect}
					loopFocus={values.loopFocus}
					positioning={{ placement: values.placement }}
					itemEnd={values.itemEnd ? genreEnd : undefined}
					disabled={values.disabled}
					readOnly={values.readOnly}
					invalid={values.invalid}
					required={values.required}
				/>
				<p class="text-xs text-muted">Value: {chosen.join(', ') || 'empty'}</p>
			</div>
		{/snippet}
	</Playground>
	<Card title="Sizes">
		<div class="grid gap-4 sm:grid-cols-3">
			{#each sizes as size (size)}
				<Select items={genres} label="Size {size}" {size} placeholder="Choose a genre…" />
			{/each}
		</div>
	</Card>
	<Card title="Values">
		<div class="grid gap-4 sm:grid-cols-3">
			<Select items={genres} label="Placeholder" placeholder="Choose a genre…" />
			<Select items={genres} label="Chosen" defaultValue={['racing']} />
			<Select
				items={genres}
				label="Several"
				multiple
				defaultValue={['parkour', 'roleplay']}
				placeholder="Choose genres…"
			/>
		</div>
	</Card>
	<Card title="States">
		<div class="grid gap-4 sm:grid-cols-3">
			<Select items={genres} label="Disabled" disabled defaultValue={['racing']} />
			<Select items={genres} label="Read-only" readOnly defaultValue={['racing']} />
			<Select items={genres} label="Invalid" invalid placeholder="Choose a genre…" />
		</div>
	</Card>
	<Card title="Long text">
		<div class="grid gap-4 sm:grid-cols-3">
			<Select
				items={regions}
				label="Long placeholder"
				placeholder="Choose the region your players connect from…"
			/>
			<Select items={regions} label="Long option" defaultValue={['europe-west']} />
		</div>
	</Card>
	<Card
		title="At the end of an option"
		description="Avatars or a badge at the end of an option's row, out of its accessible name and of the field."
	>
		<div class="grid gap-4 sm:grid-cols-3">
			<Select items={genres} label="Genre" itemEnd={genreEnd} defaultValue={['racing']} />
		</div>
	</Card>
</div>
