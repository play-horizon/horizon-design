<!--
@component
Docs: Scrim. A window drawn as two pages, its bar and its content: the content's dialog darkens the
page, which says so (`pageScrim`), and the bar shows a scrim of its own meanwhile.
-->
<script lang="ts">
	import { Button, buttonVariants } from '#lib/components/button/index.js';
	import { Card } from '#lib/components/card/index.js';
	import { Dialog } from '#lib/components/dialog/index.js';
	import { pageScrim, Scrim } from '#lib/components/scrim/index.js';
</script>

<Card
	title="A window of two pages"
	description="The bar stands for another page of the window: it is darkened while a dialog darkens this one."
>
	<div class="overflow-hidden rounded-lg border border-border">
		<!-- The transform keeps the scrim, fixed, inside the bar. -->
		<div
			class="flex translate-x-0 gap-2 border-b border-border bg-sunken p-2"
			inert={pageScrim.isShown}
		>
			<Button size="sm">Home</Button>
			<Button size="sm">Castle</Button>
			<Scrim open={pageScrim.isShown} />
		</div>
		<div class="p-6">
			<Dialog
				title="Rename the game"
				description="The bar above is darkened with the page."
				closeLabel="Close"
				triggerClass={buttonVariants()}
			>
				{#snippet trigger()}Rename{/snippet}
			</Dialog>
		</div>
	</div>
</Card>
