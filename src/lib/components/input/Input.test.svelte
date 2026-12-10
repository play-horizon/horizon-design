<!--
@component
Test fixture of `Input.svelte.test.ts`: a required input inside an invalid field, with help text.
-->
<script lang="ts">
	import Field from '../field/Field.svelte';
	import Input from './Input.svelte';
</script>

<Field
	label="Email"
	helperText="We never share it."
	errorText="Enter a valid email."
	invalid
	required
>
	<Input type="email" />
</Field>
