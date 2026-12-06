<!--
@component
Docs: Prose. A playground over its text, then every element it styles: headings of every level,
paragraphs, inline code, links, bulleted and numbered lists with nested ones, a quote, a code
block and a divider.
-->
<script lang="ts">
	import { Card } from '#lib/components/card/index.js';
	import { Prose } from '#lib/components/prose/index.js';
	import Playground from '../playground/Playground.svelte';
	import { text } from '../playground/controls';

	const codeBlock = 'race.start({ lights: 5 });\nrace.onFinish(showPodium);';
</script>

<div class="grid gap-4">
	<Playground
		description="Prose has no props of its own: edit its text."
		controls={{
			heading: text('Release notes'),
			paragraph: text('Release 18 adds night races and a new garage.'),
			quote: text('The best update yet.')
		}}
	>
		{#snippet example(values)}
			<Prose class="w-full">
				<h2>{values.heading}</h2>
				<p>{values.paragraph}</p>
				<blockquote>{values.quote}</blockquote>
			</Prose>
		{/snippet}
	</Playground>
	<Card title="Every element">
		<Prose data-testid="every-element">
			<h2>Release notes</h2>
			<p>
				Use Prose to style rich text content with predictable spacing, <code>inline code</code>
				and <a href="#top">links</a> included.
			</p>
			<h3>What's new</h3>
			<ul>
				<li>Headings, paragraphs, lists, quotes, links, code, and dividers are covered.</li>
				<li>
					Lists nest:
					<ul>
						<li>a nested list keeps its bullets and its indent,</li>
						<li>with the hollow bullets of a second level.</li>
					</ul>
				</li>
				<li>It keeps generated content aligned with the design system.</li>
			</ul>
			<h3>Upgrading</h3>
			<ol>
				<li>Open the game in the editor.</li>
				<li>Publish a new release.</li>
			</ol>
			<h4>Night races</h4>
			<p>A fourth-level heading.</p>
			<h5>Lights</h5>
			<p>A fifth-level heading.</p>
			<h6>Credits</h6>
			<p>A sixth-level heading.</p>
			<pre><code>{codeBlock}</code></pre>
			<blockquote>Consistent typography makes long-form content easier to scan.</blockquote>
			<hr />
			<p>Its text is selectable, unlike the rest of the interface.</p>
		</Prose>
	</Card>
</div>
