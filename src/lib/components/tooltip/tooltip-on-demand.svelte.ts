/**
 * Loading a tooltip's code on demand. A tooltip's trigger renders without Ark's tooltip machine
 * or the positioning code: `TooltipOnDemand` gives each trigger its id and a few listeners, and
 * the first time the pointer rests on a trigger or the keyboard focuses one, it asks for
 * `TooltipMachine` (`tooltipMachine`, one shared import for every tooltip of the page). Once the
 * machine has started, the triggers take its props instead, and it is told what happened while it
 * loaded: the pointer still on the trigger opens the tooltip once the open delay, counted from the
 * pointer's entry, has passed (at once when another tooltip shows), and the keyboard's focus still
 * on it opens it at once. `Tooltip` and `Sidebar` both build on it; `loadTooltipMachine` loads the
 * machine ahead, for a test on a fake clock.
 * @module
 */
import type { Component } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import type { UseTooltipReturn } from '@ark-ui/svelte/tooltip';
import type { TooltipMachineProps } from './TooltipMachine.svelte';

/** A started tooltip machine: what Ark's `useTooltip` returns. */
export type TooltipMachineApi = UseTooltipReturn;

let machineComponent: Promise<Component<TooltipMachineProps>> | undefined;

/**
 * `TooltipMachine`, imported the first time any tooltip of the page asks for it, then from the
 * same promise. A failed import (the network dropped) rejects; the tooltips that asked for it stay
 * closed.
 */
export function tooltipMachine(): Promise<Component<TooltipMachineProps>> {
	machineComponent ??= import('./TooltipMachine.svelte').then((module) => module.default);
	return machineComponent;
}

/**
 * Loads the code every tooltip of the kit loads on demand, and resolves once it has; rejects if
 * the import fails. An app calls it only in a test that runs on a fake clock, once before
 * rendering: the first load takes real time, which the fake clock doesn't wait for, while a later
 * one is a promise already resolved.
 *
 * @example
 * ```ts
 * // A test setup file of the app's.
 * import { loadTooltipMachine } from 'horizon-design';
 * await loadTooltipMachine();
 * ```
 */
export async function loadTooltipMachine(): Promise<void> {
	await tooltipMachine();
}

/** What a `TooltipOnDemand` reads from its tooltip, as it changes. */
export interface TooltipOnDemandOptions {
	/** The id of the trigger whose value is `value` (`undefined` for a tooltip's only trigger). */
	triggerId: (value: string | undefined) => string;
	/** The tooltip machine's id, which its triggers carry as `data-ownedby`. */
	id: string;
	/** How long the pointer rests on a trigger before the tooltip shows, in milliseconds. */
	openDelay: number;
	/** Whether the tooltip never shows: its triggers then never ask for its code. */
	disabled: boolean;
	/** Whether a press or a right click on a trigger closes the tooltip, and so cancels its opening. */
	closeOnPointerDown: boolean;
	/** Whether a click on a trigger (Enter or Space too) closes the tooltip. */
	closeOnClick: boolean;
	/** Whether Escape closes the tooltip. */
	closeOnEscape: boolean;
	/** Whether a scroll closes the tooltip, and so cancels its opening under the pointer. */
	closeOnScroll: boolean;
}

/** Where the pointer entered a trigger before the machine was there to see it. */
interface PendingPointer {
	/** The trigger's value. */
	value: string | undefined;
	/** The `pointerenter` event, replayed to the machine as the pointer's move. */
	event: PointerEvent;
	/** When it happened, on `performance.now()`'s clock. */
	at: number;
	/** Where each ancestor of the trigger was scrolled then: one scrolled since closes the tooltip. */
	scrolls: ScrollOffset[];
}

/** An element and where it was scrolled. */
interface ScrollOffset {
	element: Element;
	left: number;
	top: number;
}

/**
 * A tooltip whose machine loads on demand: the props of its triggers, whether the component
 * mounts `TooltipMachine` yet (`needed`), and the open delay the machine runs with (`openDelay`).
 */
export class TooltipOnDemand {
	// Whether a trigger has asked for the machine: the pointer (not a touch) entered one, or the
	// keyboard focused one.
	#requested = $state(false);
	#needed = false;
	#machine = $state<TooltipMachineApi | null>(null);
	// The open delay of the one opening replayed when the machine starts: the time left of the
	// delay that began as the pointer entered.
	#replayedDelay = $state<number | null>(null);
	#pointer: PendingPointer | null = null;
	#focus: { value: string | undefined } | null = null;
	// Whether a context menu opened since the pointer entered: its moves over the trigger, on their way
	// to the menu, no longer open the tooltip.
	#menuHasOpened = false;
	readonly #options: () => TooltipOnDemandOptions;

	/** `options` is read as the triggers need it, so it may change. */
	constructor(options: () => TooltipOnDemandOptions) {
		this.#options = options;
	}

	/** The started machine's API, or `null` until it has loaded and started. */
	get machine(): ReturnType<TooltipMachineApi> | null {
		return this.#machine?.() ?? null;
	}

	/**
	 * Whether the component mounts the machine: once a trigger has asked for it, or the tooltip is
	 * shown by its props (`open` or `defaultOpen`, `shownByProps`). It stays needed once it was, so
	 * the machine stays mounted when those props change; once needed, it reads nothing reactive.
	 */
	needed(shownByProps: boolean): boolean {
		this.#needed ||= this.#requested || shownByProps;
		return this.#needed;
	}

	/** The open delay the machine runs with: `openDelay`, but for the replayed opening. */
	openDelay(openDelay: number): number {
		return this.#replayedDelay ?? openDelay;
	}

	/**
	 * The props of the trigger whose value is `value` (`undefined` for a tooltip's only trigger):
	 * the machine's once it has started; before, the attributes it gives a closed tooltip's
	 * trigger (its id among them) and the listeners that ask for the machine.
	 */
	triggerProps(value?: string): HTMLAttributes<HTMLElement> {
		// Typed for a button, they are spread on any element.
		if (this.#machine) {
			const props = this.#machine().getTriggerProps({ value }) as HTMLAttributes<HTMLElement>;
			return {
				...props,
				onpointerenter: () => (this.#menuHasOpened = false),
				onpointerover: (event) => {
					if (!this.#menuHasOpened) props.onpointerover?.(event);
				},
				onpointermove: (event) => {
					if (!this.#menuHasOpened) props.onpointermove?.(event);
				},
				oncontextmenu: () => this.#menuOpened()
			};
		}
		const { id, triggerId } = this.#options();
		return {
			id: triggerId(value),
			'data-scope': 'tooltip',
			'data-part': 'trigger',
			'data-ownedby': id,
			'data-value': value,
			'data-state': 'closed',
			// Its first move too, as the machine's own: a pointer already resting where the trigger
			// renders enters it without a `pointerenter`.
			onpointerenter: (event) => {
				this.#menuHasOpened = false;
				this.#pointerArrived(value, event);
			},
			onpointermove: (event) => this.#pointerArrived(value, event),
			onpointerleave: () => this.#forgetPointer(value),
			onpointercancel: () => this.#forgetPointer(value),
			onpointerdown: (event) => {
				if (event.button === 0 && this.#options().closeOnPointerDown) this.#forgetPointer(value);
			},
			oncontextmenu: () => this.#menuOpened(),
			// What would close the tooltip, had it opened, cancels its opening.
			onclick: () => {
				if (!this.#options().closeOnClick) return;
				this.#pointer = null;
				this.#focus = null;
			},
			onkeydown: (event) => {
				// Safari reports the key that ends a composition as 229, after `compositionend`.
				if (event.isComposing || event.keyCode === 229 || event.key !== 'Escape') return;
				if (this.#options().closeOnEscape) this.#focus = null;
			},
			// `focusin`, as Ark's own, so a trigger holding the focused control (a segment's radio)
			// counts too.
			onfocusin: (event) => {
				if (this.#options().disabled) return;
				if (!(event.target instanceof Element) || !event.target.matches(':focus-visible')) return;
				this.#focus = { value };
				this.#requested = true;
			},
			onfocusout: () => {
				if (this.#focus?.value === value) this.#focus = null;
			}
		};
	}

	/**
	 * Hands over to the machine `machine`, once it has started: the triggers take its props, and it
	 * is told what happened while it loaded. The keyboard's focus still on a trigger opens the
	 * tooltip at once, as a focus does; the pointer still on one opens it as a pointer's move
	 * does, after what is left of the open delay. What would have closed the tooltip meanwhile
	 * (the pointer or the focus leaving, a press, a click, Escape, a scroll of the trigger's
	 * ancestors under the pointer) cancels that.
	 */
	start(machine: TooltipMachineApi): void {
		this.#machine = machine;
		const focus = this.#focus;
		const pointer = this.#pointer;
		this.#focus = null;
		this.#pointer = null;
		const { disabled, openDelay, closeOnScroll } = this.#options();
		if (disabled) return;
		if (focus) {
			if (focus.value !== undefined) machine().setTriggerValue(focus.value);
			machine().setOpen(true);
		} else if (pointer && !(closeOnScroll && hasScrolled(pointer))) {
			// The machine reads its open delay as the opening starts, within this call.
			this.#replayedDelay = Math.max(0, openDelay - (performance.now() - pointer.at));
			try {
				this.triggerProps(pointer.value).onpointermove?.(
					pointer.event as PointerEvent & { currentTarget: EventTarget & HTMLElement }
				);
			} finally {
				this.#replayedDelay = null;
			}
		}
	}

	#pointerArrived(value: string | undefined, event: PointerEvent): void {
		if (event.pointerType === 'touch' || this.#options().disabled || this.#menuHasOpened) return;
		if (this.#pointer && this.#pointer.value === value) return;
		if (!(event.currentTarget instanceof Element)) return;
		this.#pointer = {
			value,
			event,
			at: performance.now(),
			scrolls: scrollOffsets(event.currentTarget)
		};
		this.#requested = true;
	}

	/** Closes the tooltip, or cancels its opening: it would show over the context menu. */
	#menuOpened(): void {
		if (!this.#options().closeOnPointerDown) return;
		this.#menuHasOpened = true;
		this.#pointer = null;
		this.#focus = null;
		this.#machine?.().setOpen(false);
	}

	#forgetPointer(value: string | undefined): void {
		if (this.#pointer?.value === value) this.#pointer = null;
	}
}

/**
 * Where each ancestor of `trigger` is scrolled, the page's scrolling element among them: the
 * scrolls that move the trigger out from under the pointer. Ark closes an open tooltip on any
 * scroll of the page; while its code loads, these are the ones that matter.
 */
function scrollOffsets(trigger: Element): ScrollOffset[] {
	const offsets: ScrollOffset[] = [];
	for (let element = trigger.parentElement; element; element = element.parentElement) {
		offsets.push({ element, left: element.scrollLeft, top: element.scrollTop });
	}
	return offsets;
}

/** Whether an ancestor of the trigger the pointer entered has scrolled since. */
function hasScrolled(pointer: PendingPointer): boolean {
	return pointer.scrolls.some(
		({ element, left, top }) => element.scrollLeft !== left || element.scrollTop !== top
	);
}
