<!--
@component
Test fixture of `Sidebar.test.ts`: a sidebar named "Main" with a header (the brand's initial
while collapsed), a labelled section holding a current link with a count and a button, and a
footer holding a link.
-->
<script lang="ts">
	import Sidebar from './Sidebar.svelte';
	import SidebarItem from './SidebarItem.svelte';
	import SidebarSection from './SidebarSection.svelte';

	let { collapsed = false }: { collapsed?: boolean } = $props();
</script>

<Sidebar {collapsed} label="Main">
	{#snippet header({ collapsed: narrow })}<span>{narrow ? 'B' : 'Brand'}</span>{/snippet}
	<SidebarSection label="General">
		<SidebarItem href="/home" active label="Home">
			{#snippet end()}<span>12</span>{/snippet}
		</SidebarItem>
		<SidebarItem label="New game" />
	</SidebarSection>
	{#snippet footer()}
		<SidebarItem href="/settings" label="Settings" />
	{/snippet}
</Sidebar>
