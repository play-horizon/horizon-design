<!--
@component
A person's avatar: their image, or their initials on a coloured disc while it loads or when there
is none. With `alt` (the person's name) it is one image of that name for assistive technology;
without, it is decorative, for when the name is written next to it. The disc's colour is one of
five avatar tones: `tone`, or one picked from `personId`, the stable id of whom it shows (a
person, a studio), so they always get the same colour, and two people with the same initials
their own; one of the two is required. It has the same size with or without an image, at every
`size`.
-->
<script lang="ts" module>
	import type { AvatarTone } from './tone';

	/** The props an avatar takes whatever gives its colour. */
	interface CommonProps {
		/** Classes merged onto the avatar. */
		class?: string;
		/** The image's URL. */
		src?: string;
		/** The person's name, when nothing next to the avatar says it; empty for a decorative avatar. */
		alt?: string;
		/** The initials shown without an image. */
		fallback?: string;
		/** The diameter, from `xs` (18 px) to `xl` (64 px). */
		size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
		/** Other props of Ark's `Avatar.Root`. */
		[key: string]: unknown;
	}

	/**
	 * The props of `Avatar`: its colour comes from `personId`, the stable id of whom it shows (a
	 * person's account id, a studio's), or from `tone`, which wins.
	 */
	export type AvatarProps = CommonProps &
		({ personId: string; tone?: AvatarTone } | { personId?: string; tone: AvatarTone });
</script>

<script lang="ts">
	import { Avatar } from '@ark-ui/svelte';
	import { cn } from '#lib/utils.js';
	import { toneOf } from './tone';

	const sizes = {
		xs: 'size-4.5 text-[0.5rem]',
		sm: 'size-6 text-[0.59375rem]',
		md: 'size-8 text-xs',
		lg: 'size-10 text-sm',
		xl: 'size-16 text-xl'
	};

	const tones = {
		1: 'bg-avatar-1',
		2: 'bg-avatar-2',
		3: 'bg-avatar-3',
		4: 'bg-avatar-4',
		5: 'bg-avatar-5'
	};

	let {
		class: className = '',
		src,
		alt = '',
		fallback = '',
		personId = '',
		tone,
		size = 'md',
		...rest
	}: AvatarProps = $props();
</script>

<Avatar.Root
	class={cn('relative flex shrink-0 overflow-hidden rounded-full', sizes[size], className)}
	role={alt ? 'img' : undefined}
	aria-label={alt || undefined}
	aria-hidden={alt ? undefined : 'true'}
	data-slot="avatar"
	{...rest}
>
	{#if src}
		<!-- Laid over the disc, so an image of any intrinsic size never changes the avatar's size. Not
		     draggable, as browsers make an image: a drag from an avatar is its row's or its card's. -->
		<Avatar.Image
			{src}
			alt=""
			draggable="false"
			class="absolute inset-0 size-full object-cover"
			data-slot="avatar-image"
		/>
	{/if}
	<Avatar.Fallback
		class={cn(
			'flex size-full items-center justify-center font-bold text-on-art [font-stretch:normal]',
			tones[tone ?? toneOf(personId)]
		)}
		data-slot="avatar-fallback"
	>
		{fallback}
	</Avatar.Fallback>
</Avatar.Root>
