"""Prints the size-matched fallback faces of Horizon Sans and Lilex.

The output is src/lib/styles/font-fallbacks.css.

Until a font file arrives, text is drawn in the next font of its stack. Each fallback face is a
font installed on the device (`local()`), scaled (`size-adjust`) so that its average character is
as wide as the kit's font's, and given the kit's font's ascent, descent and line gap (the
`*-override` descriptors, which the browser scales by `size-adjust` too, hence the division): text
then takes the same room in either, and nothing moves when the font swaps in. One face per weight
the kit draws text in (400, 500, 600 and 700, the variable fonts instanced there, Horizon Sans at
the width the kit draws it at, `semi-expanded` in base.css): the regular device font up to 549,
the bold one from 550, so bold text isn't drawn in a synthesised bold of the regular face.

A device font is measured in the file of a font with its widths: Liberation Sans has Arial's
widths, which are Helvetica's, Liberation Mono has Courier New's, and DejaVu Sans Mono has Menlo's
(both are Bitstream Vera Sans Mono); `local()` names both, the names a device knows each font by
(its full name and its PostScript name), read from the measured files for the fonts they are.

The average width weighs each lowercase letter by its frequency in English text, and the space by
one in every 5.7 characters (an English word is 4.7 letters on average); a monospaced font's
characters are all as wide, so its weighting changes nothing.

A one-off tool, run with fontTools and the Debian packages of the measured fonts (see the README's
Fonts section), not part of the build.

Usage: python fallback-faces.py <directory of the kit's .woff2 fonts> > font-fallbacks.css
"""

import sys
from dataclasses import dataclass
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

# Lewand's frequencies of the English letters, in per cent.
LETTER_FREQUENCIES = {
    "a": 8.167, "b": 1.492, "c": 2.782, "d": 4.253, "e": 12.702, "f": 2.228, "g": 2.015,
    "h": 6.094, "i": 6.966, "j": 0.153, "k": 0.772, "l": 4.025, "m": 2.406, "n": 6.749,
    "o": 7.507, "p": 1.929, "q": 0.095, "r": 5.987, "s": 6.327, "t": 9.056, "u": 2.758,
    "v": 0.978, "w": 2.360, "x": 0.150, "y": 1.974, "z": 0.074,
}  # fmt: skip
# One space for each 4.7 letters.
CHARACTER_WEIGHTS = {**LETTER_FREQUENCIES, " ": sum(LETTER_FREQUENCIES.values()) / 4.7}

DEBIAN_FONTS = Path("/usr/share/fonts/truetype")

# Each weight a face is matched at: the weights it is drawn for, up to the middle of the next one,
# and the weight of the device font it draws with (regular up to 549, bold from 550).
WEIGHTS = {
    400: ("100 449", 400),
    500: ("450 549", 400),
    600: ("550 649", 700),
    700: ("650 900", 700),
}


@dataclass
class Fallback:
    """A device font a kit's font falls back to, measured in `files` (by weight)."""

    name: str
    files: dict[int, Path]
    # The names of the fonts with the same widths that devices have instead, by weight.
    twins: dict[int, list[str]]


@dataclass
class KitFont:
    """One of the kit's fonts and its fallbacks, in the order of its stack."""

    family: str
    file: str
    # Its `wdth` in the kit's text (base.css), for a font with a width axis.
    width: float | None
    fallbacks: list[Fallback]


FONTS = [
    KitFont(
        "Horizon Sans",
        "HorizonSans-latin.woff2",
        112.5,
        [
            Fallback(
                "Arial",
                {
                    400: DEBIAN_FONTS / "liberation/LiberationSans-Regular.ttf",
                    700: DEBIAN_FONTS / "liberation/LiberationSans-Bold.ttf",
                },
                {
                    400: ["Arial", "ArialMT", "Helvetica"],
                    700: ["Arial Bold", "Arial-BoldMT", "Helvetica Bold", "Helvetica-Bold"],
                },
            ),
            Fallback(
                "Roboto",
                {
                    400: DEBIAN_FONTS / "roboto/unhinted/RobotoTTF/Roboto-Regular.ttf",
                    700: DEBIAN_FONTS / "roboto/unhinted/RobotoTTF/Roboto-Bold.ttf",
                },
                {400: [], 700: []},
            ),
            Fallback(
                "DejaVu Sans",
                {
                    400: DEBIAN_FONTS / "dejavu/DejaVuSans.ttf",
                    700: DEBIAN_FONTS / "dejavu/DejaVuSans-Bold.ttf",
                },
                {400: [], 700: []},
            ),
        ],
    ),
    KitFont(
        "Lilex",
        "Lilex-latin.woff2",
        None,
        [
            Fallback(
                "Menlo",
                {
                    400: DEBIAN_FONTS / "dejavu/DejaVuSansMono.ttf",
                    700: DEBIAN_FONTS / "dejavu/DejaVuSansMono-Bold.ttf",
                },
                {400: ["Menlo Regular", "Menlo-Regular"], 700: ["Menlo Bold", "Menlo-Bold"]},
            ),
            Fallback(
                "Courier New",
                {
                    400: DEBIAN_FONTS / "liberation/LiberationMono-Regular.ttf",
                    700: DEBIAN_FONTS / "liberation/LiberationMono-Bold.ttf",
                },
                {
                    400: ["Courier New", "CourierNewPSMT"],
                    700: ["Courier New Bold", "CourierNewPS-BoldMT"],
                },
            ),
        ],
    ),
]


def average_width(font: TTFont) -> float:
    """The weighted average advance of `font`'s characters, in ems."""
    glyphs = font.getBestCmap()
    advances = font["hmtx"]
    total = sum(
        weight * advances[glyphs[ord(character)]][0]
        for character, weight in CHARACTER_WEIGHTS.items()
    )
    return total / sum(CHARACTER_WEIGHTS.values()) / font["head"].unitsPerEm


def line_metrics(font: TTFont, family: str) -> tuple[float, float, float]:
    """The ascent, descent and line gap browsers lay `font` out with, in ems.

    A font that sets USE_TYPO_METRICS is laid out with its typographic metrics everywhere; one
    that doesn't, with its `hhea` metrics, but with its `win` ones on Windows: they must agree.
    """
    units = font["head"].unitsPerEm
    os2 = font["OS/2"]
    hhea = font["hhea"]
    if os2.fsSelection & (1 << 7):
        ascent, descent, gap = os2.sTypoAscender, -os2.sTypoDescender, os2.sTypoLineGap
    elif (hhea.ascent, -hhea.descent, hhea.lineGap) == (os2.usWinAscent, os2.usWinDescent, 0):
        ascent, descent, gap = hhea.ascent, -hhea.descent, hhea.lineGap
    else:
        sys.exit(f"{family}: its hhea and win metrics differ, and it doesn't set USE_TYPO_METRICS")
    return ascent / units, descent / units, gap / units


def kit_instance(kit_font: KitFont, directory: Path, weight: int) -> TTFont:
    """`kit_font` from `directory`, instanced at `weight` and at the width the kit draws it at."""
    location = {"wght": weight, **({"wdth": kit_font.width} if kit_font.width else {})}
    return instantiateVariableFont(TTFont(directory / kit_font.file), location)


def local_names(font: TTFont) -> list[str]:
    """The names a device knows `font` by: its full name and its PostScript name."""
    return [font["name"].getDebugName(4), font["name"].getDebugName(6)]


def percent(value: float) -> str:
    """`value` as a CSS percentage, to a hundredth of a per cent."""
    return f"{value * 100:.2f}%"


def face(family: str, kit: TTFont, fallback: Fallback, weight: int) -> str:
    weights, device_weight = WEIGHTS[weight]
    measured = TTFont(fallback.files[device_weight])
    size_adjust = average_width(kit) / average_width(measured)
    ascent, descent, gap = line_metrics(kit, family)
    names = fallback.twins[device_weight] + local_names(measured)
    sources = ", ".join(f"local('{name}')" for name in names)
    return f"""@font-face {{
	font-family: '{family} Fallback {fallback.name}';
	src: {sources};
	font-weight: {weights};
	size-adjust: {percent(size_adjust)};
	ascent-override: {percent(ascent / size_adjust)};
	descent-override: {percent(descent / size_adjust)};
	line-gap-override: {percent(gap / size_adjust)};
}}
"""


HEADER = """/* Generated by scripts/fonts/fallback-faces.py (see the README's Fonts section): don't edit it,
   run the script again. The size-matched fallback faces of Horizon Sans and Lilex, which
   --font-sans and --font-mono name right after them: fonts installed on the device, scaled to the
   kit's font's average character width and given its ascent, descent and line gap, so text takes
   the same room before the font file arrives (and while the subset of a character outside the
   Latin one loads) as after, and nothing moves when it swaps in. */
"""


def main() -> None:
    fonts_directory = Path(sys.argv[1])
    faces = []
    for kit_font in FONTS:
        instances = {weight: kit_instance(kit_font, fonts_directory, weight) for weight in WEIGHTS}
        for fallback in kit_font.fallbacks:
            faces += [
                face(kit_font.family, instances[weight], fallback, weight) for weight in WEIGHTS
            ]
    sys.stdout.write(HEADER + "\n" + "\n".join(faces))


main()
