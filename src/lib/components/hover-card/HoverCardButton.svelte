<!--
@component
`HoverCard`'s trigger button, the part `OverlayTrigger` renders: Ark's trigger props, through the
card's `HoverCardOpening` (opening on hover and on keyboard focus, each after its delay), merged
with the props it is given (its classes, its `data-slot`, a tooltip's props).
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { mergeProps } from '@ark-ui/svelte/utils';
	import { triggerPropsOf } from './opening.svelte.js';

	let { children, ...props }: HTMLAttributes<HTMLElement> & { 'data-slot': string } = $props();

	const triggerProps = triggerPropsOf();
</script>

<button {...mergeProps(triggerProps(), props)}>
	{@render children?.()}
</button>
