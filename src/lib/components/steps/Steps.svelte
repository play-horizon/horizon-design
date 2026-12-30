<!--
@component
A multi-step flow: the steps, the current step's content, and back and next buttons whose labels the
app passes (Ark Steps). The steps are a tab list: Tab reaches the current step's trigger (the last
one once every step is done), the arrow keys, Home and End move between the triggers, and Enter or
Space goes to the focused step. In a `linear` flow the triggers don't navigate (Ark moves only
through back and next), so every trigger but the current one is `aria-disabled`. Below the `sm`
breakpoint only the current step shows its title next to its number; the others, showing only their
numbers, show their titles as tooltips. Back on the first step, and next once every step is done,
are off (`aria-disabled`, dimmed) but stay focusable: the focus stays on next as it finishes the
flow.
-->
<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import type { HTMLAttributes, HTMLButtonAttributes } from 'svelte/elements';
	import { MediaQuery } from 'svelte/reactivity';
	import { Steps } from '@ark-ui/svelte';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { focusableDisabled } from '#lib/focus/focusable-disabled.js';
	import { cn } from '#lib/utils.js';
	import { buttonVariants } from '../button/button-variants';
	import Tooltip from '../tooltip/Tooltip.svelte';

	/** One step of the flow. */
	interface StepConfig {
		/** The step's stable, unique id. */
		id: string;
		/**
		 * Its title, translated, shown next to its number; below the `sm` breakpoint, the
		 * number's tooltip, unless the step is the current one.
		 */
		title: string;
		/** What the step shows while it is the current one. */
		content: Snippet;
	}

	let {
		steps = [],
		step = $bindable(),
		completedContent,
		linear = false,
		previousLabel,
		nextLabel,
		class: className = '',
		ids: appIds,
		...rest
	}: {
		/** The steps, in order. */
		steps?: StepConfig[];
		/** The current step's index (bindable); `steps.length` once every step is done. */
		step?: number;
		/** What shows once every step is done. */
		completedContent?: Snippet;
		/** Moves only through back and next, each step after the one before it. */
		linear?: boolean;
		/** The back button's text, such as "Back". */
		previousLabel: string;
		/** The next button's text, such as "Next". */
		nextLabel: string;
		/** Classes merged onto Ark's `Steps.Root`. */
		class?: string;
		/** Ark's `ids`, merged with the triggers' ids the kit gives, which win. */
		ids?: ComponentProps<typeof Steps.Root>['ids'];
		/**
		 * Not taken: the steps are always a row, which Left and Right move along (Ark's vertical
		 * steps would say they are a column the kit doesn't draw).
		 */
		orientation?: never;
		/** Other props of Ark's `Steps.Root`. */
		[key: string]: unknown;
	} = $props();

	const count = $derived(steps.length);

	const componentId = $props.id();
	// The triggers' ids, shared by Ark's steps and the triggers' tooltips.
	const triggerId = (index: number) => `${componentId}-trigger-${index}`;
	// Tailwind's `sm` breakpoint, from which every title shows (`max-sm:sr-only` below it).
	const wide = new MediaQuery('(min-width: 40rem)');

	/**
	 * The index of the trigger a key moves the focus to from `index`, among `total` triggers, or
	 * `undefined` for a key that doesn't move it. The focus wraps around at both ends.
	 */
	function targetIndex(key: string, index: number, total: number, rtl: boolean) {
		const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
		const backward = rtl ? 'ArrowRight' : 'ArrowLeft';
		if (key === forward) return (index + 1) % total;
		if (key === backward) return (index - 1 + total) % total;
		if (key === 'Home') return 0;
		if (key === 'End') return total - 1;
		return undefined;
	}

	/** Moves the focus between the step triggers, as the tabs pattern Ark's roles announce asks. */
	function moveFocus(event: KeyboardEvent & { currentTarget: HTMLElement }) {
		const triggers = Array.from(
			event.currentTarget.querySelectorAll<HTMLElement>('[data-slot=steps-trigger]')
		);
		const focused =
			event.target instanceof Element ? event.target.closest('[data-slot=steps-trigger]') : null;
		const index = triggers.findIndex((trigger) => trigger === focused);
		if (index === -1) return;
		const target = targetIndex(
			event.key,
			index,
			triggers.length,
			event.currentTarget.dir === 'rtl'
		);
		if (target === undefined) return;
		event.preventDefault();
		triggers[target]?.focus();
	}
</script>

{#snippet navigationButton(arkProps: HTMLButtonAttributes, slot: string, label: string)}
	{@const { disabled, ...attributes } = arkProps}
	<button
		{...attributes}
		{...focusableDisabled(Boolean(disabled))}
		class={buttonVariants({
			variant: slot === 'steps-next-trigger' ? 'primary' : 'default',
			disabled: Boolean(disabled)
		})}
		data-slot={slot}
	>
		{label}
	</button>
{/snippet}

<Steps.Root
	ids={{ ...appIds, triggerId }}
	bind:step
	{count}
	{linear}
	class={cn('flex flex-col gap-4', className)}
	data-slot="steps"
	{...rest}
	orientation="horizontal"
>
	<Steps.List class="flex w-full items-center gap-2" data-slot="steps-list" onkeydown={moveFocus}>
		{#each steps as s, i (s.id)}
			<Steps.Item index={i} class="flex items-center gap-2 not-last:flex-1" data-slot="steps-item">
				<Steps.ItemContext>
					{#snippet render(item)}
						<!-- The tooltip stays mounted and is only disabled while the title shows, so a
						     resize or a change of step never remounts the trigger (and its focus). -->
						<Tooltip
							content={s.title}
							triggerId={triggerId(i)}
							disabled={wide.current || item().current}
							lazyMount
							unmountOnExit
						>
							{#snippet trigger(tooltipProps: HTMLAttributes<HTMLElement>)}
								<!-- Only the current trigger is a Tab stop (Ark makes every one a stop in a free
								     flow), or the last once every step is done; the arrow keys reach the
								     others. -->
								<Steps.Trigger
									{...tooltipProps}
									tabindex={item().current || (item().last && item().completed) ? 0 : -1}
									aria-disabled={(linear && !item().current) || undefined}
									class={cn(
										'group hit-area flex items-center gap-2 rounded-full text-sm font-medium text-muted transition-colors not-aria-disabled:hover:text-fg aria-disabled:cursor-not-allowed data-complete:text-fg data-current:text-fg',
										focusRing.control
									)}
									data-slot="steps-trigger"
								>
									<Steps.Indicator
										class="flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-border-strong text-xs font-bold text-muted transition-colors data-complete:border-primary data-complete:bg-primary data-complete:text-on-primary data-current:border-primary-strong data-current:text-primary-strong"
										data-slot="steps-indicator"
									>
										{i + 1}
									</Steps.Indicator>
									<span class="max-sm:sr-only max-sm:group-data-current:not-sr-only">
										{s.title}
									</span>
								</Steps.Trigger>
							{/snippet}
						</Tooltip>
					{/snippet}
				</Steps.ItemContext>
				{#if i < steps.length - 1}
					<Steps.Separator
						class="h-0.5 flex-1 rounded-full bg-border transition-colors data-complete:bg-primary"
						data-slot="steps-separator"
					/>
				{/if}
			</Steps.Item>
		{/each}
	</Steps.List>

	{#each steps as s, i (s.id)}
		<Steps.Content index={i} data-slot="steps-content">
			{@render s.content()}
		</Steps.Content>
	{/each}

	{#if completedContent}
		<Steps.CompletedContent data-slot="steps-completed-content">
			{@render completedContent()}
		</Steps.CompletedContent>
	{/if}

	<!-- Ark disables back on the first step and next once every step is done, natively: the focus
	     would fall to the page. They stay focusable instead, off (`aria-disabled`). -->
	<div class="mt-4 flex gap-2">
		<Steps.PrevTrigger>
			{#snippet asChild(arkProps)}
				{@render navigationButton(arkProps(), 'steps-previous-trigger', previousLabel)}
			{/snippet}
		</Steps.PrevTrigger>
		<Steps.NextTrigger>
			{#snippet asChild(arkProps)}
				{@render navigationButton(arkProps(), 'steps-next-trigger', nextLabel)}
			{/snippet}
		</Steps.NextTrigger>
	</div>
</Steps.Root>
