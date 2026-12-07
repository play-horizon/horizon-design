/**
 * The property grid's entry point: `PropertyGrid`, the schema metadata it renders
 * (`FieldMetadata`, `TypeMetadata`, `NamedTypeMetadata` and the rest), its texts
 * (`PropertyGridLabels`) and what the app's editor of its own kinds receives (`CustomEditor`).
 * @module
 */
export { default as PropertyGrid } from './PropertyGrid.svelte';
export type {
	FieldMetadata,
	NamedTypeMetadata,
	NamedTypes,
	PropertyPath,
	TypeMetadata,
	VariantMetadata
} from './metadata';
export type { CustomEditor, PropertyGridLabels } from './context';
