<!--
@component
A row of overlapping avatars, such as who is editing a game now. Up to `max` people are shown
(at least one), each ringed with the surface colour, coloured from their `id` and named in a
tooltip under the pointer; the others are summed up in a last chip whose text the app gives
(`overflowText(3)` → `+3`). The group's accessible name (`label`) says what the people are, and
each avatar's image is named after its person.
-->
<script lang="ts" module>
	import type { AvatarTone } from '../avatar/tone';

	/** One person of the stack. */
	export interface StackPerson {
		/** A stable, unique id, such as their account's: it also picks their avatar's colour. */
		id: string;
		/** The person's name, the avatar's accessible name. */
		name: string;
		/** The avatar image's URL. */
		src?: string;
		/** The initials shown without an image. */
		initials: string;
		/** The disc's colour; picked from `id` when unset. */
		tone?: AvatarTone;
	}
</script>

<script lang="ts">
	import { cn } from '#lib/utils.js';
	import Avatar from '../avatar/Avatar.svelte';
	import Tooltip from '../tooltip/Tooltip.svelte';

	let {
		people,
		max = 3,
		size = 'sm',
		label,
		overflowText,
		class: className = ''
	}: {
		/** The people, in the order they are shown. */
		people: readonly StackPerson[];
		/** How many avatars are shown before the overflow chip; at least one is. */
		max?: number;
		/** The avatars' size. */
		size?: 'xs' | 'sm' | 'md';
		/** The group's accessible name, such as "Editing now". */
		label: string;
		/** The overflow chip's text for the number of people not shown, such as `+3`. */
		overflowText: (hidden: number) => string;
		/** Classes merged onto the row. */
		class?: string;
	} = $props();

	const shown = $derived(people.slice(0, Math.max(1, Math.floor(max))));
	const hidden = $derived(people.length - shown.length);

	// Each avatar's 2 px ring covers the edge of the one before, and from sm on the avatars
	// overlap too (by 2 and 4 px), so two wide initials (RM) stay clear of the next avatar at
	// every size: at xs they fill all but the 2 px the ring covers.
	const overlaps = { xs: '', sm: '-ml-0.5', md: '-ml-1' };

	const chipSizes = {
		xs: 'h-4.5 min-w-4.5 text-[0.5rem]',
		sm: 'h-6 min-w-6 text-[0.59375rem]',
		md: 'h-8 min-w-8 text-xs'
	};
</script>

<div
	role="group"
	aria-label={label}
	class={cn('flex items-center', className)}
	data-slot="avatar-stack"
>
	{#each shown as person (person.id)}
		<Tooltip content={person.name}>
			{#snippet trigger(props)}
				<span
					{...props}
					class={cn('flex first:ml-0', overlaps[size])}
					data-slot="avatar-stack-item"
				>
					<Avatar
						src={person.src}
						alt={person.name}
						fallback={person.initials}
						personId={person.id}
						tone={person.tone}
						{size}
						class="ring-2 ring-surface"
					/>
				</span>
			{/snippet}
		</Tooltip>
	{/each}
	{#if hidden > 0}
		<!-- Positioned like the avatars, so it is drawn over the one before it, as they are. -->
		<span
			class={cn(
				'relative inline-grid place-items-center rounded-full bg-surface bg-linear-to-r from-active to-active px-1.5 font-bold whitespace-nowrap text-fg-2 ring-2 ring-surface',
				overlaps[size],
				chipSizes[size]
			)}
			data-slot="avatar-stack-overflow"
		>
			{overflowText(hidden)}
		</span>
	{/if}
</div>
