<!--
@component
Picks a colour: a hex field and a swatch trigger opening an area, hue and alpha sliders and fields
(Ark ColorPicker). The hex field and the trigger are controls of the picker's `size`, medium (30 px)
by default, the fields of the popover small ones (26 px), every field drawn by the field recipe
(`fieldVariants`). The hex fields
show 8 digits, the alpha always written (`FF` when opaque), and take 3, 4, 6 or 8 digits (opaque
without alpha digits). With `opacity={false}`, the picker is for a colour whose opacity means
nothing: it has no alpha slider or field, writes every colour it shows without its alpha (6 hex
digits), and shows, takes and reports each one opaque, whatever the alpha it is given. Under the
controls, the colour is written in each of `formats` at once (hex, `rgba()` and `hsla()` by
default), each value in a `Clipboard` that copies it, and under them the `swatches`, preset colours
of 24 px that wrap onto as many lines as they need, the chosen one ringed in the text colour and
pressed (`aria-pressed`), each named in a tooltip; no swatches, no row. In a window too short for
it, the popover scrolls, and follows the area's thumb as the keyboard moves it. `labels` names every control
for assistive technology and gives the values the sliders announce, rounded; the trigger's
tooltip is `labels.trigger`. `label` names the hex fields and the trigger, before their own names, so
each says which colour it is; it shows above the field unless `hideLabel` keeps it for assistive technology only. Disabled, the
field, the trigger and the label are dimmed; the trigger stays focusable (`aria-disabled`), so its
tooltip still names it. `onValueChange` reports every change as it happens, and `onValueChangeEnd`
each finished one, once, however the colour was chosen (Ark's machine reports it for its drags and
its opacity field alone). The keyboard focus draws the field ring (`focusRing.field`) on the hex and
alpha fields, and the control ring on the trigger, the thumbs and the swatches.
-->
<script lang="ts">
	import { onMount, tick, untrack, type ComponentProps } from 'svelte';
	import {
		ColorPicker,
		parseColor,
		type ColorPickerColor as Color,
		type ColorPickerOpenChangeDetails,
		type ColorPickerValueChangeDetails,
		type UseColorPickerContext
	} from '@ark-ui/svelte';
	import { useEnvironmentContext } from '@ark-ui/svelte/environment';
	import OverlayPortal from '#lib/overlay/OverlayPortal.svelte';
	import { useLocaleContext } from '@ark-ui/svelte/locale';
	import { mergeProps } from '@ark-ui/svelte/utils';
	import { cn } from '#lib/utils.js';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { focusableDisabled } from '#lib/focus/focusable-disabled.js';
	import { overlayPositioning, type OverlayPositioning } from '#lib/overlay/positioning.js';
	import { formatColor, isSameColor, parseHex, round, toOpaque, type ColorFormat } from './formats';
	import { sliderSteps, stepChannel } from './slider-keys';
	import { fieldVariants } from '../input/field-variants.js';
	import type { FieldSize } from '../input/sizes.js';
	import { textsTypedBeforeHydration } from '../input/typed-before-hydration.js';
	import Clipboard from '../clipboard/Clipboard.svelte';
	import Tooltip from '../tooltip/Tooltip.svelte';

	/**
	 * Each size's gap between the hex field and the trigger, the trigger's box, with the field's
	 * radius, and the radius of what it frames.
	 */
	const sizes: Record<FieldSize, { gap: string; trigger: string; swatch: string }> = {
		sm: { gap: 'gap-1.5', trigger: 'size-control-sm rounded-md', swatch: 'rounded-sm' },
		md: { gap: 'gap-2', trigger: 'size-control-md rounded-lg', swatch: 'rounded-md' },
		lg: { gap: 'gap-2.5', trigger: 'size-control-lg rounded-lg', swatch: 'rounded-md' }
	};

	let {
		class: className = '',
		label = '',
		hideLabel = false,
		size = 'md',
		labels,
		value = $bindable(),
		defaultValue,
		opacity = true,
		onValueChange,
		onValueChangeEnd,
		onOpenChange,
		swatches = [],
		formats = ['hexa', 'rgba', 'hsla'],
		disabled = false,
		readOnly = false,
		ids: appIds,
		positioning,
		...rest
	}: {
		/** Classes merged onto the root. */
		class?: string;
		/**
		 * The label above the field, such as "Material colour"; it names the hex fields and the swatch
		 * button, before `labels.hex` ("Material colour Hex") and `labels.trigger`.
		 */
		label?: string;
		/** Keeps `label` for assistive technology only, without showing it. */
		hideLabel?: boolean;
		/** The height of the hex field and of the swatch button. */
		size?: FieldSize;
		/** The accessible names of the controls. */
		labels: {
			/** The swatch button that opens the picker, after `label`, such as "Choose a colour". */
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
			/** The alpha slider and field, such as "Opacity"; not shown with `opacity={false}`. */
			alpha: string;
			/**
			 * The alpha slider's announced value, from the alpha from 0 to 1 to two decimals, such as
			 * `${Math.round(alpha * 100)}%`.
			 */
			alphaValue: (alpha: number) => string;
			/** The hex fields, after `label`, such as "Hex". */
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
		/** The first colour when `value` is unset, from `parseColor`. */
		defaultValue?: Color;
		/**
		 * Whether the colour's opacity can be chosen. Without it, the colour is always opaque: the
		 * alpha of the one given, of a swatch or of a typed hex counts for nothing.
		 */
		opacity?: boolean;
		/** Called with the new colour while it changes. */
		onValueChange?: (details: ColorPickerValueChangeDetails) => void;
		/**
		 * Called once with the colour when a change of it is finished: a drag released, a key pressed
		 * on the area or a slider, a hex or an opacity typed in (as the focus leaves or on Enter), a
		 * swatch chosen. One that ends on the colour it started from calls nothing.
		 */
		onValueChangeEnd?: (details: ColorPickerValueChangeDetails) => void;
		/** Called with the new state when the picker opens or closes. */
		onOpenChange?: (details: ColorPickerOpenChangeDetails) => void;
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
		/**
		 * Ark's positioning options, over the kit's; the overlay stays clear of the edges the app
		 * reserves (`--overlay-inset-top` and the other three) whatever they are.
		 */
		positioning?: OverlayPositioning;
		/**
		 * Other props of Ark's `ColorPicker.Root`, such as `name` and `required`. `lazyMount` is on
		 * unless set to `false`: the popover is created as it first opens, not with the page.
		 */
		[key: string]: unknown;
	} = $props();

	type Api = ReturnType<UseColorPickerContext>;
	type Format = Api['format'];

	/** `color` as the picker holds it: opaque when its opacity can't be chosen. */
	function held(color: Color): Color {
		return opacity ? color : toOpaque(color);
	}

	/** The first colour, read once, as Ark reads it. */
	const firstColor = untrack(() => defaultValue);

	/**
	 * The machine's `value`. Without opacity the first colour is held here too: the machine would
	 * keep its alpha when `opacity` is turned off later. Ark writes the machine's own colour here
	 * after each change, which keeps the hue of a grey when the app stores its colours as hex.
	 */
	let given = $derived.by(() => {
		const color = value ?? (opacity ? undefined : firstColor);
		return color && held(color);
	});

	/** `details` as the picker reports them: opaque when the opacity can't be chosen. */
	function reported(details: ColorPickerValueChangeDetails): ColorPickerValueChangeDetails {
		if (opacity || details.value.getChannelValue('alpha') === 1) return details;
		const color = held(details.value);
		return { value: color, valueAsString: color.toString(color.getFormat()) };
	}

	/** Takes and reports a change of the colour. */
	function change(changed: ColorPickerValueChangeDetails) {
		// A form's reset gives back the first colour, whatever its alpha.
		const details = reported(changed);
		value = details.value;
		typedHex = undefined;
		if (choice) choice.last = details;
		onValueChange?.(details);
	}

	/** The colour in the HSB or HSL form the area and the sliders work in, chosen as Ark does. */
	function toAreaColor(color: Color, format: Format): Color {
		return color.toFormat(format.startsWith('hsl') ? 'hsla' : 'hsba');
	}

	// The trigger's id, shared by Ark's color picker and its tooltip, which both find it by id; the
	// label's and the hex fields', which name the fields.
	const componentId = $props.id();
	const environment = useEnvironmentContext();
	const triggerId = `${componentId}-trigger`;
	const labelId = `${componentId}-label`;
	const hexId = `${componentId}-hex`;
	const popoverHexId = `${componentId}-popover-hex`;

	// The text typed into the hex field before hydration is read once, as the component starts, and
	// kept as typed until the field's change event or Enter commits it, or the colour changes
	// otherwise. A field the user has already left had its change event before anything listened to
	// it: it is sent again once the picker runs.
	let typedHex = $state(textsTypedBeforeHydration([hexId])?.[0]);
	onMount(() => {
		const document = environment().getDocument();
		if (typedHex === undefined || document.activeElement?.id === hexId) return;
		document.getElementById(hexId)?.dispatchEvent(new Event('change', { bubbles: true }));
	});

	// The direction the picker mirrors its area and sliders by, as Ark does.
	const locale = useLocaleContext();

	/**
	 * The choice of a colour under way: the colour it started from and the last change it made. Not
	 * shown, so not reactive.
	 */
	let choice: { from: Color; format: Format; last?: ColorPickerValueChangeDetails } | undefined;

	/** Starts a choice, unless a drag, which is one, is under way (a key pressed during it). */
	function startChoice(api: Api) {
		if (!api.dragging) choice = { from: api.value, format: api.format };
	}

	/** Ends the choice, and reports the colour it ends on, unless that is the one it started from. */
	function endChoice(details = choice?.last) {
		const ended = choice;
		choice = undefined;
		if (!ended || !details || isSameColor(details.value, ended.from, ended.format)) return;
		onValueChangeEnd?.(details);
	}

	/** Ends a choice made at once, by a key, a swatch or a typed hex, unless it is part of a drag. */
	function endInstantChoice(api: Api) {
		if (!api.dragging) endChoice();
	}

	/** Chooses `color` at once. */
	function choose(api: Api, color: Color) {
		startChoice(api);
		api.setValue(color);
		endInstantChoice(api);
	}

	/**
	 * Moves a slider by a key, whose default the machine then leaves alone. The colour is held as the
	 * slider gives it, like a drag's: `api.setValue` would write it in `api.format`, where a grey has
	 * no hue.
	 */
	function pressSliderKey(event: KeyboardEvent, api: Api, channel: 'hue' | 'alpha') {
		if (disabled || readOnly || api.dragging) return;
		const steps = sliderSteps(event, locale().dir === 'rtl');
		if (steps === undefined) return;
		event.preventDefault();
		const color = toAreaColor(api.value, api.format);
		const moved = stepChannel(color, channel, steps, api.format);
		if (moved.isEqual(color)) return;
		startChoice(api);
		change({ value: moved, valueAsString: moved.toString(api.format) });
		// After the app took the change, as Ark does: what it stores may have lost the hue.
		given = held(moved);
		endInstantChoice(api);
	}

	/** Scrolls the popover to the area's thumb, which a key moved, in a window too short for both ends. */
	async function revealThumb({ target }: KeyboardEvent) {
		await tick();
		if (target instanceof Element) target.scrollIntoView({ block: 'nearest' });
	}

	/**
	 * Before a press on the area or a slider: the focus leaves the field it is in first, so a text
	 * typed there is taken before the press writes over it.
	 */
	function startDrag(api: () => Api) {
		const { activeElement } = environment().getDocument();
		if (activeElement instanceof HTMLInputElement) activeElement.blur();
		startChoice(api());
	}

	/**
	 * Starts the choice of the typed opacity, which the machine then takes and ends. During a drag,
	 * the opacity joins the drag's choice here instead: the machine ignores the focus leaving then,
	 * and would report an end on Enter, so it is kept from it.
	 */
	function takeOpacity(event: Event, api: Api) {
		if (!api.dragging) return startChoice(api);
		event.preventDefault();
		if (!(event.currentTarget instanceof HTMLInputElement)) return;
		const typed = event.currentTarget.valueAsNumber;
		if (!Number.isNaN(typed)) api.setValue(api.value.withChannelValue('alpha', typed));
	}

	/**
	 * Takes the typed hex when it reads as another colour than the current one, as both are written;
	 * otherwise puts the current one back.
	 */
	function commitHex(input: HTMLInputElement, api: Api) {
		const currentHex = formatColor(api.value, 'hexa', opacity);
		const typed = parseHex(input.value);
		const typedText = typed ? formatColor(typed, 'hexa', opacity) : currentHex;
		typedHex = undefined;
		input.value = typedText;
		if (typed && typedText !== currentHex) choose(api, held(typed));
	}
</script>

{#snippet hexField(size: FieldSize, id: string)}
	<ColorPicker.Context>
		{#snippet render(api)}
			<!-- Named by the label, then by `labels.hex`. -->
			<input
				type="text"
				{id}
				aria-label={labels.hex}
				aria-labelledby={label ? `${labelId} ${id}` : undefined}
				spellcheck="false"
				autocomplete="off"
				maxlength={9}
				class={fieldVariants({ size, className: 'font-mono' })}
				data-slot="color-picker-hex"
				data-hydration-key={id}
				value={(id === hexId ? typedHex : undefined) ?? formatColor(api().value, 'hexa', opacity)}
				{disabled}
				readonly={readOnly}
				onchange={(event) => commitHex(event.currentTarget, api())}
				onkeydown={(event) => {
					if (event.key === 'Enter') commitHex(event.currentTarget, api());
				}}
			/>
		{/snippet}
	</ColorPicker.Context>
{/snippet}

<ColorPicker.Root
	class={cn('relative flex flex-col gap-1.5', className)}
	data-slot="color-picker"
	bind:value={() => given, (color) => (given = color && held(color))}
	{defaultValue}
	{disabled}
	{readOnly}
	ids={{ ...appIds, trigger: triggerId, label: labelId }}
	onValueChange={change}
	onValueChangeEnd={(details) => endChoice(reported(details))}
	onOpenChange={(details) => {
		// Closed during a drag, by Escape, the machine forgets the drag without ending it.
		if (!details.open) endChoice();
		onOpenChange?.(details);
	}}
	lazyMount
	positioning={overlayPositioning(positioning, () => environment().getDocument())}
	{...rest}
>
	{#if label}
		<!-- Ark points the label at its hidden input, and its click at nothing: it labels the hex
		     field instead. -->
		<ColorPicker.Label
			for={hexId}
			class={cn('text-sm font-medium text-fg data-disabled:opacity-50', hideLabel && 'sr-only')}
			onclick={() => environment().getDocument().getElementById(hexId)?.focus()}
		>
			{label}
		</ColorPicker.Label>
	{/if}
	<ColorPicker.Control class={cn('flex items-center', sizes[size].gap)}>
		{@render hexField(size, hexId)}
		<Tooltip content={labels.trigger} {triggerId}>
			{#snippet trigger(props)}
				<!-- Ark names the trigger by the label alone; pointing its labelledby at itself too adds
				     its own aria-label, the tooltip's text. Disabled, it stays focusable, so its
				     tooltip still names it (the control dims it). -->
				<ColorPicker.Trigger
					{...mergeProps(props, focusableDisabled(disabled))}
					aria-label={labels.trigger}
					aria-labelledby={label ? `${labelId} ${triggerId}` : triggerId}
					class={cn(
						'hit-area inline-flex shrink-0 items-center justify-center border border-border transition-opacity not-aria-disabled:hover:opacity-90 aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
						sizes[size].trigger,
						focusRing.control
					)}
				>
					<ColorPicker.TransparencyGrid class={sizes[size].swatch} />
					<ColorPicker.Context>
						{#snippet render(api)}
							<ColorPicker.Swatch value={api().value} class={cn('size-full', sizes[size].swatch)} />
						{/snippet}
					</ColorPicker.Context>
				</ColorPicker.Trigger>
			{/snippet}
		</Tooltip>
	</ColorPicker.Control>
	<OverlayPortal>
		<ColorPicker.Positioner>
			<ColorPicker.Content
				aria-label={labels.trigger}
				class="z-80 flex max-h-(--available-height) w-64 scroll-p-4 flex-col gap-3 overflow-y-auto rounded-xl border border-border bg-raised p-4 shadow-lg outline-none *:shrink-0 data-[state=closed]:animate-zoom-out data-[state=open]:animate-zoom-in touch:gap-4.5"
				data-slot="color-picker-content"
			>
				<ColorPicker.Context>
					{#snippet render(api)}
						{@const area = toAreaColor(api().value, api().format)}
						{@const [, xChannel, yChannel] = area.getChannels()}
						<!-- A key bubbles to the area once its thumb's own handler, which changes the colour,
						     has run. Clipped, not hidden: `revealThumb` would scroll it too, to a thumb at its edge. -->
						<ColorPicker.Area
							class="h-36 w-full overflow-clip rounded-lg"
							onpointerdowncapture={() => startDrag(api)}
							onkeydowncapture={() => startChoice(api())}
							onkeydown={(event: KeyboardEvent) => {
								endInstantChoice(api());
								void revealThumb(event);
							}}
						>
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

						<ColorPicker.ChannelSlider
							channel="hue"
							class="hit-area h-3 w-full rounded-full"
							onpointerdowncapture={() => startDrag(api)}
						>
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

						{#if opacity}
							<ColorPicker.ChannelSlider
								channel="alpha"
								class="hit-area h-3 w-full rounded-full touch:mt-4.5"
								onpointerdowncapture={() => startDrag(api)}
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
						{/if}
					{/snippet}
				</ColorPicker.Context>

				<div class="flex gap-2">
					{@render hexField('sm', popoverHexId)}
					{#if opacity}
						<ColorPicker.Context>
							{#snippet render(api)}
								<!-- The machine's own handlers run after these. -->
								<ColorPicker.ChannelInput
									channel="alpha"
									aria-label={labels.alpha}
									class={fieldVariants({ size: 'sm', className: 'w-16 shrink-0 font-mono' })}
									onkeydown={(event: KeyboardEvent) => {
										if (event.key === 'Enter') takeOpacity(event, api());
									}}
									onfocusout={(event: FocusEvent) => takeOpacity(event, api())}
								/>
							{/snippet}
						</ColorPicker.Context>
					{/if}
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
									{@const text = formatColor(api().value, format, opacity)}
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
								onclickcapture={() => startChoice(api())}
								onclick={() => endInstantChoice(api())}
							>
								{#each swatches as color (color)}
									{@const name = labels.swatch(color)}
									{@const swatch = held(parseColor(color))}
									<Tooltip content={name}>
										{#snippet trigger(props)}
											<ColorPicker.SwatchTrigger
												{...props}
												value={swatch}
												aria-label={name}
												aria-pressed={api().getSwatchTriggerState({ value: swatch }).checked}
												class={cn(
													'hit-area size-6 shrink-0 rounded-md border border-border shadow-sm ring-offset-2 ring-offset-raised transition-transform hover:scale-110 data-[state=checked]:ring-2 data-[state=checked]:ring-fg',
													focusRing.control,
													'data-[state=checked]:focus-visible:ring-primary-strong'
												)}
												data-slot="color-picker-swatch"
											>
												<ColorPicker.Swatch value={swatch} class="size-full rounded-md" />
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
	</OverlayPortal>
	<!-- It carries the value in a form; the hex field and the trigger are what is read and focused. -->
	<ColorPicker.HiddenInput aria-hidden="true" />
</ColorPicker.Root>
