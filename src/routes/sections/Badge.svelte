<!--
@component
Docs: Badge. A playground over every prop (the text, an icon, the variant, the size), then every
variant at both sizes, badges with an icon, a long text cut short in a narrow column, and badges in
a flex column, as wide as their text and stretched.
-->
<script lang="ts">
	import { Badge } from '#lib/components/badge/index.js';
	import { Card } from '#lib/components/card/index.js';
	import MingcuteCheckLine from '~icons/mingcute/check-line';
	import MingcuteCloseCircleLine from '~icons/mingcute/close-circle-line';
	import MingcuteNotificationLine from '~icons/mingcute/notification-line';
	import MingcuteWarningLine from '~icons/mingcute/warning-line';
	import Playground from '../playground/Playground.svelte';
	import { boolean, choice, text } from '../playground/controls';

	const variants = [
		'neutral',
		'primary',
		'success',
		'warning',
		'danger',
		'info',
		'accent',
		'server',
		'local'
	] as const;
	const sizes = ['md', 'sm'] as const;
</script>

{#snippet bell()}<MingcuteNotificationLine aria-hidden="true" />{/snippet}
{#snippet check()}<MingcuteCheckLine aria-hidden="true" />{/snippet}
{#snippet cross()}<MingcuteCloseCircleLine aria-hidden="true" />{/snippet}
{#snippet warning()}<MingcuteWarningLine aria-hidden="true" />{/snippet}

<div class="grid gap-4">
	<Playground
		controls={{
			label: text('Unread'),
			icon: boolean(),
			variant: choice(variants, 'primary'),
			size: choice(sizes)
		}}
	>
		{#snippet example(values)}
			<Badge variant={values.variant} size={values.size} icon={values.icon ? bell : undefined}>
				{values.label}
			</Badge>
		{/snippet}
	</Playground>
	<Card title="Variants" description="server and local are a game editor's two object modes.">
		<div class="grid gap-3">
			{#each sizes as size (size)}
				<div class="flex flex-wrap items-center gap-2">
					{#each variants as variant (variant)}
						<Badge {variant} {size}>{variant}</Badge>
					{/each}
				</div>
			{/each}
		</div>
	</Card>
	<Card title="With an icon" description="Badges mark state to notice; metadata is muted text.">
		<div class="flex flex-wrap items-center gap-2">
			<Badge variant="success" icon={check}>Verified</Badge>
			<Badge variant="danger" icon={cross}>2 errors</Badge>
			<Badge size="sm" variant="warning" icon={warning}>Not applied</Badge>
		</div>
	</Card>
	<Card title="A long text" description="Cut short with an ellipsis, never wider than its column.">
		<div class="w-40" data-testid="long-text">
			<Badge variant="warning" icon={warning}>Not applied to the published version</Badge>
		</div>
	</Card>
	<Card title="In a column" description="As wide as its content; the class w-full stretches it.">
		<div class="flex w-80 max-w-full flex-col gap-3" data-testid="column">
			<Badge variant="success">Verified</Badge>
			<Badge variant="success" class="w-full">Verified</Badge>
		</div>
	</Card>
</div>
