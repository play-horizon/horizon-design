<!--
@component
The theme switch: three round icon buttons (system, dark, light) on a sunken pill track, with a
raised round thumb that slides to the chosen one: the look of every segmented track of the kit. Its
heights are the control scale's (sm 26 px, md 30 px). Under the touch density each button is
48 px, a target of its own. Choosing calls `theme.set`, which saves the mode and crossfades the page
while the thumb slides (both at once under reduced motion). The labels name each mode, both for assistive
technology and in each button's tooltip; the app passes them translated. The track is as wide as its
buttons in any layout, a flex column or a grid included; `class="w-full"` stretches it.
-->
<script lang="ts" module>
	/** The switch's accessible texts. */
	export interface ThemeSwitchLabels {
		/** The group's name, such as "Theme". */
		group: string;
		/** The system mode's name, such as "System". */
		system: string;
		/** The dark mode's name, such as "Dark". */
		dark: string;
		/** The light mode's name, such as "Light". */
		light: string;
	}
</script>

<script lang="ts">
	import { mergeProps } from '@ark-ui/svelte/utils';
	import { cn } from '#lib/utils.js';
	import Tooltip from '../tooltip/Tooltip.svelte';
	import MingcuteComputerLine from '~icons/mingcute/computer-line';
	import MingcuteMoonLine from '~icons/mingcute/moon-line';
	import MingcuteSunLine from '~icons/mingcute/sun-line';
	import { theme, type ThemeMode } from '#lib/theme.svelte.js';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { segmentedTrack } from '#lib/segmented-track/segmented-track.js';
	import { slidingIndicator, slidingIndicatorClasses } from '#lib/motion/sliding-indicator.js';

	let {
		labels,
		size = 'md',
		tooltipSide = 'bottom',
		class: className = '',
		...rest
	}: {
		/** The names of the group and of each mode, translated. */
		labels: ThemeSwitchLabels;
		/** The control's size. */
		size?: 'sm' | 'md';
		/** The side of the buttons their tooltips show on. */
		tooltipSide?: 'top' | 'bottom' | 'left' | 'right';
		/** Classes merged onto the `<div>`. */
		class?: string;
		/**
		 * Other attributes of the `<div>`, such as `data-density="touch"`, which gives this switch
		 * alone the touch density's 48 px targets.
		 */
		[key: string]: unknown;
	} = $props();

	const modes = [
		{ value: 'system', Icon: MingcuteComputerLine },
		{ value: 'dark', Icon: MingcuteMoonLine },
		{ value: 'light', Icon: MingcuteSunLine }
	] as const satisfies { value: ThemeMode; Icon: unknown }[];

	// The last choice still crossfading the page, if any. Its thumb and its icons are parts of their own of
	// the page's view transition meanwhile (`styles/motion.css`), so the browser slides the thumb, under
	// the icons, from one mode to the other. Only the switch pressed is so: such names are unique.
	let crossfade = $state.raw<Promise<void>>();

	async function choose(mode: ThemeMode) {
		const started = theme.set(mode);
		crossfade = started;
		await started;
		// A later choice may be crossfading by now: leave it its parts.
		if (crossfade === started) crossfade = undefined;
	}
</script>

<div
	{...rest}
	role="group"
	aria-label={labels.group}
	class={cn(
		'group relative inline-flex h-fit w-fit',
		segmentedTrack.track,
		segmentedTrack.sizes[size].track,
		'rounded-full',
		className
	)}
	data-slot="theme-switch"
	{@attach slidingIndicator('[aria-pressed="true"]')}
>
	<span
		class={cn(slidingIndicatorClasses, 'rounded-full', segmentedTrack.raised)}
		style:view-transition-name={crossfade && 'hd-theme-thumb'}
		aria-hidden="true"
		data-slot="theme-switch-indicator"
	></span>
	{#each modes as mode (mode.value)}
		<Tooltip content={labels[mode.value]} positioning={{ placement: tooltipSide }}>
			{#snippet trigger(props)}
				<!-- The press runs beside the tooltip's own click handler, which closes it. -->
				<button
					{...mergeProps(props, { onclick: () => choose(mode.value) })}
					type="button"
					aria-pressed={theme.mode === mode.value}
					aria-label={labels[mode.value]}
					style:view-transition-name={crossfade && `hd-theme-${mode.value}`}
					data-slot="theme-switch-button"
					class={cn(
						'hit-area relative grid place-items-center rounded-full text-muted transition-colors hover:text-fg',
						focusRing.control,
						// The control's height less the track's border and padding (2 × 4 px); under the
						// touch density, a touch target, each button a target of its own.
						size === 'sm' ? 'size-4.5 [&_svg]:size-3.5' : 'size-5.5 [&_svg]:size-4',
						'touch:size-touch-target',
						theme.mode === mode.value && 'text-fg'
					)}
				>
					<mode.Icon aria-hidden="true" />
				</button>
			{/snippet}
		</Tooltip>
	{/each}
</div>
