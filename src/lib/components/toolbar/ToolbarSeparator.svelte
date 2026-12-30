<!--
@component
A divider between groups of tools in a `Toolbar` or an `ActionBar`: a line across it.
-->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { toolbarContext } from './toolbar-context';

	let {
		class: className = '',
		...rest
	}: {
		/** Classes merged onto the divider. */
		class?: string;
		/** Other attributes of the divider. */
		[key: string]: unknown;
	} = $props();

	const toolbar = toolbarContext();
	const column = $derived(toolbar.orientation === 'vertical');
</script>

<div
	class={cn(
		'shrink-0 self-center bg-border-strong',
		column ? 'my-1 h-px w-4' : 'mx-1 h-4 w-px',
		className
	)}
	role="separator"
	aria-orientation={column ? 'horizontal' : 'vertical'}
	data-slot="toolbar-separator"
	{...rest}
></div>
