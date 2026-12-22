<!--
@component
A game editor's docking layout: horizon-layout styled with horizon-design. A maximised view
shows under a slim bar, as high as a tab bar, holding the view's title and a button that restores
the layout (`restoreLabel`, its accessible name and tooltip), shows the restored view in its tab
group and gives that group the focus (horizon-layout's `focusView`); the bar takes its height from
the view, so nothing covers the view. It takes every prop of horizon-layout's `HorizonLayout`,
documented there, with `translations` required and complete and `formatRatio` required, so no
English text or number format is left in another language, and has its `focusView` function too,
reached through `bind:this`: it shows a view in its tab group and focuses the group's tab list, for
a keyboard shortcut that goes to a view.
-->
<script lang="ts">
	import { HorizonLayout as HL } from 'horizon-layout';
	import type { Id, LayoutTranslations } from 'horizon-layout';
	import MingcuteRestoreLine from '~icons/mingcute/restore-line';
	import './horizon-layout.css';
	import type { ComponentProps, Snippet } from 'svelte';
	import IconButton from '../../components/icon-button/IconButton.svelte';

	let {
		config = $bindable(),
		restoreButton,
		restoreLabel,
		...rest
	}: Omit<ComponentProps<typeof HL>, 'translations' | 'formatRatio'> & {
		/**
		 * The text the layout writes itself, its accessible names, in the app's language: the
		 * split handles' (`resizePane`), the floating panels' (`floatingPanel`) and the tab lists'
		 * (`tabList`).
		 */
		translations: LayoutTranslations;
		/**
		 * A split's ratio, from 0 to 1, as text in the app's language and number format: the label
		 * shown while a split is resized (`showSplitRatio`), and the value assistive technologies
		 * read on a split handle. For example
		 * `new Intl.NumberFormat(locale, { style: 'percent' }).format`.
		 */
		formatRatio: (ratio: number) => string;
		/**
		 * Replaces the button that restores a maximised view, at the end of the maximised view's
		 * bar. The app's button moves the focus itself, since the button goes when the view is
		 * restored.
		 */
		restoreButton?: Snippet<[Id]>;
		/** The restore button's accessible name and tooltip, such as "Restore view". */
		restoreLabel: string;
	} = $props();

	let layoutElement: HTMLElement;
	let layout: ReturnType<typeof HL>;

	/**
	 * Shows the view `id` in its tab group and moves the focus to the group's tab list, once the
	 * layout is rendered. Resolves with whether the focus moved: it changes nothing while a view is
	 * maximised, when no docked or floating group holds the view, or when a docked group shows no
	 * tab bar (`hideTabBar`); when the browser refuses the focus (an inert or hidden layout), the
	 * view still becomes its group's active tab.
	 *
	 * @example
	 * let layout: ReturnType<typeof HorizonLayout>;
	 * // <HorizonLayout bind:this={layout} … />
	 * await layout.focusView('console');
	 */
	export function focusView(id: Id): Promise<boolean> {
		return layout.focusView(id);
	}

	/**
	 * Leaves the maximised view, shows it in its tab group and gives that group the focus, which
	 * fell with the restore button (or the layout itself, when no tab bar shows). A new config rather than a mutation, so the layout updates even when the
	 * app passes a config that isn't deeply reactive (unbound, or `$state.raw`).
	 */
	async function restore() {
		const view = config.maximizedView;
		config = { ...config, maximizedView: undefined };
		const focused = view !== undefined && (await focusView(view));
		if (!focused) focusLayout();
	}

	/**
	 * Focuses the layout's own element, when no tab list can take the focus: out of the tab order,
	 * and focusable only until it loses the focus, so a click inside a view never focuses it.
	 */
	function focusLayout() {
		layoutElement.tabIndex = -1;
		layoutElement.addEventListener('blur', () => layoutElement.removeAttribute('tabindex'), {
			once: true
		});
		layoutElement.focus();
	}
</script>

<div class="flex h-full w-full flex-col" data-slot="horizon-layout" bind:this={layoutElement}>
	{#if config.maximizedView !== undefined}
		<!-- As high as a tab bar (32 px), on the layout's background; the view's frame, below it,
		     draws the line between them. -->
		<div
			class="flex h-8 shrink-0 items-center gap-2 border-x border-t border-border bg-background pr-1 pl-3"
			data-slot="horizon-layout-maximized-bar"
		>
			<span class="min-w-0 flex-1 truncate text-xs font-semibold text-fg">
				{rest.views.get(config.maximizedView)?.title}
			</span>
			{#if restoreButton}
				{@render restoreButton(config.maximizedView)}
			{:else}
				<IconButton label={restoreLabel} size="xs" side="left" onclick={restore}>
					<MingcuteRestoreLine aria-hidden="true" />
				</IconButton>
			{/if}
		</div>
	{/if}
	<!-- The layout fills what the bar leaves (`min-h-0`, so a tall view scrolls inside it). -->
	<div class="min-h-0 flex-1">
		<HL bind:this={layout} bind:config {...rest} />
	</div>
</div>
