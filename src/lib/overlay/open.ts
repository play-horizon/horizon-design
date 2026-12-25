/**
 * How the Ark root of `Dialog`, `AlertDialog`, `Sheet`, `Drawer`, `Popover` and `FloatingPanel`
 * follows the open state the app gives them.
 * @module
 */

/**
 * The setter of an Ark root's `bind:open`, which does nothing: `onOpenChange` already gives the app
 * the state asked for, and the app keeps the one it wants. Ark then shows the app's state, even when
 * the app refuses a change (a dialog that stays open over an unsaved form); given `open` one way, it
 * would keep the refused state as its own.
 */
export function followsApp(): void {
	// The app's state is the only one.
}
