/**
 * The one look of the kit's segmented tracks (`SegmentGroup`'s `default` variant, `ToggleGroup`,
 * `VoteButtons` and `ThemeSwitch`): a sunken, bordered track with 2 px between its segments and
 * around them, and the chosen or pressed segment raised on it as a surface, lit along its top edge
 * as every raised control is. Each component adds its height and its radii (the segment's radius
 * is the track's less the track's 3 px of border and padding, so both curves stay concentric).
 * @module
 */

/** The class strings of a segmented track and of its raised segment. */
export const segmentedTrack = {
	/** The track: sunken, with a border and 2 px of padding and gap. */
	track: 'gap-0.5 border border-border bg-sunken p-0.5',
	/** The raised segment: the sliding highlight of a single choice, or each pressed segment. */
	raised: 'bg-surface shadow-sm inset-shadow-highlight',
	/** `raised`, on an Ark segment while it is pressed (`data-state="on"`). */
	raisedWhenOn:
		'data-[state=on]:bg-surface data-[state=on]:shadow-sm data-[state=on]:inset-shadow-highlight'
} as const;
