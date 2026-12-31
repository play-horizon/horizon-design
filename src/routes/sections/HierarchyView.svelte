<!--
@component
Docs: HierarchyView. A playground over its props: a scene's objects to select (a background only),
rename with F2, delete, and drag to reparent or reorder; Reset brings the scene back. Every object
has the default box icon, or, with customIcons, an icon of its kind. With rowMarks, two rows end
with a mark: Player, outlined, with the avatar of who selected it, and the light with a lock. With
markedLetters, the letters "me" are marked in every name. Show the HUD reveals an object, whatever
is closed above it, and Add 20 objects reveals the last one added.
-->
<script lang="ts">
	import { Avatar } from '#lib/components/avatar/index.js';
	import { Button } from '#lib/components/button/index.js';
	import { Tooltip } from '#lib/components/tooltip/index.js';
	import { HierarchyView, type AnyNode } from '#lib/editor/hierarchy-view/index.js';
	import MingcuteBulbLine from '~icons/mingcute/bulb-line';
	import MingcuteCameraLine from '~icons/mingcute/camera-line';
	import MingcuteCubeLine from '~icons/mingcute/cube-line';
	import MingcuteEarthLine from '~icons/mingcute/earth-line';
	import MingcuteLayoutLine from '~icons/mingcute/layout-line';
	import MingcuteLockLine from '~icons/mingcute/lock-line';
	import MingcuteUser3Line from '~icons/mingcute/user-3-line';
	import { art } from '../examples';
	import Playground from '../playground/Playground.svelte';
	import { boolean, text } from '../playground/controls';

	/** An object of the scene; HierarchyView takes any fields beside these. */
	type SceneNode = {
		id: string;
		name: string;
		children?: SceneNode[];
	};

	/** The icon of each kind of object the docs' scene holds, by the object's id. */
	const kindIcons: Record<string, typeof MingcuteCubeLine> = {
		scene: MingcuteEarthLine,
		player: MingcuteUser3Line,
		camera: MingcuteCameraLine,
		light: MingcuteBulbLine,
		ui: MingcuteLayoutLine,
		hud: MingcuteLayoutLine
	};

	const scene: SceneNode[] = [
		{
			id: 'scene',
			name: 'Scene',
			children: [
				{
					id: 'player',
					name: 'Player',
					children: [
						{ id: 'camera', name: 'Camera' },
						{ id: 'mesh', name: 'Mesh' }
					]
				},
				{ id: 'light', name: 'Directional Light' },
				{ id: 'ui', name: 'UI Canvas', children: [{ id: 'hud', name: 'HUD' }] }
			]
		}
	];

	let data = $state.raw<SceneNode[]>(scene);
	let expandedValue = $state(['scene', 'player']);
	let selectedValue = $state<string[]>([]);
	let hierarchy = $state<HierarchyView>();
	let added = 0;

	function addObjects() {
		const objects = Array.from({ length: 20 }, () => ({
			id: `added-${++added}`,
			name: `Object ${added}`
		}));
		data = [...data, ...objects];
		hierarchy?.reveal(`added-${added}`);
	}
</script>

<Playground
	controls={{
		label: text('Scene hierarchy'),
		customIcons: boolean(),
		rowMarks: boolean(),
		markedLetters: boolean()
	}}
>
	{#snippet example(values)}
		{#snippet objectIcon(node: AnyNode)}
			{@const Icon = (node.id && kindIcons[node.id]) || MingcuteCubeLine}
			<Icon class="size-4 shrink-0 text-muted" aria-hidden="true" />
		{/snippet}
		{#snippet objectMarks(node: AnyNode)}
			{#if node.id === 'player'}
				<span
					class="pointer-events-none absolute inset-0.5 rounded-sm ring-1 ring-avatar-2 ring-inset"
					aria-hidden="true"
					data-slot="row-outline"
				></span>
				<Tooltip content="Ada Lovelace">
					{#snippet trigger(props)}
						<span {...props} class="flex">
							<Avatar size="xs" src={art.icon} alt="Ada Lovelace" fallback="AL" tone={2} />
						</span>
					{/snippet}
				</Tooltip>
			{:else if node.id === 'light'}
				<MingcuteLockLine class="size-4 text-muted" role="img" aria-label="Locked" />
			{/if}
		{/snippet}
		{#snippet markedName(node: AnyNode)}
			{#each (node.name ?? '').split(/(me)/i) as part, index (index)}
				{#if index % 2 === 1}<mark class="bg-transparent font-bold text-primary-strong">
						{part}
					</mark>{:else}{part}{/if}
			{/each}
		{/snippet}
		<div class="grid w-full gap-2">
			<div class="h-72 rounded-lg border border-border bg-surface p-1">
				<HierarchyView
					bind:this={hierarchy}
					{data}
					onDataChange={(next) => (data = next as SceneNode[])}
					bind:expandedValue
					bind:selectedValue
					label={values.label}
					renameLabel="Name"
					dragLabel={(count) => `${count} objects`}
					movedLabel={({ nodes, parent, position, count }) =>
						`${nodes.length === 1 ? nodes[0].name : `${nodes.length} objects`} moved${parent ? ` into ${parent.name}` : ''}, ${position} of ${count}`}
					icon={values.customIcons ? objectIcon : undefined}
					name={values.markedLetters ? markedName : undefined}
					rowEnd={values.rowMarks ? objectMarks : undefined}
				/>
			</div>
			<div class="flex gap-2">
				<Button size="sm" onclick={() => (data = scene)}>Reset the scene</Button>
				<Button size="sm" onclick={() => hierarchy?.reveal('hud')}>Show the HUD</Button>
				<Button size="sm" onclick={addObjects}>Add 20 objects</Button>
			</div>
		</div>
	{/snippet}
</Playground>
