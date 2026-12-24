<!--
@component
The controls that draw a description of their own, a switch named by `aria-label` alone among them,
each with `description`, in a `Field` of its own
when `helperText` is given: for the tests of `useDescribedBy`.
-->
<script lang="ts">
	import Select from '../select/Select.svelte';
	import Slider from '../slider/Slider.svelte';
	import Switch from '../switch/Switch.svelte';
	import Field from './Field.svelte';

	let {
		description,
		helperText
	}: {
		/** Each control's description. */
		description?: string;
		/** The help text of the field around each control; no field without it. */
		helperText?: string;
	} = $props();
</script>

{#snippet select()}
	<Select label="Region" items={[{ label: 'Europe', value: 'europe' }]} {description} />
{/snippet}
{#snippet toggle()}
	<Switch label="Sound" {description} />
{/snippet}
{#snippet unlabelledToggle()}
	<Switch aria-label="Music" {description} />
{/snippet}
{#snippet slider()}
	<Slider label="Volume" defaultValue={[40]} {description} />
{/snippet}

{#each [select, toggle, unlabelledToggle, slider] as control (control)}
	{#if helperText}
		<Field {helperText}>{@render control()}</Field>
	{:else}
		{@render control()}
	{/if}
{/each}
