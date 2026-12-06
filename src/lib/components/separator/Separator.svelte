<!--
@component
A horizontal or vertical divider. Decorative by default, hidden from assistive technology; with
`decorative` false, it is announced as a separator. A horizontal line takes its container's width;
a vertical one stretches to the height of the flex or grid row it sits in (`align-self: stretch`),
so the row needs no height of its own. Outside such a row, give a vertical line its height with
`class`.
-->
<script lang="ts">
	import { cn } from '#lib/utils.js';

	let {
		class: className = '',
		orientation = 'horizontal',
		decorative = true,
		...rest
	}: {
		/** Classes added to the line. */
		class?: string;
		/** A horizontal line, full width, or a vertical one, as tall as its flex or grid row. */
		orientation?: 'horizontal' | 'vertical';
		/** Whether it only decorates; false when it separates content assistive technology should know apart. */
		decorative?: boolean;
		/** Other attributes, passed on to the `<div>`. */
		[key: string]: unknown;
	} = $props();
</script>

<div
	class={cn(
		'shrink-0 bg-border',
		orientation === 'horizontal' ? 'h-px w-full' : 'w-px self-stretch',
		className
	)}
	data-slot="separator"
	role={decorative ? 'none' : 'separator'}
	aria-orientation={decorative ? undefined : orientation}
	{...rest}
></div>
