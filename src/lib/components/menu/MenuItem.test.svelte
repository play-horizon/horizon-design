<!--
@component
Test fixture of `MenuItem`: an open `Menu` holding an icon item named by its `label`.
-->
<script lang="ts">
	import Menu from './Menu.svelte';
	import MenuItem from './MenuItem.svelte';
</script>

<Menu open>
	<MenuItem value="like" label="Like">
		{#snippet icon()}<span aria-hidden="true">+</span>{/snippet}
	</MenuItem>
</Menu>
