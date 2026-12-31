/**
 * The drag preview of the editor kit's drag and drop (`HierarchyView`'s objects, `InspectorPanel`'s
 * cards), and of an app's own draggables beside it: a label, such as the dragged object's name, drawn beside the pointer as the browser's
 * native drag image, through horizon-drag-and-drop.
 * @module
 */
import { pointerOutsideOfPreview, setCustomNativeDragPreview } from 'horizon-drag-and-drop/element';

/**
 * Makes `text` the drag image of the drag starting: call it from a draggable's
 * `onGenerateDragPreview`, with the `nativeSetDragImage` it receives.
 *
 * @example
 * draggable({ element, onGenerateDragPreview: ({ nativeSetDragImage }) => setTextDragPreview(nativeSetDragImage, 'Player') });
 */
export function setTextDragPreview(
	nativeSetDragImage: DataTransfer['setDragImage'] | null,
	text: string
): void {
	setCustomNativeDragPreview({
		nativeSetDragImage,
		getOffset: pointerOutsideOfPreview({ x: '12px', y: '8px' }),
		render: ({ container }) => {
			const label = document.createElement('div');
			label.className =
				'max-w-48 truncate rounded-md border border-border bg-raised px-2 py-1 text-sm text-fg shadow-md';
			label.textContent = text;
			container.append(label);
		}
	});
}
