<!--
@component
Test fixture of `DialogClose`: an open `Dialog` (of `role`), with its own close button when
`showClose` says so, holding the icon form of `DialogClose`, named by its `label`.
-->
<script lang="ts">
	import Dialog from './Dialog.svelte';
	import DialogClose from './DialogClose.svelte';

	let {
		role = 'dialog',
		showClose = false
	}: { role?: 'dialog' | 'alertdialog'; showClose?: boolean } = $props();
</script>

<Dialog open {role} title="Paused" closeLabel="Close" {showClose}>
	<DialogClose label="Close the pause menu" />
</Dialog>
