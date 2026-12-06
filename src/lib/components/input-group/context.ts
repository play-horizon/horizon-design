/**
 * The context an `InputGroup` gives the `Input` and the `InputAddon`s inside it: its size, which
 * they take so the group's parts match.
 * @module
 */
import { createContext } from 'svelte';
import type { FieldSize } from '../input/sizes.js';

/** What a group tells its parts. */
export interface InputGroupContext {
	/** The group's size (a getter, so the parts follow its changes). */
	readonly size: FieldSize;
}

const [getContext, setContext, hasContext] = createContext<InputGroupContext>();

/** Gives the parts inside the calling group its size. */
export function setInputGroupContext(context: InputGroupContext): void {
	setContext(context);
}

/** The context of the group around the calling part, or `undefined` outside one. */
export function inputGroupContext(): InputGroupContext | undefined {
	return hasContext() ? getContext() : undefined;
}
