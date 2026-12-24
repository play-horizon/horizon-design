<!--
@component
Test fixture of `Vector3Input.test.ts`: a vector inside an invalid field, one of its axes mixed.
-->
<script lang="ts">
	import Field from '../../components/field/Field.svelte';
	import Vector3Input from './Vector3Input.svelte';
</script>

<Field invalid errorText="Move the spawner away from the wall.">
	<Vector3Input
		value={{ x: 1, y: 2, z: 3 }}
		labels={{ x: 'X', y: 'Y', z: 'Z' }}
		mixed={{ y: true }}
		mixedText="Mixed"
	/>
</Field>
