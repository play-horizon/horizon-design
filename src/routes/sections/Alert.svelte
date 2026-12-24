<!--
@component
Docs: Alert. A playground over every prop (the variant, the title and description, a custom icon,
extra content), then every variant side by side, then alerts with an action, a progress bar of a set
width, a custom icon, only a title or only a description, and two in a narrow column: a long link
wraps, and a file name is cut at its end. Warnings and errors are `alert`s, the others `status`es.
-->
<script lang="ts">
	import { Alert } from '#lib/components/alert/index.js';
	import { Button } from '#lib/components/button/index.js';
	import { Progress } from '#lib/components/progress/index.js';
	import MingcuteTimeLine from '~icons/mingcute/time-line';
	import Playground from '../playground/Playground.svelte';
	import { boolean, choice, text } from '../playground/controls';
	import ExampleSection from '../ExampleSection.svelte';

	const variants = ['default', 'info', 'success', 'warning', 'error', 'destructive'] as const;
	const samples: Record<(typeof variants)[number], { title: string; description: string }> = {
		default: { title: 'Restart required', description: 'The editor restarts after the update.' },
		info: { title: 'Saving', description: 'Your changes are being saved.' },
		success: { title: 'Published', description: 'Sky Racer is live for every player.' },
		warning: { title: 'Large upload', description: 'This model has over 1 million triangles.' },
		error: { title: 'Upload failed', description: 'The file is not a valid glTF model.' },
		destructive: { title: 'Game deleted', description: 'Its places and saves are gone.' }
	};
</script>

{#snippet clock()}
	<MingcuteTimeLine class="size-4" aria-hidden="true" />
{/snippet}

<div class="grid gap-6">
	<Playground
		controls={{
			variant: choice(variants, 'info'),
			title: text('Saving'),
			description: text('Your changes are being saved.'),
			customIcon: boolean(),
			action: boolean()
		}}
	>
		{#snippet example(values)}
			<Alert
				class="w-full"
				variant={values.variant}
				title={values.title}
				description={values.description}
				icon={values.customIcon ? clock : undefined}
			>
				{#if values.action}
					<div class="mt-2"><Button size="sm">Retry</Button></div>
				{/if}
			</Alert>
		{/snippet}
	</Playground>
	<ExampleSection
		title="Variants"
		description="Each draws its icon in its tint; destructive is the same as error."
	>
		<div class="grid gap-3">
			{#each variants as variant (variant)}
				<Alert
					{variant}
					title={samples[variant].title}
					description={samples[variant].description}
				/>
			{/each}
		</div>
	</ExampleSection>
	<ExampleSection title="Content">
		<div class="grid gap-3">
			<Alert variant="error" title="Upload failed" description="The connection was lost.">
				<div class="mt-2 flex gap-2">
					<Button size="sm">Retry</Button>
					<Button size="sm" variant="ghost">Cancel</Button>
				</div>
			</Alert>
			<Alert variant="info" title="A new version is ready">
				<Button size="sm" class="mt-2">Restart</Button>
			</Alert>
			<Alert variant="info" title="Uploading">
				<Progress label="Upload" hideLabel value={40} class="mt-2 max-w-48" />
			</Alert>
			<Alert title="Maintenance tonight" description="Servers restart at 02:00 UTC." icon={clock} />
			<Alert variant="success" title="Saved" />
			<Alert variant="warning" description="Only a description, without a title." />
			<div class="max-w-xs" data-testid="long-word">
				<Alert
					variant="error"
					title="Upload failed"
					description="Could not read https://cdn.example.com/uploads/lighthouse-keeper-storm-final-version.glb"
				/>
			</div>
			<div class="max-w-xs" data-testid="truncated">
				<Alert variant="success" title="Uploaded">
					<span class="truncate text-sm">
						lighthouse-keeper-storm-chapter-two-with-rain-and-thunder-final-version.glb
					</span>
				</Alert>
			</div>
		</div>
	</ExampleSection>
</div>
