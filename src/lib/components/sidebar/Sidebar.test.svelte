<!--
@component
Test fixture of `Sidebar.test.ts`: a sidebar named "Main" with a header (the brand's initial
while collapsed), a labelled section holding a current link with a count (with the id `homeId`,
if given) and a button (left out with `newGame` false), and a footer holding a link; it sits in a
box that scrolls (`data-testid="scroller"`).
-->
<script lang="ts">
	import Sidebar from './Sidebar.svelte';
	import SidebarItem from './SidebarItem.svelte';
	import SidebarSection from './SidebarSection.svelte';

	let {
		collapsed = false,
		newGame = true,
		homeId
	}: { collapsed?: boolean; newGame?: boolean; homeId?: string } = $props();
</script>

<div style="overflow: auto" data-testid="scroller">
	<Sidebar {collapsed} label="Main">
		{#snippet header({ collapsed: narrow })}<span>{narrow ? 'B' : 'Brand'}</span>{/snippet}
		<SidebarSection label="General">
			<SidebarItem href="/home" active label="Home" id={homeId}>
				{#snippet end()}<span>12</span>{/snippet}
			</SidebarItem>
			{#if newGame}
				<SidebarItem label="New game" />
			{/if}
		</SidebarSection>
		{#snippet footer()}
			<SidebarItem href="/settings" label="Settings" />
		{/snippet}
	</Sidebar>
</div>
