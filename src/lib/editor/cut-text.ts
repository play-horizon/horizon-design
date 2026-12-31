/**
 * Whether a one-line text is cut with an ellipsis: what the editor kit's components ask
 * to show the whole text under the pointer only then.
 * @module
 */

/** Whether `element`, whose text is on one line (`truncate`), is too narrow to show all of it. */
export function isTextCut(element: Element): boolean {
	return element.scrollWidth > element.clientWidth;
}
