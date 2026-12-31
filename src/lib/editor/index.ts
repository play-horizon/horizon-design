/**
 * `horizon-design/editor`: the editor kit, the components of a game editor's window, apart from
 * the general kit. The hierarchy view, the inspector and its property grid, the file tree, the
 * docking layout wrapper (horizon-layout), the vector field, the gradient and curve editors, the
 * console, the grid of thumbnails, the history timeline, the asset preview, the label drawn beside
 * the pointer in a drag, and the themes of Monaco and Blockly (xyflow's is a stylesheet,
 * `horizon-design/xyflow.css`).
 * @module
 */
export * from './hierarchy-view';
export * from './inspector-panel';
export * from './file-tree';
export * from './horizon-layout';
export * from './vector3-input';
export * from './property-grid';
export * from './gradient-editor';
export * from './curve-editor';
export * from './console-panel';
export * from './thumbnail-grid';
export * from './timeline';
export * from './asset-preview';
export { setTextDragPreview } from './drag-preview';
export { createMonacoTheme, type MonacoThemeData } from './monaco-theme';
export {
	createBlocklyTheme,
	blockHues,
	type BlockHue,
	type BlockStyleOptions,
	type BlocklyThemeData
} from './blockly-theme';
