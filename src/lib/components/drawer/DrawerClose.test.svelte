<!--
@component
Test fixture of `DrawerClose`: an open `Drawer` with its own close button, holding the icon form
of `DrawerClose`, named by its `label`.
-->
<script lang="ts">
	import Drawer from './Drawer.svelte';
	import DrawerClose from './DrawerClose.svelte';
</script>

<Drawer open title="Players" closeLabel="Close">
	<DrawerClose label="Close the players" />
</Drawer>
