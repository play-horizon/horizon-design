# Contributing to horizon-design

Thanks for helping. horizon-design is the design system and Svelte 5 component library of
[Horizon](https://github.com/play-horizon), published under the MIT license. Bug reports,
accessibility fixes, docs and new components are welcome.

## Before you start

- **Bugs**: open an issue with the component, the props you passed and the browser you used. A
  screenshot of the docs page helps.
- **New components**: open an issue first. Components build on [Ark UI](https://ark-ui.com) for
  behaviour and Tailwind CSS 4 for styling, use only the theme tokens (no colour literals), take
  every text as a prop or a snippet (the apps translate them), and work in both the dark (default)
  and light themes.
- **New dependencies**: open an issue first, with why the library is needed, what it replaces, its
  licence and its size.

## What you can change

| Welcome as a pull request                                   | Open an issue first                                                                                                        | Kept by the maintainers                                                                                       |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Bug fixes, accessibility, tests, documentation and examples | A new component, a change to a component's props, snippets or events, the editor kit (`src/lib/editor/`), a new dependency | Design tokens and the shared styles (`src/lib/styles/`), fonts, workflows, releases and versions, the licence |

What the maintainers keep still welcomes issues: report the problem, and one of us fixes it.
When a pull request changes these files, GitHub asks us for a review
([`CODEOWNERS`](./.github/CODEOWNERS)).

## Setup

Requirements: Node.js 26 and pnpm 12 (the versions CI uses, from `.node-version` and
`packageManager`).

```sh
git clone https://github.com/play-horizon/horizon-design.git
cd horizon-design
pnpm install --frozen-lockfile
pnpm dev        # docs site on http://localhost:5173
```

## Checks

Run these before every commit; CI runs the same commands on every push and pull request.

```sh
pnpm lint       # prettier --check + eslint
pnpm check      # svelte-check type checking
pnpm test       # vitest: token pipeline, scripts and component tests
pnpm build      # builds the docs site and packages the library (svelte-package + publint)
pnpm test:browser  # Playwright: builds the docs site, then measures it in Chromium
```

The browser tests need Playwright's Chromium once: `pnpm exec playwright install chromium`. Once
the docs site is built, `pnpm exec playwright test` runs them again without rebuilding.

`pnpm format` fixes formatting. Files use LF line endings.

Run the Svelte autofixer on every `.svelte` file you change, and fix what it reports:

```sh
pnpm dlx @sveltejs/mcp svelte-autofixer src/lib/components/button/Button.svelte
```

## Writing components

- Svelte 5 runes only, with Svelte 5's event attributes, snippets and `{@attach}`.
- Every icon comes from Mingcute through `unplugin-icons` (`~icons/mingcute/…`).
- Every icon-only button has a tooltip naming its action, with the same text as its accessible name
  (`ColorPicker`'s swatch, whose name starts with its field's label, is the one exception):
  use `IconButton` (or `IconToggle`), or wrap an Ark trigger styled by `iconButtonVariants` in
  `Tooltip`'s `trigger` snippet. A prop or an item that can show an icon alone requires that text
  by its type (a `label` that becomes the tooltip with `iconOnly`), and the component's test file
  checks it with a `// @ts-expect-error` on props missing it, which `pnpm check` verifies. An
  overlay's trigger takes `OverlayTriggerContent` (`src/lib/overlay/`: `trigger`, or `triggerIcon`
  with its required `triggerLabel`) and renders it with `OverlayTrigger`; its close button is an
  `IconButton` of size `sm` given to the Ark part through `asChild`, and one that `showClose` can
  hide takes `OverlayClose` (`closeLabel`, required unless `showClose={false}`).
- Under the touch density (`data-density="touch"`), every interactive part is a target of at least
  48 × 48 px: take the control heights (`h-control-*`), give a smaller part the `hit-area` class
  (and room from its neighbours), or a touch layout with the `touch:` variant, sized by the
  `touch-target` spacing value (`touch:min-h-touch-target`); `src/lib/styles/density.browser.ts`
  measures every docs page and overlay of the general kit, and the pages of the editor kit's
  fields and panels it lists. A ring of the component's own reads the ring tokens
  (`--focus-ring-width`, `--focus-ring-offset`) as `focusRing`'s do, and nothing shows on hover
  alone: what a hover reveals, keyboard focus reveals too. The pointer changes colours, and draws no
  ring, halo or thicker edge around a control. `src/lib/focus/hover-only.test.ts` checks the classes
  for reveals, rings and outlines; a shadow or a wider border is for the component's own test.
- A component whose natural size is its content's (an `inline-flex` root with a box of its own, such
  as a badge or a segmented track) sets it on its root, `w-fit` (and `h-fit` when nothing else sets
  its height), before the caller's `class`: as a flex or grid item its `inline-flex` counts for
  nothing, and its parent would stretch it. `layOutStretching` (`src/test/browser.ts`) lays it out
  in such parents for its browser test. A button or a link (`Button`, `Toggle`, `NavLink`) is left to
  its parent.
- Every prop is documented in the component's source (a doc comment on its type), every file starts
  with a header saying what it is for, and the README's row of the component says what it does.
- Every behaviour has a test next to the component (`<Name>.test.ts`, or `<Name>.svelte.test.ts`
  when the test uses runes). What needs a real layout (a size, a position, a radius, a focus ring)
  is measured in Chromium, in `<Name>.browser.ts`, on the component's docs page.
- No test waits for real time, so none depends on the machine's load. What a component does on a
  timer or an animation frame (a tooltip's open delay, the focus Ark moves a frame after a view
  opens) is tested on the fake clock: the test calls `vi.useFakeTimers()` before rendering, gives
  `userEvent.setup` `advanceTimers: vi.advanceTimersByTime`, advances the clock
  (`vi.advanceTimersByTimeAsync`, `vi.runAllTimersAsync`), then checks the result, without
  `waitFor`. `expectTooltip` (`src/test/tooltip.ts`) runs on it. The one real wait allowed is an
  animation frame a test asks for only to come after the one a component asked for first (the
  browser runs them in that order, whatever the load), as `HierarchyView`'s tests do after a key
  press; nothing there is timed. A browser test waits for the event it expects, never a fixed
  delay.
- Every component has a docs page (`src/routes/sections/<Name>.svelte`, listed in
  `src/routes/navigation.ts`): a `Playground` (`src/routes/playground/`) whose controls toggle
  every prop, then cards showing every variant, size and state side by side. Pages stay axe clean
  in both themes.

## Commits and pull requests

- Branch from `main` and keep one focused change per commit and per pull request.
- Commit subjects are `TYPE: summary` under 50 characters, with one of `FEAT`, `FIX`, `DOCS`,
  `STYLE`, `REFACTOR`, `PERF`, `TEST`, `BUILD`, `CI`, `CHORE`: `FIX: close the select menu on
Escape`. Add a body only when the change needs explaining.
- Leave `version` in `package.json` as it is: maintainers choose it when they release
  ([Releases](#releases)).
- A breaking change (a removed or renamed component, prop or export, a changed default) says so in
  the pull request, and the README's "Upgrading" section lists everything code written for the last
  release may need to change.
- The pull request template asks what changed, what breaks, how it was tested and for screenshots
  of visual changes in both themes. Every pull request is reviewed by a maintainer before it is
  merged; an automated AI review may also comment, and maintainers decide which of its suggestions
  apply.

## Releases

A maintainer releases what `main` holds with a pull request of its own, whose only commit,
`CHORE: bump version to X.Y.Z`, sets `version` in `package.json`. The version follows
[semantic versioning](https://semver.org) relative to the last release, over everything merged since:
a patch for fixes, docs and CI, a minor version for new features, a major version for breaking
changes.

When `package.json` on `main` holds a version that has no `v<version>` tag yet, CI
(`.github/workflows/ci.yml`) checks the code, packs the library, publishes it to npm with trusted
publishing (no npm token is stored) and creates the GitHub release and its tag. A version already
tagged publishes nothing. Once CI passes on `main`, the docs site deploys to GitHub Pages
(`.github/workflows/deploy-pages.yml`).

Merge nothing else until the release's tag exists: GitHub lets no workflow tag a commit whose
workflows differ from `main`'s. When one of these jobs fails, run the failed jobs of that run again.
The built package is kept for a day: if the publication to npm failed longer ago than that, run all
the jobs again. If npm holds the version and the tag still can't be made, create the release by hand:
`gh release create v<version> --target <commit> --generate-notes`.

## Scheduled checks

Two workflows run every day on `main` (and on demand from the Actions tab):

- **Audit** (`.github/workflows/audit.yml`) runs `pnpm audit` on the published package's
  dependencies (`--prod`) and on the development tools (`--dev`), from the lockfile alone, and
  fails on any known vulnerability of moderate severity or above. Fix it by updating the dependency
  that pulls in the vulnerable package.
- **Outdated dependencies** (`.github/workflows/outdated.yml`) fails when a direct dependency, or
  the pnpm version of `packageManager`, has a newer version than the one locked; the job summary
  lists them (`scripts/dependencies/outdated.ts`). Node follows `.node-version` instead: the
  runtime isn't checked, and `@types/node` is held to the newest release of its major. Fix it by
  updating them in a `BUILD: …` commit, with the checks above.

  A package that can't be updated yet (its new major breaks a tool we depend on) goes into
  `scripts/dependencies/held-back.json`, with why and the day to look at it again:

  ```json
  {
  	"some-package": {
  		"reason": "What its new major breaks, and which release of which tool would let it in.",
  		"recheck": "YYYY-MM-DD"
  	}
  }
  ```

  A held-back package passes the check and is listed in its summary, as long as no newer release
  semver keeps compatible with its version exists (`^current`: the same major, or the same minor
  below 1.0), whatever range `package.json` gives it: a patch of the held major (or minor, below
  1.0) still fails it. Its entry fails the check the day after `recheck` (a UTC day), so it is
  looked at again (update the package, or give a new reason and day), and as soon as the package
  is up to date, so the entry is removed.

A third one, **Keepalive** (`.github/workflows/keepalive.yml`), runs twice a month and enables the
scheduled workflows again, since GitHub disables those of a public repository after 60 days without
a commit.

## License

By contributing you agree that your contributions are licensed under the
[MIT License](./LICENSE).
