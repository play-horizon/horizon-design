/**
 * The hierarchy view entry point: `HierarchyView`, its node type, `AnyNode`, and what it says of a move,
 * `HierarchyMove`.
 * @module
 */
export { default as HierarchyView } from './HierarchyView.svelte';

/**
 * A node of `HierarchyView`'s tree: an object of the scene and the objects below it. The view
 * reads its value and name through `nodeToValue` and `nodeToString` (by default `id`, then
 * `name`, and `name`, then `label`), writes a new name through `nodeWithName` (by default into
 * `name`), and keeps every other field as it is.
 */
export type AnyNode = {
	id?: string;
	name?: string;
	label?: string;
	children?: AnyNode[];
	[key: string]: unknown;
};

/** Where objects of `HierarchyView` went, for the text that says so to screen readers (`movedLabel`). */
export type HierarchyMove = {
	/** The objects moved, in the tree's order, without those inside another of them. */
	nodes: AnyNode[];
	/** The object they are in now; null at the root. */
	parent: AnyNode | null;
	/** The place of the first of them among the children of `parent`, from 1. */
	position: number;
	/** How many children `parent` has now, or the root. */
	count: number;
};
