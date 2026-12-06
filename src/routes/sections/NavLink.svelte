<!--
@component
Docs: NavLink. A playground over the link's text, icon and current state, then a header's
navigation with the current page's link marked, and `navLinkVariants` on a link the app renders
itself.
-->
<script lang="ts">
	import MingcuteGameLine from '~icons/mingcute/game-2-line';
	import MingcuteHome4Line from '~icons/mingcute/home-4-line';
	import MingcuteGroupLine from '~icons/mingcute/group-line';
	import { Card } from '#lib/components/card/index.js';
	import { NavLink, navLinkVariants } from '#lib/components/nav-link/index.js';
	import Playground from '../playground/Playground.svelte';
	import { boolean, text } from '../playground/controls';

	// Every link leads to the top of the page: the docs have no pages of their own to lead to.
	const links = ['Home', 'Games', 'Friends'];
	let current = $state('Games');
</script>

<div class="grid gap-4">
	<Playground
		description="The current page's link takes the primary tint; its text keeps its weight."
		controls={{ label: text('Games'), icon: boolean(true), current: boolean(true) }}
	>
		{#snippet example(values)}
			<NavLink href="#top" current={values.current}>
				{#if values.icon}<MingcuteGameLine aria-hidden="true" />{/if}
				{values.label}
			</NavLink>
		{/snippet}
	</Playground>
	<Card title="A header's navigation" description="Choose a link to make it the current page's.">
		<nav aria-label="Main" class="flex flex-wrap items-center gap-1">
			{#each links as link (link)}
				<NavLink
					href="#top"
					current={current === link}
					onclick={(event: MouseEvent) => {
						event.preventDefault();
						current = link;
					}}
				>
					{link}
				</NavLink>
			{/each}
		</nav>
	</Card>
	<Card title="With icons, and a link of the app's own">
		<nav aria-label="Sections" class="flex flex-wrap items-center gap-1">
			<NavLink href="#top"><MingcuteHome4Line aria-hidden="true" />Home</NavLink>
			<NavLink href="#top" current>
				<MingcuteGroupLine aria-hidden="true" />Friends
			</NavLink>
			<a href="#top" class={navLinkVariants()}>navLinkVariants</a>
		</nav>
	</Card>
</div>
