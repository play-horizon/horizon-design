<!--
@component
The notification centre: a heading of `headingLevel` (2 by default, a part of the page; 1 where the
centre is the page) with "Mark all as read", then the account's notifications,
newest first, each with its image (a game's icon), its text, its time and, while unread, a dot.
`actions` renders a notification's buttons (Accept and Decline for an invitation), given the id of
its text too, so each button says which notification it acts on; a notification
with an `href` is a link, tinted while hovered. With no notification, `emptyText` shows instead.
The app passes every text translated and every time formatted. "Mark all as read" goes once
nothing is unread: if it had the focus, the heading takes it, so the focus stays in the centre.
-->
<script lang="ts" module>
	/** One notification as the centre shows it. */
	export interface NotificationEntry {
		/** A stable, unique id. */
		id: string;
		/** The notification's text. */
		title: string;
		/** A second line of detail. */
		body?: string;
		/** When it arrived, formatted ("2 hours ago"). */
		time: string;
		/** Whether the user has yet to read it: bold text, a tint and a dot. */
		unread: boolean;
		/** The image's URL, such as the game's icon. */
		image?: string;
		/** Where the notification leads, if anywhere. */
		href?: string;
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import MingcuteNotificationLine from '~icons/mingcute/notification-line';
	import Button from '../button/Button.svelte';

	let {
		items,
		heading,
		headingLevel = 2,
		emptyText,
		markAllLabel,
		onMarkAllRead,
		unreadLabel,
		actions,
		class: className = ''
	}: {
		/** The notifications, newest first. */
		items: readonly NotificationEntry[];
		/** The centre's heading, such as "Notifications". */
		heading: string;
		/** The heading's level: 2 for a part of the page, 1 where the centre is the page itself. */
		headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
		/** Shown when there is no notification. */
		emptyText: string;
		/** The "mark all as read" button's text; the button shows while one is unread. */
		markAllLabel: string;
		/** Called by "mark all as read"; without it, the button doesn't show. */
		onMarkAllRead?: () => void;
		/**
		 * Announced after an unread notification's text, such as "unread", with any punctuation the
		 * language puts before it.
		 */
		unreadLabel: string;
		/**
		 * A notification's buttons. The second argument is the id of the notification's text: as each
		 * button's `aria-describedby`, it tells one notification's Accept from another's.
		 */
		actions?: Snippet<[NotificationEntry, string]>;
		/** Classes added to the centre's `<section>`. */
		class?: string;
	} = $props();

	const anyUnread = $derived(items.some((item) => item.unread));
	const headingId = $props.id();

	// Encoded, since an `aria-describedby` parts its ids at the spaces.
	function titleId(item: NotificationEntry): string {
		return `${headingId}-title-${encodeURIComponent(item.id)}`;
	}

	// "Mark all as read" is removed once nothing is unread, and a removed button drops the focus to
	// the page's body: when it had the focus, the heading takes it once the button is gone. The
	// button is out of the page when its attachment is torn down, so whether it had the focus is
	// recorded as it gets and loses it; Chrome blurs a focused button as it removes it, so a blur
	// counts only if the button is still in the page afterwards.
	function keepFocusOnRemoval(button: HTMLElement) {
		const document = button.ownerDocument;
		let focused = document.activeElement === button;
		const onFocus = () => (focused = true);
		const onBlur = () =>
			queueMicrotask(() => {
				if (button.isConnected) focused = false;
			});
		button.addEventListener('focus', onFocus);
		button.addEventListener('blur', onBlur);
		return () => {
			button.removeEventListener('focus', onFocus);
			button.removeEventListener('blur', onBlur);
			if (!focused || document.activeElement !== document.body) return;
			document.getElementById(headingId)?.focus();
		};
	}
</script>

<section
	aria-labelledby={headingId}
	class={cn('flex min-h-0 flex-col', className)}
	data-slot="notification-center"
>
	<header class="flex items-center gap-2 border-b border-border px-4 py-3">
		<svelte:element
			this={`h${headingLevel}`}
			id={headingId}
			tabindex="-1"
			class="text-md font-bold"
			data-slot="notification-center-heading"
		>
			{heading}
		</svelte:element>
		{#if anyUnread && onMarkAllRead}
			<Button
				variant="ghost"
				size="sm"
				class="ml-auto"
				onclick={onMarkAllRead}
				{@attach keepFocusOnRemoval}
			>
				{markAllLabel}
			</Button>
		{/if}
	</header>
	{#if items.length === 0}
		<p class="px-4 py-10 text-center text-sm text-muted">{emptyText}</p>
	{:else}
		<ul class="min-h-0 overflow-y-auto">
			{#each items as item (item.id)}
				<li
					class={cn(
						'relative flex gap-3 border-b border-border px-4 py-3 last:border-b-0',
						item.href && 'hover:bg-hover',
						item.unread && 'bg-primary-subtle/50'
					)}
				>
					{#if item.image}
						<img src={item.image} alt="" class="size-8 shrink-0 rounded-md object-cover" />
					{:else}
						<span class="grid size-8 shrink-0 place-items-center rounded-md bg-sunken text-muted">
							<MingcuteNotificationLine class="size-4" aria-hidden="true" />
						</span>
					{/if}
					<div class="min-w-0 flex-1">
						<p class={cn('text-sm', item.unread ? 'font-semibold text-fg' : 'text-fg-2')}>
							{#if item.href}
								<!-- eslint-disable svelte/no-navigation-without-resolve -- the app passes an href it has already resolved -->
								<a
									id={titleId(item)}
									href={item.href}
									class="outline-none after:absolute after:inset-0 focus-visible:after:ring-[length:var(--focus-ring-width)] focus-visible:after:ring-primary-strong focus-visible:after:ring-inset"
								>
									{item.title}
								</a>
								<!-- eslint-enable svelte/no-navigation-without-resolve -->
							{:else}
								<span id={titleId(item)}>{item.title}</span>
							{/if}
							{#if item.unread}<span class="sr-only">{unreadLabel}</span>{/if}
						</p>
						{#if item.body}<p class="mt-0.5 text-xs text-muted">{item.body}</p>{/if}
						<p class="mt-0.5 text-xs text-muted">{item.time}</p>
						{#if actions}
							<div class="relative z-1 mt-2 flex flex-wrap gap-1.5">
								{@render actions(item, titleId(item))}
							</div>
						{/if}
					</div>
					{#if item.unread}
						<span class="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-hidden="true"></span>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</section>
