/**
 * `horizon-design/editor`: the editor kit, the components of a game editor's window, apart from
 * the general kit. The hierarchy view, the inspector, the file tree, the docking layout wrapper
 * (horizon-layout), and Monaco's theme.
 * @module
 */
export * from './hierarchy-view';
export * from './inspector-panel';
export * from './file-tree';
export * from './horizon-layout';
export { createMonacoTheme, type MonacoThemeData } from './monaco-theme';
