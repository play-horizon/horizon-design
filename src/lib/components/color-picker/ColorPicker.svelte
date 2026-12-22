<!--
@component
Picks a colour: a hex field and a swatch trigger opening an area, hue and alpha sliders and
fields (Ark ColorPicker). The hex field and the trigger are medium controls (30 px), the fields of
the popover small ones (26 px), every field drawn by the field recipe (`fieldVariants`). The hex
fields show 8 digits, the alpha always written (`FF` when opaque), and take 3, 4, 6 or 8 digits
(opaque without alpha digits). Under the controls, the colour is written in each of `formats` at
once (hex, `rgba()` and `hsla()` by default), each value in a `Clipboard` that copies it, and under
them the `swatches`, preset colours of 24 px that wrap onto as many lines as they need, the chosen
one ringed in the text colour and pressed (`aria-pressed`), each named in a tooltip; no swatches,
no row. `labels` names every control for assistive technology and gives the values the sliders
announce, rounded; the trigger is named by `labels.trigger`, its tooltip's text, and the visible
`label` names the hex field. Disabled, the field, the trigger and the label are dimmed; the trigger
stays focusable (`aria-disabled`), so its tooltip still names it. The keyboard focus draws the
field ring (`focusRing.field`) on the hex and alpha fields, and the control ring on the trigger,
the thumbs and the swatches.
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import {
		ColorPicker,
		type ColorPickerColor as Color,
		type ColorPickerValueChangeDetails,
		type UseColorPickerContext
	} from '@ark-ui/svelte';
	import { Portal } from '@ark-ui/svelte/portal';
	import { useLocaleContext } from '@ark-ui/svelte/locale';
	import { mergeProps } from '@ark-ui/svelte/utils';
	import { cn } from '#lib/utils.js';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { focusableDisabled } from '#lib/focus/focusable-disabled.js';
	import { formatColor, parseHex, round, type ColorFormat } from './formats';
	import { sliderSteps, stepChannel } from './slider-keys';
	import { fieldVariants } from '../input/field-variants.js';
	import type { FieldSize } from '../input/sizes.js';
	import { textsTypedBeforeHydration } from '../input/typed-before-hydration.js';
	import Clipboard from '../clipboard/Clipboard.svelte';
	import Tooltip from '../tooltip/Tooltip.svelte';

	let {
		class: className = '',
		label = '',
		labels,
		value = $bindable(),
		onValueChange,
		swatches = [],
		formats = ['hexa', 'rgba', 'hsla'],
		disabled = false,
		readOnly = false,
		ids: appIds,
		...rest
	}: {
		/** Classes merged onto the root. */
		class?: string;
		/** The visible label above the field, such as "Material colour"; it names the hex field. */
		label?: string;
		/** The accessible names of the controls. */
		labels: {
			/** The swatch button that opens the picker, such as "Choose a colour". */
			trigger: string;
			/** The saturation and brightness area, such as "Saturation and brightness". */
			area: string;
			/** The role the area is announced as, such as "2D slider". */
			areaRoleDescription: string;
			/**
			 * The area's announced value, from its saturation and brightness (lightness under an HSL
			 * `format`), each a whole number from 0 to 100, such as
			 * `Saturation ${saturation}, brightness ${brightness}`.
			 */
			areaValue: (saturation: number, brightness: number) => string;
			/** The hue slider, such as "Hue". */
			hue: string;
			/**
			 * The hue slider's announced value, from the hue in whole degrees, such as
			 * `${hue} degrees`.
			 */
			hueValue: (hue: number) => string;
			/** The alpha slider and field, such as "Opacity". */
			alpha: string;
			/**
			 * The alpha slider's announced value, from the alpha from 0 to 1 to two decimals, such as
			 * `${Math.round(alpha * 100)}%`.
			 */
			alphaValue: (alpha: number) => string;
			/** The hex fields, such as "Hex". */
			hex: string;
			/** A preset swatch, its name and its tooltip, from its colour string, such as `Use ${color}`. */
			swatch: (color: string) => string;
			/** The list of the colour's values in `formats`, such as "Colour values". */
			formats: string;
			/** The name of the field holding the value in `format`, such as "Hex" for `hexa`. */
			format: (format: ColorFormat) => string;
			/**
			 * The copy button of each value, its name and its tooltip, from the value and whether it
			 * was just copied, such as `copied ? 'Copied' : `Copy ${value}``.
			 */
			copy: (value: string, copied: boolean) => string;
		};
		/** The colour (bindable), from `parseColor`; when unset, `defaultValue` gives the first one. */
		value?: Color;
		/** Called with the new colour while it changes. */
		onValueChange?: (details: ColorPickerValueChangeDetails) => void;
		/** Preset colours offered under the picker, as CSS colour strings; none when empty. */
		swatches?: readonly string[];
		/** The formats the colour is written in under the controls, in order; none when empty. */
		formats?: readonly ColorFormat[];
		/** Turns every control off. */
		disabled?: boolean;
		/** Shows the colour without letting it change. */
		readOnly?: boolean;
		/** Ark's `ids`, merged with the ids the kit gives the buttons it adds a tooltip to, which win. */
		ids?: ComponentProps<typeof ColorPicker.Root>['ids'];
		/** Other props of Ark's `ColorPicker.Root`, such as `defaultValue` and `name`. */
		[key: string]: unknown;
	} = $props();

	type Api = ReturnType<UseColorPickerContext>;
	type Format = Api['format'];

	/** The colour in the HSB or HSL form the area and the sliders work in, chosen as Ark does. */
	function toAreaColor(color: Color, format: Format): Color {
		return color.toFormat(format.startsWith('hsl') ? 'hsla' : 'hsba');
	}

	// The trigger's id, shared by Ark's color picker and its tooltip, which both find it by id; the
	// label's and the hex field's, which name the field.
	const componentId = $props.id();
	const triggerId = `${componentId}-trigger`;
	const labelId = `${componentId}-label`;
	const hexId = `${componentId}-hex`;

	// The text typed into the hex field before hydration is read once, as the component starts. A
	// field the user has left would have committed it (its change
	// event): it is committed now, when it reads as a colour. A field still focused keeps it as typed,
	// until its change event or Enter commits it, or the colour changes otherwise.
	let typedHex = $state<string>();
	const typedBeforeHydration = textsTypedBeforeHydration([hexId])?.[0];
	if (typedBeforeHydration !== undefined) {
		if (document.activeElement?.id === hexId) typedHex = typedBeforeHydration;
		else value = parseHex(typedBeforeHydration) ?? value;
	}

	// The direction the picker mirrors its area and sliders by, as Ark does.
	const locale = useLocaleContext();

	/** Moves a slider by a key, whose default the machine then leaves alone. */
	function pressSliderKey(event: KeyboardEvent, api: Api, channel: 'hue' | 'alpha') {
		if (disabled || readOnly || api.dragging) return;
		const steps = sliderSteps(event, locale().dir === 'rtl');
		if (steps === undefined) return;
		event.preventDefault();
		api.setValue(stepChannel(toAreaColor(api.value, api.format), channel, steps, api.format));
	}

	/** Takes the typed hex when it reads as a colour; otherwise puts the current one back. */
	function commitHex(input: HTMLInputElement, current: Color, setValue: (color: Color) => void) {
		const typed = parseHex(input.value);
		typedHex = undefined;
		if (typed) setValue(typed);
		input.value = formatColor(typed ?? current, 'hexa');
	}
</script>

{#snippet hexField(size: FieldSize, id?: string)}
	<ColorPicker.Context>
		{#snippet render(api)}
			<!-- The field under the visible label is named by it, then by `labels.hex`. -->
			<input
				type="text"
				{id}
				aria-label={labels.hex}
				aria-labelledby={id && label ? `${labelId} ${id}` : undefined}
				spellcheck="false"
				autocomplete="off"
				maxlength={9}
				class={fieldVariants({ size, className: 'font-mono' })}
				data-slot="color-picker-hex"
				data-hydration-key={id}
				value={(id === hexId ? typedHex : undefined) ?? formatColor(api().value, 'hexa')}
				{disabled}
				readonly={readOnly}
				onchange={(event) => commitHex(event.currentTarget, api().value, api().setValue)}
				onkeydown={(event) => {
					if (event.key === 'Enter') commitHex(event.currentTarget, api().value, api().setValue);
				}}
			/>
		{/snippet}
	</ColorPicker.Context>
{/snippet}

<ColorPicker.Root
	class={cn('flex flex-col gap-1.5', className)}
	data-slot="color-picker"
	{value}
	{disabled}
	{readOnly}
	ids={{ ...appIds, trigger: triggerId, label: labelId }}
	onValueChange={(details) => {
		value = details.value;
		typedHex = undefined;
		onValueChange?.(details);
	}}
	{...rest}
>
	{#if label}
		<!-- Ark points the label at its hidden input, and its click at nothing: it labels the hex
		     field instead. -->
		<ColorPicker.Label
			for={hexId}
			class="text-sm font-medium text-fg data-disabled:opacity-50"
			onclick={() => document.getElementById(hexId)?.focus()}
		>
			{label}
		</ColorPicker.Label>
	{/if}
	<ColorPicker.Control class="flex items-center gap-2">
		{@render hexField('md', hexId)}
		<Tooltip content={labels.trigger} {triggerId}>
			{#snippet trigger(props)}
				<!-- Ark names the trigger by the label; pointing its labelledby at itself names it by
				     its own aria-label, the tooltip's text. Disabled, it stays focusable, so its
				     tooltip still names it (the control dims it). -->
				<ColorPicker.Trigger
					{...mergeProps(props, focusableDisabled(disabled))}
					aria-label={labels.trigger}
					aria-labelledby={triggerId}
					class={cn(
						'hit-area inline-flex size-control-md shrink-0 items-center justify-center rounded-lg border border-border transition-opacity not-aria-disabled:hover:opacity-90 aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
						focusRing.control
					)}
				>
					<ColorPicker.TransparencyGrid class="rounded-md" />
					<ColorPicker.Context>
						{#snippet render(api)}
							<ColorPicker.Swatch value={api().value} class="size-full rounded-md" />
						{/snippet}
					</ColorPicker.Context>
				</ColorPicker.Trigger>
			{/snippet}
		</Tooltip>
	</ColorPicker.Control>
	<Portal>
		<ColorPicker.Positioner>
			<ColorPicker.Content
				aria-label={labels.trigger}
				class="z-80 flex w-64 flex-col gap-3 rounded-xl border border-border bg-raised p-4 shadow-lg outline-none data-[state=closed]:animate-zoom-out data-[state=open]:animate-zoom-in touch:gap-4.5"
				data-slot="color-picker-content"
			>
				<ColorPicker.Context>
					{#snippet render(api)}
						{@const area = toAreaColor(api().value, api().format)}
						{@const [, xChannel, yChannel] = area.getChannels()}
						<ColorPicker.Area class="h-36 w-full overflow-hidden rounded-lg">
							<ColorPicker.AreaBackground class="h-full w-full rounded-lg" />
							<ColorPicker.AreaThumb
								aria-label={labels.area}
								aria-roledescription={labels.areaRoleDescription}
								aria-valuetext={labels.areaValue(
									round(area.getChannelValue(xChannel)),
									round(area.getChannelValue(yChannel))
								)}
								class={cn('size-4 rounded-full border-2 border-paper shadow-md', focusRing.control)}
							/>
						</ColorPicker.Area>

						<ColorPicker.ChannelSlider channel="hue" class="hit-area h-3 w-full rounded-full">
							<ColorPicker.ChannelSliderTrack class="h-full w-full rounded-full" />
							<ColorPicker.ChannelSliderThumb
								aria-label={labels.hue}
								aria-valuetext={labels.hueValue(round(area.getChannelValue('hue')))}
								onkeydown={(event: KeyboardEvent) => pressSliderKey(event, api(), 'hue')}
								class={cn(
									'size-4 -translate-1/2 rounded-full border-2 border-paper shadow-md',
									focusRing.control
								)}
							/>
						</ColorPicker.ChannelSlider>

						<ColorPicker.ChannelSlider
							channel="alpha"
							class="hit-area h-3 w-full rounded-full touch:mt-4.5"
						>
							<ColorPicker.TransparencyGrid class="rounded-full" />
							<ColorPicker.ChannelSliderTrack class="h-full w-full rounded-full" />
							<ColorPicker.ChannelSliderThumb
								aria-label={labels.alpha}
								aria-valuetext={labels.alphaValue(round(area.getChannelValue('alpha'), 2))}
								onkeydown={(event: KeyboardEvent) => pressSliderKey(event, api(), 'alpha')}
								class={cn(
									'size-4 -translate-1/2 rounded-full border-2 border-paper shadow-md',
									focusRing.control
								)}
							/>
						</ColorPicker.ChannelSlider>
					{/snippet}
				</ColorPicker.Context>

				<div class="flex gap-2">
					{@render hexField('sm')}
					<ColorPicker.ChannelInput
						channel="alpha"
						aria-label={labels.alpha}
						class={fieldVariants({ size: 'sm', className: 'w-16 shrink-0 font-mono' })}
					/>
				</div>

				{#if formats.length > 0}
					<ColorPicker.Context>
						{#snippet render(api)}
							<ul
								aria-label={labels.formats}
								class="grid gap-1.5 border-t border-border pt-3 font-mono"
								data-slot="color-picker-formats"
							>
								{#each formats as format (format)}
									{@const text = formatColor(api().value, format)}
									<li class="min-w-0">
										<Clipboard
											value={text}
											label={labels.format(format)}
											hideLabel
											translations={{ triggerLabel: (copied) => labels.copy(text, copied) }}
										/>
									</li>
								{/each}
							</ul>
						{/snippet}
					</ColorPicker.Context>
				{/if}

				{#if swatches.length > 0}
					<!-- 24 px targets (WCAG 2.5.8), wrapping onto as many lines as they need. Ark marks the
					     chosen swatch only with `data-state`: `aria-pressed` tells assistive technology.
					     The chosen one is ringed in the text colour, so the focus ring, in the primary
					     colour, tells which swatch has the focus; it wins on the chosen one too. -->
					<ColorPicker.Context>
						{#snippet render(api)}
							<ColorPicker.SwatchGroup
								class="flex flex-wrap gap-1.5 touch:gap-6"
								data-slot="color-picker-swatches"
							>
								{#each swatches as color (color)}
									{@const name = labels.swatch(color)}
									<Tooltip content={name}>
										{#snippet trigger(props)}
											<ColorPicker.SwatchTrigger
												{...props}
												value={color}
												aria-label={name}
												aria-pressed={api().getSwatchTriggerState({ value: color }).checked}
												class={cn(
													'hit-area size-6 shrink-0 rounded-md border border-border shadow-sm ring-offset-2 ring-offset-raised transition-transform hover:scale-110 data-[state=checked]:ring-2 data-[state=checked]:ring-fg',
													focusRing.control,
													'data-[state=checked]:focus-visible:ring-primary'
												)}
												data-slot="color-picker-swatch"
											>
												<ColorPicker.Swatch value={color} class="size-full rounded-md" />
											</ColorPicker.SwatchTrigger>
										{/snippet}
									</Tooltip>
								{/each}
							</ColorPicker.SwatchGroup>
						{/snippet}
					</ColorPicker.Context>
				{/if}
			</ColorPicker.Content>
		</ColorPicker.Positioner>
	</Portal>
	<ColorPicker.HiddenInput />
</ColorPicker.Root>
