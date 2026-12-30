<!--
@component
An on/off switch with its label (Ark Switch); `checked` binds its state. Its name is required: the
`label` text or `children`, in the regular weight of an option, or an `aria-label` for a switch
shown alone. `description` is a help text under the label, which describes the switch and isn't part
of its name. Under the pointer, a 2 px rim in the stronger border colour (`border-strong`) rings
the track.
Ark's `invalid` turns the track's edge danger (and the checked track). The track is centred on the
label's first line, so a label that wraps keeps it at its top.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Switch } from '@ark-ui/svelte';
	import { cn } from '#lib/utils.js';
	import { useDescribedBy } from '../field/described-by.js';

	/** A size's track, in pixels, and its label's text size. */
	type SizeConfig = { width: number; height: number; label: string };

	const sizes: Record<'sm' | 'md' | 'lg' | 'xl', SizeConfig> = {
		sm: { width: 24, height: 14, label: 'text-xs' },
		md: { width: 30, height: 17, label: 'text-sm' },
		lg: { width: 36, height: 20, label: 'text-base' },
		xl: { width: 52, height: 28, label: 'text-lg' }
	};

	/** The track's border, in pixels: the gap around the thumb. */
	const inset = 2;

	/** The switch's name: its visible label, or an `aria-label` for a switch shown alone. */
	type Name =
		| {
				/** The switch's label, translated. */
				label: string;
				children?: never;
				'aria-label'?: never;
		  }
		| {
				/** A richer label, in place of `label`. */
				children: Snippet;
				label?: never;
				'aria-label'?: never;
		  }
		| {
				/** The name of a switch shown without a label, for assistive technology. */
				'aria-label': string;
				label?: never;
				children?: never;
		  };

	type Props = Name & {
		/** A help text under the label, which describes the switch to assistive technology. */
		description?: string;
		/** Classes merged onto Ark's `Switch.Root`. */
		class?: string;
		/** The control's size. */
		size?: 'sm' | 'md' | 'lg' | 'xl';
		/** The checked track's colour: primary, or neutral (the text colour). */
		variant?: 'default' | 'secondary';
		/** Whether the switch is on (bindable); unset, it starts at Ark's `defaultChecked`. */
		checked?: boolean;
		/** An icon on the thumb while the switch is on, sized and centred by the switch. */
		checkedContent?: Snippet;
		/** An icon on the thumb while the switch is off, sized and centred by the switch. */
		uncheckedContent?: Snippet;
		/** Other props of Ark's `Switch.Root`, such as `defaultChecked`, `disabled` or `onCheckedChange`. */
		[key: string]: unknown;
	};

	let {
		class: className = '',
		size = 'md',
		variant = 'default',
		label,
		'aria-label': ariaLabel,
		description,
		checked = $bindable(undefined),
		checkedContent,
		uncheckedContent,
		children,
		...rest
	}: Props = $props();

	const id = $props.id();
	const descriptionId = `${id}-description`;
	const describedBy = useDescribedBy(() => (description ? descriptionId : undefined));

	// The label's text size is set on the root, so the track's `1lh` is the label's line height: its
	// top margin centres it on the label's first line.
	const sizing = $derived(sizes[size]);
	// Every length follows from the track, so each size is right by construction: the thumb fills
	// the track's height inside its border, travels the rest of its width (the same gap at both
	// ends), and holds an icon of 60% of its size, centred.
	const thumb = $derived(sizing.height - 2 * inset);
	const travel = $derived(sizing.width - sizing.height);
	const icon = $derived(Math.round(thumb * 0.6));
</script>

<Switch.Root
	class={cn(
		'relative flex cursor-pointer items-start gap-2 data-disabled:pointer-events-none data-disabled:opacity-50 touch:min-h-touch-target touch:min-w-touch-target touch:items-center',
		sizing.label,
		className
	)}
	data-slot="switch"
	bind:checked
	{...rest}
>
	<Switch.Control
		class={cn(
			'hit-area inline-flex shrink-0 items-center rounded-full border-2 border-transparent bg-faint transition-colors outline-none data-focus-visible:ring-[length:var(--focus-ring-width)] data-focus-visible:ring-primary-strong data-focus-visible:ring-offset-[length:var(--focus-ring-offset)] data-focus-visible:ring-offset-background focus-lift:data-focus-visible:[scale:var(--focus-lift-scale)]',
			// Under the pointer, a 2 px rim in the stronger border colour, as a field's border turns
			// stronger: a lighter or darker track would take its thumb's contrast under 3:1 in one theme.
			'data-hover:not-data-focus-visible:ring-2 data-hover:not-data-focus-visible:ring-border-strong',
			{
				'data-[state=checked]:bg-primary': variant === 'default',
				'data-[state=checked]:bg-fg-2': variant === 'secondary'
			},
			'data-invalid:border-danger data-invalid:data-[state=checked]:bg-danger'
		)}
		style="width: {sizing.width}px; height: {sizing.height}px; margin-top: calc((1lh - {sizing.height}px) / 2); --switch-travel: {travel}px; --switch-icon: {icon}px;"
	>
		<Switch.Thumb
			class={cn(
				'group pointer-events-none relative flex items-center justify-center rounded-full bg-paper shadow-sm ring-0 transition-transform duration-150 ease-standard',
				'data-[state=unchecked]:translate-x-0',
				// The neutral checked track is the text colour, light in the dark theme, where a white
				// thumb would hardly show: the thumb takes the page colour, which contrasts with the
				// track in both themes.
				variant === 'secondary' && 'data-[state=checked]:bg-background',
				'data-[state=checked]:translate-x-(--switch-travel)'
			)}
			style="width: {thumb}px; height: {thumb}px;"
		>
			{#if checkedContent}
				<span
					class={cn(
						'absolute inset-0 flex scale-50 items-center justify-center opacity-0 transition-all duration-200 group-data-[state=checked]:scale-100 group-data-[state=checked]:opacity-100 [&_svg]:size-(--switch-icon)',
						{
							'text-primary-strong': variant === 'default',
							'text-muted': variant === 'secondary'
						}
					)}
				>
					{@render checkedContent()}
				</span>
			{/if}
			{#if uncheckedContent}
				<span
					class="absolute inset-0 flex scale-50 items-center justify-center text-muted opacity-0 transition-all duration-200 group-data-[state=unchecked]:scale-100 group-data-[state=unchecked]:opacity-100 [&_svg]:size-(--switch-icon)"
				>
					{@render uncheckedContent()}
				</span>
			{/if}
		</Switch.Thumb>
	</Switch.Control>
	{#if description}
		<!-- Beside the label's element, not in it: what the label holds is the switch's name. -->
		<span class="grid min-w-0 gap-0.5">
			{@render name()}
			<span id={descriptionId} class="text-xs text-muted" data-slot="switch-description">
				{description}
			</span>
		</span>
	{:else}
		{@render name()}
	{/if}
	<Switch.HiddenInput role="switch" aria-label={ariaLabel} aria-describedby={describedBy()} />
</Switch.Root>

{#snippet name()}
	{#if label || children}
		<Switch.Label>
			{#if children}
				{@render children()}
			{:else}
				{label}
			{/if}
		</Switch.Label>
	{/if}
{/snippet}
