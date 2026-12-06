<!--
@component
Test fixture of `Steps.test.ts`: a three-step `Steps` inside Ark's `LocaleProvider` set to Arabic,
a right-to-left locale.
-->
<script lang="ts">
	import { LocaleProvider } from '@ark-ui/svelte/locale';
	import Steps from './Steps.svelte';
</script>

{#snippet content()}
	<p>Step content</p>
{/snippet}

<LocaleProvider locale="ar">
	<Steps
		previousLabel="Back"
		nextLabel="Next"
		steps={['Account', 'Profile', 'Review'].map((title) => ({
			id: title.toLowerCase(),
			title,
			content
		}))}
	/>
</LocaleProvider>
