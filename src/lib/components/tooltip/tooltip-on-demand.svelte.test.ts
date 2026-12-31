/**
 * Tests of `TooltipOnDemand`, against a stand-in for the started machine: before the machine, a
 * trigger carries its id and a closed tooltip's attributes; the pointer (not a touch) or the
 * keyboard's focus asks for the machine, a disabled tooltip never does, and props that show the
 * tooltip need it, the machine staying mounted once needed. Once started, the machine is told what
 * happened while it loaded: the pointer still there replays its move with what is left of the open
 * delay, and the keyboard's focus still there opens the tooltip at once, unless what would have
 * closed the tooltip happened (the pointer leaving or pressing, a context menu, a scroll of its
 * trigger's ancestors, the focus leaving, Escape, a click); the triggers then take its props.
 * `tooltipMachine` imports the machine once for every tooltip, and `loadTooltipMachine` resolves
 * once it has.
 * @module
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { HTMLAttributes } from 'svelte/elements';
import {
	TooltipOnDemand,
	loadTooltipMachine,
	tooltipMachine,
	type TooltipMachineApi,
	type TooltipOnDemandOptions
} from './tooltip-on-demand.svelte.js';

afterEach(() => {
	vi.useRealTimers();
});

/** A tooltip on demand with `options` over a single enabled trigger's. */
function onDemand(options: Partial<TooltipOnDemandOptions> = {}): TooltipOnDemand {
	return new TooltipOnDemand(() => ({
		id: 'tip',
		triggerId: (value) => (value === undefined ? 'tip-trigger' : `tip-trigger-${value}`),
		openDelay: 200,
		disabled: false,
		closeOnPointerDown: true,
		closeOnClick: true,
		closeOnEscape: true,
		closeOnScroll: true,
		...options
	}));
}

type Handler = (event: Event) => void;

/** Calls the listener `name` of `props` with `event`. */
function fire(props: HTMLAttributes<HTMLElement>, name: string, event: object): void {
	const listener = (props as Record<string, unknown>)[name] as Handler | undefined;
	if (!listener) throw new Error(`No ${name} listener`);
	listener(event as Event);
}

/** A pointer event of `pointerType` on `trigger` (one that never moves, by default). */
function pointer(pointerType: string, trigger: Element = document.createElement('button')): object {
	return { pointerType, currentTarget: trigger };
}

/** A focus event on an element that matches `:focus-visible` or not. */
function focusOn(visible: boolean): object {
	const target = document.createElement('button');
	vi.spyOn(target, 'matches').mockImplementation(
		(selector: string) => selector === ':focus-visible' && visible
	);
	return { target };
}

/** A stand-in for a started machine, recording what it is told. */
function machine(tooltip: TooltipOnDemand) {
	const calls: string[] = [];
	const api = {
		getTriggerProps: ({ value }: { value?: string }) => ({
			id: `machine-${value ?? 'trigger'}`,
			onpointermove: () => calls.push(`move ${value} after ${tooltip.openDelay(200)}`)
		}),
		setOpen: (open: boolean) => calls.push(`open ${open}`),
		setTriggerValue: (value: string) => calls.push(`value ${value}`)
	};
	return { calls, api: (() => api) as unknown as TooltipMachineApi };
}

describe('TooltipOnDemand', () => {
	it("gives a trigger its id and a closed tooltip's attributes before the machine", () => {
		const tooltip = onDemand();
		expect(tooltip.triggerProps()).toMatchObject({
			id: 'tip-trigger',
			'data-scope': 'tooltip',
			'data-part': 'trigger',
			'data-ownedby': 'tip',
			'data-state': 'closed'
		});
		expect(tooltip.triggerProps('home')).toMatchObject({
			id: 'tip-trigger-home',
			'data-value': 'home'
		});
		expect(tooltip.triggerProps()['aria-describedby']).toBeUndefined();
		expect(tooltip.machine).toBeNull();
	});

	it('asks for the machine when the pointer enters or moves over a trigger, not on a touch', () => {
		const touched = onDemand();
		fire(touched.triggerProps(), 'onpointerenter', pointer('touch'));
		fire(touched.triggerProps(), 'onpointermove', pointer('touch'));
		expect(touched.needed(false)).toBe(false);

		const entered = onDemand();
		fire(entered.triggerProps(), 'onpointerenter', pointer('mouse'));
		expect(entered.needed(false)).toBe(true);

		const moved = onDemand();
		fire(moved.triggerProps(), 'onpointermove', pointer('pen'));
		expect(moved.needed(false)).toBe(true);
	});

	it("asks for the machine on the keyboard's focus only", () => {
		const tooltip = onDemand();
		fire(tooltip.triggerProps(), 'onfocusin', focusOn(false));
		expect(tooltip.needed(false)).toBe(false);
		fire(tooltip.triggerProps(), 'onfocusin', focusOn(true));
		expect(tooltip.needed(false)).toBe(true);
	});

	it('needs the machine while its props show the tooltip, and from then on', () => {
		const tooltip = onDemand();
		expect(tooltip.needed(false)).toBe(false);
		expect(tooltip.needed(true)).toBe(true);
		// The machine stays mounted once the props no longer show the tooltip.
		expect(tooltip.needed(false)).toBe(true);
	});

	it('never asks for the machine while disabled', () => {
		const tooltip = onDemand({ disabled: true });
		fire(tooltip.triggerProps(), 'onpointerenter', pointer('mouse'));
		fire(tooltip.triggerProps(), 'onfocusin', focusOn(true));
		expect(tooltip.needed(false)).toBe(false);
	});

	it('replays the pointer still on a trigger with what is left of the open delay', () => {
		vi.useFakeTimers();
		const tooltip = onDemand();
		fire(tooltip.triggerProps('home'), 'onpointerenter', pointer('mouse'));
		vi.advanceTimersByTime(150);
		// A later move keeps the time of the entry.
		fire(tooltip.triggerProps('home'), 'onpointermove', pointer('mouse'));
		const { calls, api } = machine(tooltip);
		tooltip.start(api);
		expect(calls).toEqual(['move home after 50']);
		// The delay is the tooltip's own again for every later opening.
		expect(tooltip.openDelay(200)).toBe(200);
	});

	it('replays the pointer at once when the open delay has passed as the machine loaded', () => {
		vi.useFakeTimers();
		const tooltip = onDemand();
		fire(tooltip.triggerProps(), 'onpointerenter', pointer('mouse'));
		vi.advanceTimersByTime(500);
		const { calls, api } = machine(tooltip);
		tooltip.start(api);
		expect(calls).toEqual(['move undefined after 0']);
	});

	it('forgets the pointer that left or pressed the trigger before the machine', () => {
		for (const [name, event] of [
			['onpointerleave', {}],
			['onpointercancel', {}],
			['onpointerdown', { button: 0 }],
			['oncontextmenu', {}]
		] as const) {
			const tooltip = onDemand();
			fire(tooltip.triggerProps(), 'onpointerenter', pointer('mouse'));
			fire(tooltip.triggerProps(), name, event);
			const { calls, api } = machine(tooltip);
			tooltip.start(api);
			expect(calls).toEqual([]);
		}
	});

	it('keeps the pointer that pressed a trigger whose press leaves the tooltip open', () => {
		vi.useFakeTimers();
		const tooltip = onDemand({ closeOnPointerDown: false });
		fire(tooltip.triggerProps(), 'onpointerenter', pointer('mouse'));
		fire(tooltip.triggerProps(), 'onpointerdown', { button: 0 });
		fire(tooltip.triggerProps(), 'oncontextmenu', {});
		const { calls, api } = machine(tooltip);
		tooltip.start(api);
		expect(calls).toEqual(['move undefined after 200']);
	});

	it('forgets the pointer and the focus a click cancels, unless a click leaves the tooltip', () => {
		const tooltip = onDemand();
		fire(tooltip.triggerProps(), 'onfocusin', focusOn(true));
		fire(tooltip.triggerProps(), 'onpointerenter', pointer('mouse'));
		fire(tooltip.triggerProps(), 'onclick', {});
		const cancelled = machine(tooltip);
		tooltip.start(cancelled.api);
		expect(cancelled.calls).toEqual([]);

		const kept = onDemand({ closeOnClick: false });
		fire(kept.triggerProps(), 'onfocusin', focusOn(true));
		fire(kept.triggerProps(), 'onclick', {});
		const open = machine(kept);
		kept.start(open.api);
		expect(open.calls).toEqual(['open true']);
	});

	it('forgets the focus Escape cancels, unless Escape leaves the tooltip', () => {
		for (const [closeOnEscape, calls] of [
			[true, []],
			[false, ['open true']]
		] as const) {
			const tooltip = onDemand({ closeOnEscape });
			fire(tooltip.triggerProps(), 'onfocusin', focusOn(true));
			fire(tooltip.triggerProps(), 'onkeydown', { key: 'Enter' });
			fire(tooltip.triggerProps(), 'onkeydown', { key: 'Escape' });
			const started = machine(tooltip);
			tooltip.start(started.api);
			expect(started.calls).toEqual(calls);
		}
	});

	it('forgets the pointer once an ancestor of its trigger scrolled, unless a scroll leaves the tooltip', () => {
		for (const [closeOnScroll, calls] of [
			[true, []],
			[false, ['move undefined after 200']]
		] as const) {
			vi.useFakeTimers();
			const tooltip = onDemand({ closeOnScroll });
			const list = document.createElement('div');
			const trigger = document.createElement('button');
			list.append(trigger);
			let scrollTop = 0;
			vi.spyOn(list, 'scrollTop', 'get').mockImplementation(() => scrollTop);
			fire(tooltip.triggerProps(), 'onpointerenter', pointer('mouse', trigger));
			scrollTop = 40;
			const started = machine(tooltip);
			tooltip.start(started.api);
			expect(started.calls).toEqual(calls);
		}
	});

	it('keeps the pointer on a trigger that moved without a scroll, as a hover transform moves it', () => {
		vi.useFakeTimers();
		const tooltip = onDemand();
		const trigger = document.createElement('button');
		let x = 10;
		vi.spyOn(trigger, 'getBoundingClientRect').mockImplementation(() => new DOMRect(x, 10, 40, 20));
		fire(tooltip.triggerProps(), 'onpointerenter', pointer('mouse', trigger));
		x = 8;
		const started = machine(tooltip);
		tooltip.start(started.api);
		expect(started.calls).toEqual(['move undefined after 200']);
	});

	it('forgets the focus on Escape, not on an Escape that ends a composition', () => {
		const tooltip = onDemand();
		fire(tooltip.triggerProps(), 'onfocusin', focusOn(true));
		fire(tooltip.triggerProps(), 'onkeydown', { key: 'Escape', isComposing: true });
		const started = machine(tooltip);
		tooltip.start(started.api);
		expect(started.calls).toEqual(['open true']);
	});

	it("opens at once on the keyboard's focus still on a trigger, on that trigger", () => {
		const single = onDemand();
		fire(single.triggerProps(), 'onfocusin', focusOn(true));
		fire(single.triggerProps(), 'onpointerenter', pointer('mouse'));
		const first = machine(single);
		single.start(first.api);
		expect(first.calls).toEqual(['open true']);

		const sidebar = onDemand();
		fire(sidebar.triggerProps('home'), 'onfocusin', focusOn(true));
		const second = machine(sidebar);
		sidebar.start(second.api);
		expect(second.calls).toEqual(['value home', 'open true']);
	});

	it('forgets the focus that left the trigger before the machine', () => {
		const tooltip = onDemand();
		fire(tooltip.triggerProps('home'), 'onfocusin', focusOn(true));
		fire(tooltip.triggerProps('home'), 'onfocusout', {});
		const { calls, api } = machine(tooltip);
		tooltip.start(api);
		expect(calls).toEqual([]);
	});

	it('replays nothing once disabled as the machine loaded', () => {
		let disabled = false;
		const tooltip = new TooltipOnDemand(() => ({
			id: 'tip',
			triggerId: () => 'tip-trigger',
			openDelay: 200,
			disabled,
			closeOnPointerDown: true,
			closeOnClick: true,
			closeOnEscape: true,
			closeOnScroll: true
		}));
		fire(tooltip.triggerProps(), 'onfocusin', focusOn(true));
		disabled = true;
		const { calls, api } = machine(tooltip);
		tooltip.start(api);
		expect(calls).toEqual([]);
	});

	it("gives the triggers the machine's props once it has started", () => {
		const tooltip = onDemand();
		const { api } = machine(tooltip);
		tooltip.start(api);
		expect(tooltip.triggerProps('home').id).toBe('machine-home');
		expect(tooltip.machine).not.toBeNull();
	});
});

describe('tooltipMachine', () => {
	it('imports the machine once for every tooltip', async () => {
		expect(tooltipMachine()).toBe(tooltipMachine());
		expect(await tooltipMachine()).toBeTypeOf('function');
		await expect(loadTooltipMachine()).resolves.toBeUndefined();
	});
});
