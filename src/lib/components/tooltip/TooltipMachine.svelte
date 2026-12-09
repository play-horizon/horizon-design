<!--
@component
The part of a tooltip loaded on demand (`tooltipMachine`): Ark's tooltip machine, which finds
its triggers by their ids, and the tooltip itself (`TooltipContent`). It renders no trigger: the
component it belongs to keeps rendering its triggers, which take the machine's props once
`onstart` has handed it over. Internal to the kit.
-->
<script module lang="ts">
	import type { Snippet } from 'svelte';
	import type { TooltipRootProps, UseTooltipReturn } from '@ark-ui/svelte/tooltip';

	/** The props of `TooltipMachine`. */
	export interface TooltipMachineProps {
		/** The props of Ark's tooltip root: the machine's (an `id` among them) and the presence's. */
		root: TooltipRootProps & { id: string };
		/** The tooltip's text, or a snippet. */
		content: string | Snippet;
		/** Classes merged onto the tooltip. */
		contentClass?: string;
		/** Called once the machine has started, with its API. */
		onstart: (machine: UseTooltipReturn) => void;
	}
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { Tooltip, useTooltip } from '@ark-ui/svelte/tooltip';
	import { splitPresenceProps } from '@ark-ui/svelte/presence';
	import TooltipContent from './TooltipContent.svelte';

	let { root, content, contentClass = '', onstart }: TooltipMachineProps = $props();

	const [presenceProps, machineProps] = $derived(splitPresenceProps(root));
	const machine = useTooltip(() => machineProps);

	// Ark starts the machine as it mounts, before this runs: the machine can take events now.
	onMount(() => onstart(machine));
</script>

<Tooltip.RootProvider value={machine} {...presenceProps}>
	<TooltipContent {content} class={contentClass} />
</Tooltip.RootProvider>
