/**
 * Whether a one-line text is cut with an ellipsis: what `PropertyGrid` and `InspectorPanel` ask to
 * show the whole text in a tooltip only then.
 * @module
 */

/** Whether `element`, whose text is on one line (`truncate`), is too narrow to show all of it. */
export function isTextCut(element: Element): boolean {
	return element.scrollWidth > element.clientWidth;
}
