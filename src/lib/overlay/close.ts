/**
 * The close button of `Dialog`, `Sheet`, `Drawer` and `Tour`: shown by default, it requires
 * `closeLabel`, its accessible name and its tooltip, unless `showClose={false}` hides it for good.
 * The union makes a close button that may show without its label a type error.
 * @module
 */

/** Whether an overlay shows its close button, and the label it then requires. */
export type OverlayClose =
	| {
			/** Whether to show the close button at the top right; shown by default. */
			showClose?: boolean;
			/** The close button's accessible name and tooltip, translated, such as "Close". */
			closeLabel: string;
	  }
	| {
			/** Hides the close button. */
			showClose: false;
			/** The close button's label, unused while it is hidden. */
			closeLabel?: string;
	  };
