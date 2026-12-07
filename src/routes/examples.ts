/**
 * Sample data the docs site's live examples share: game art (SVG files in `static/examples`), a
 * sound (a 3-second 440 Hz tone, Ogg Opus, generated with ffmpeg's `sine` source), people and the
 * game tag list.
 * @module
 */
import { asset } from '$app/paths';
import type { StackPerson } from '#lib/components/avatar-stack/index.js';

/** Example game art, each a 16:9 SVG. */
export const art = {
	skyline: asset('examples/skyline.svg'),
	frost: asset('examples/frost.svg'),
	neon: asset('examples/neon.svg'),
	woods: asset('examples/woods.svg'),
	icon: asset('examples/icon.svg')
};

/** An example sound: a 3-second tone, Ogg Opus. */
export const tone = asset('examples/tone.ogg');

/** Example people, each with a stable id that picks their avatar's colour. */
export const people: StackPerson[] = [
	{ id: 'sam-ito', name: 'Sam Ito', initials: 'SI' },
	{ id: 'kofi-owusu', name: 'Kofi Owusu', initials: 'KO' },
	{ id: 'rayan-m', name: 'Rayan M.', initials: 'RM' },
	{ id: 'lena-novak', name: 'Lena Novak', initials: 'LN' },
	{ id: 'ada-brun', name: 'Ada Brun', initials: 'AB' }
];

/** The game tag list the platform seeds (games.md), each labelled in sentence case. */
export const gameTags: { id: string; label: string }[] = [
	'adventure',
	'action',
	'shooter',
	'fighting',
	'platformer',
	'obby',
	'racing',
	'sports',
	'simulation',
	'tycoon',
	'roleplay',
	'survival',
	'horror',
	'puzzle',
	'strategy',
	'social',
	'sandbox',
	'educational'
].map((id) => ({ id, label: id.charAt(0).toUpperCase() + id.slice(1) }));
