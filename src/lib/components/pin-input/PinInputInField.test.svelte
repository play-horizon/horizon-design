<!--
@component
The `Field` test's fixture: a `PinInput` with a hint inside a `Field` with a help text.
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import Field from '../field/Field.svelte';
	import PinInput from './PinInput.svelte';

	let { translations }: Pick<ComponentProps<typeof PinInput>, 'translations'> = $props();
</script>

<Field label="Code" helperText="8 characters.">
	<PinInput count={8} {translations}><p>As in the email.</p></PinInput>
</Field>
