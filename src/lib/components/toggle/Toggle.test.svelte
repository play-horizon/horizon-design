<!--
@component
Test fixture of `Toggle.svelte.test.ts`: a toggle inside a `Tooltip` that describes it.
-->
<script lang="ts">
	import Tooltip from '../tooltip/Tooltip.svelte';
	import Toggle from './Toggle.svelte';
</script>

<Tooltip content="Shows only the games with players online">
	{#snippet trigger(props)}
		<Toggle {...props}>Online only</Toggle>
	{/snippet}
</Tooltip>
