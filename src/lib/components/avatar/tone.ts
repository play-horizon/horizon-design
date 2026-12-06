/**
 * The avatar tones: five fallback colours (the `avatar-1`…`avatar-5` tokens), and the stable
 * choice of one from a person's id.
 * @module
 */

/** One of the five avatar tones. */
export type AvatarTone = 1 | 2 | 3 | 4 | 5;

/**
 * Picks a tone from a stable id (a person's, a studio's), always the same for the same id: the
 * 32-bit FNV-1a hash of its UTF-16 code units, modulo 5, plus 1. Two people with the same
 * initials get their own tones, and the hash spreads ids that differ by a character apart.
 *
 * @example
 * toneOf('a'); // 1: FNV-1a('a') is 0xe40c292c, 3826002220 % 5 = 0
 */
export function toneOf(id: string): AvatarTone {
	let hash = 0x811c9dc5;
	for (let index = 0; index < id.length; index++) {
		hash ^= id.charCodeAt(index);
		hash = Math.imul(hash, 0x01000193);
	}
	return (((hash >>> 0) % 5) + 1) as AvatarTone;
}
