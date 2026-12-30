/**
 * The texts of a `PropertyGrid` in the unit tests.
 * @module
 */
import type { PropertyGridLabels } from '#lib/editor/property-grid/context.js';

/** The names of the grid's controls and marks, in English. */
export const propertyGridLabels: PropertyGridLabels = {
	mixed: 'Mixed',
	scriptWritable: 'Scripts can change it.',
	scriptReadOnly: 'Scripts can only read it.',
	editorOnly: 'Editor only.',
	unit: (unit) => ({ metres: 'm', lumens: 'lm' })[unit] ?? unit,
	axes: { x: 'X', y: 'Y', z: 'Z' },
	layer: (layer) => `Layer ${layer}`,
	set: (label) => `Use ${label}`,
	add: (label) => `Add to ${label}`,
	element: (index) => `${index + 1}`,
	remove: (list, element) => `Remove ${element} from ${list}`,
	color: {
		trigger: 'Choose a colour',
		area: 'Saturation and brightness',
		areaRoleDescription: '2D slider',
		areaValue: (saturation, brightness) => `${saturation}, ${brightness}`,
		hue: 'Hue',
		hueValue: (hue) => `${hue}`,
		alpha: 'Opacity',
		alphaValue: (alpha) => `${alpha}`,
		hex: 'Hex',
		swatch: (color) => color,
		formats: 'Values',
		format: (format) => format,
		copy: (value) => value
	}
};
