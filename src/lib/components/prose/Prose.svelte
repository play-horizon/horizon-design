<!--
@component
Typography for long-form text, such as rendered Markdown: headings of every level, paragraphs,
lists (nested ones too), quotes, dividers, links, inline code and code blocks, wherever they are
nested. Its text is selectable, unlike the rest of the interface.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';

	let {
		class: className = '',
		children,
		...rest
	}: {
		/** Classes added to the text's container. */
		class?: string;
		/** The text, as HTML elements. */
		children?: Snippet;
		/** Other attributes, passed on to the `<div>`. */
		[key: string]: unknown;
	} = $props();
</script>

<!-- Descendant selectors, not child ones: rendered Markdown nests lists, and paragraphs in quotes
     and list items. The last element of each block sets no margin under it. -->
<div
	class={cn(
		'max-w-none text-fg select-text',
		'[&_h1]:mb-4 [&_h1]:text-3xl [&_h1]:font-bold [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:mb-2 [&_h3]:text-xl [&_h3]:font-semibold [&_h4]:mb-2 [&_h4]:text-lg [&_h4]:font-semibold [&_h5]:mb-2 [&_h5]:text-md [&_h5]:font-semibold [&_h6]:mb-2 [&_h6]:text-base [&_h6]:font-semibold',
		'[&_p]:mb-3 [&_p]:leading-relaxed',
		'[&_li]:mb-1 [&_li>ol]:mt-1 [&_li>ul]:mt-1 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul_ul]:list-[circle]',
		'[&_blockquote]:mb-3 [&_blockquote]:border-l-4 [&_blockquote]:border-primary-border [&_blockquote]:pl-4 [&_blockquote]:text-muted [&_blockquote]:italic',
		'[&_hr]:my-4 [&_hr]:border-border',
		'[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2 [&_a:hover]:text-primary-hover',
		'[&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-hover [&_:not(pre)>code]:px-1 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:font-mono [&_:not(pre)>code]:text-sm',
		'[&_pre]:mb-3 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-sunken [&_pre]:p-3 [&_pre]:font-mono [&_pre]:text-sm',
		'[&_:last-child]:mb-0',
		className
	)}
	data-slot="prose"
	{...rest}
>
	{@render children?.()}
</div>
