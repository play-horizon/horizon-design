/**
 * What a `Toolbar` tells the parts inside it: how it lays them out, which `ToolbarSeparator` follows.
 * @module
 */
import { createContext } from 'svelte';
import type { ToolbarOrientation } from './roving-focus';

/** A toolbar's layout, read as it changes. */
export interface ToolbarContext {
	/** A row or a column. */
	readonly orientation: ToolbarOrientation;
}

export const [toolbarContext, setToolbarContext] = createContext<ToolbarContext>();
