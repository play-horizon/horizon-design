/**
 * The one look of the kit's segmented tracks (`SegmentGroup`'s `default` variant, `ToggleGroup`,
 * `VoteButtons` and `ThemeSwitch`): a sunken, bordered track whose segments sit inside it, apart
 * from its edges and from each other, and the chosen or pressed segment raised on it as a surface,
 * lit along its top edge as every raised control is. The inset (the track's 1 px border and its
 * padding) grows with the size, and the segment's radius is the track's less that inset, so both
 * curves stay concentric. Each component adds its height.
 * @module
 */

/** The size of a segmented track: a control's height, 26, 30 or 40 px. */
export type SegmentedTrackSize = 'sm' | 'md' | 'lg';

/** The class strings of a segmented track and of its raised segment. */
export const segmentedTrack = {
	/** The track: sunken, with a border. */
	track: 'border border-border bg-sunken',
	/**
	 * Per size: the track's padding (3 px at `sm` and `md`, 4 px at `lg`), as wide as the gap
	 * between its segments, and its radius (`Button`'s at that size); the segment's radius, the
	 * track's less the padding and the border; and the height of a segment in a track laid out as
	 * a column, the height of a row track of that size (a control's) less the same inset at both
	 * ends, as its segments are.
	 */
	sizes: {
		sm: {
			track: 'gap-0.75 rounded-md p-0.75',
			segment: 'rounded-[calc(var(--radius-md)-0.1875rem-1px)]',
			segmentHeight: 'h-[calc(var(--spacing-control-sm)-0.375rem-2px)]'
		},
		md: {
			track: 'gap-0.75 rounded-lg p-0.75',
			segment: 'rounded-[calc(var(--radius-lg)-0.1875rem-1px)]',
			segmentHeight: 'h-[calc(var(--spacing-control-md)-0.375rem-2px)]'
		},
		lg: {
			track: 'gap-1 rounded-lg p-1',
			segment: 'rounded-[calc(var(--radius-lg)-0.25rem-1px)]',
			segmentHeight: 'h-[calc(var(--spacing-control-lg)-0.5rem-2px)]'
		}
	} satisfies Record<SegmentedTrackSize, { track: string; segment: string; segmentHeight: string }>,
	/** The raised segment: the sliding highlight of a single choice, or each pressed segment. */
	raised: 'bg-surface shadow-sm inset-shadow-highlight',
	/** `raised`, on an Ark segment while it is pressed (`data-state="on"`). */
	raisedWhenOn:
		'data-[state=on]:bg-surface data-[state=on]:shadow-sm data-[state=on]:inset-shadow-highlight'
} as const;
