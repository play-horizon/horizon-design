<!--
@component
Docs: ContextMenu. A playground over every prop (group titles, a disabled item, shortcuts, the frosted
surface, closing on a choice, looping focus), then menus with titled groups, a single plain group,
disabled items and a frosted surface, each opened by a right click on its area, then a menu that
gives the focus back to a button, one opened from the keyboard, one opened from a field inside its
area, and one with a long label and more items than fit.
-->
<script lang="ts">
	import { Button } from '#lib/components/button/index.js';
	import { Card } from '#lib/components/card/index.js';
	import { ContextMenu } from '#lib/components/context-menu/index.js';
	import { Input } from '#lib/components/input/index.js';
	import Playground from '../playground/Playground.svelte';
	import { boolean } from '../playground/controls';

	let chosen = $state('');

	/** The example menu: an edit group, an arrange group and a lone Delete. */
	function groups(titles: boolean, disabledItem: boolean, shortcuts = false) {
		const shortcut = (keys: string) => (shortcuts ? keys : undefined);
		return [
			{
				id: 'edit',
				label: titles ? 'Edit' : undefined,
				items: [
					{ id: 'cut', label: 'Cut', shortcut: shortcut('Ctrl X') },
					{ id: 'copy', label: 'Copy', shortcut: shortcut('Ctrl C') },
					{ id: 'paste', label: 'Paste', disabled: disabledItem, shortcut: shortcut('Ctrl V') }
				]
			},
			{
				id: 'arrange',
				label: titles ? 'Arrange' : undefined,
				items: [
					{ id: 'front', label: 'Bring to front' },
					{ id: 'back', label: 'Send to back' }
				]
			},
			{ id: 'danger', items: [{ id: 'delete', label: 'Delete' }] }
		];
	}

	const onSelect = (details: { value: string }) => (chosen = details.value);

	const manyItems = [
		{
			id: 'long',
			items: [
				{
					id: 'delete-everything',
					label: 'Delete the game, every one of its saved worlds and all of its published releases',
					shortcut: 'Ctrl Shift Delete'
				}
			]
		},
		{
			id: 'worlds',
			label: 'Open a world',
			items: Array.from({ length: 30 }, (_, index) => ({
				id: `world-${index + 1}`,
				label: `World ${index + 1}`
			}))
		}
	];
</script>

{#snippet area(text: string)}
	<div
		class="flex h-24 w-full items-center justify-center rounded-lg border-2 border-dashed border-border p-4 text-sm text-muted transition-colors hover:border-primary-strong/50"
	>
		{text}
	</div>
{/snippet}

<div class="grid gap-4">
	<Playground
		description="Right-click the area, long-press it on a touch screen, or focus it and press Shift+F10 or the Menu key."
		controls={{
			groupTitles: boolean(true),
			disabledItem: boolean(),
			shortcuts: boolean(true),
			frosted: boolean(),
			closeOnSelect: boolean(true),
			loopFocus: boolean()
		}}
	>
		{#snippet example(values)}
			<ContextMenu
				label="Layer"
				groups={groups(values.groupTitles, values.disabledItem, values.shortcuts)}
				frosted={values.frosted}
				closeOnSelect={values.closeOnSelect}
				loopFocus={values.loopFocus}
				{onSelect}
			>
				{@render area('Right-click here')}
			</ContextMenu>
		{/snippet}
	</Playground>
	<div class="grid gap-4 md:grid-cols-2">
		<Card title="Titled groups" description="A line between groups; titles name them.">
			<ContextMenu label="Layer" groups={groups(true, false)} {onSelect}>
				{@render area('Right-click here')}
			</ContextMenu>
		</Card>
		<Card title="One plain group" description="With the shortcuts of two items.">
			<ContextMenu
				label="File"
				groups={[
					{
						id: 'file',
						items: [
							{ id: 'open', label: 'Open' },
							{ id: 'rename', label: 'Rename', shortcut: 'F2' },
							{ id: 'duplicate', label: 'Duplicate', shortcut: 'Ctrl D' }
						]
					}
				]}
				{onSelect}
			>
				{@render area('Right-click here')}
			</ContextMenu>
		</Card>
		<Card title="Disabled items" description="Paste can't be chosen with nothing copied.">
			<ContextMenu label="Layer" groups={groups(false, true)} {onSelect}>
				{@render area('Right-click here')}
			</ContextMenu>
		</Card>
		<Card title="Frosted" description="For menus over busy content, such as the viewport.">
			<ContextMenu label="Viewport" groups={groups(true, false)} frosted {onSelect}>
				{@render area('Right-click here')}
			</ContextMenu>
		</Card>
		<Card
			title="Focus given back"
			description="Focus the button, then right-click the area: once the menu closes, the button has the focus again."
		>
			<div class="grid gap-3">
				<Button class="justify-self-start">Rename</Button>
				<ContextMenu label="Layer" groups={groups(false, false)} {onSelect}>
					{@render area('Right-click here')}
				</ContextMenu>
			</div>
		</Card>
		<Card
			title="From the keyboard"
			description="Tab to the area, then press Shift+F10 or the Menu key. The app offers the same actions elsewhere too: a context menu is hard to find."
		>
			<ContextMenu label="Layer" groups={groups(false, false)} {onSelect}>
				{@render area('Focus me, then press Shift+F10')}
			</ContextMenu>
		</Card>
		<Card
			title="A field inside"
			description="Focus the field, then press Shift+F10: once the menu closes, the field has the focus again."
		>
			<ContextMenu label="Note area" groups={groups(false, false)} {onSelect}>
				<div class="rounded-lg border-2 border-dashed border-border p-4">
					<Input aria-label="Note" value="Spawn point" />
				</div>
			</ContextMenu>
		</Card>
		<Card
			title="Long and many items"
			description="The menu stays in the window: a long label wraps beside its shortcut, and items that don't fit scroll."
		>
			<ContextMenu label="Game" groups={manyItems} {onSelect}>
				{@render area('Right-click here')}
			</ContextMenu>
		</Card>
	</div>
	<p class="text-sm text-muted" role="status">
		{chosen ? `Chose: ${chosen}` : 'Nothing chosen yet.'}
	</p>
</div>
