<!--
@component
Docs: AssetPreview. A picture (one of the example art files, standing in for a thumbnail), a sound
(a 3-second tone, Ogg Opus) and a live turntable, whose renderer here is the page's own: a cube
drawn in the theme's primary colour on a 2D canvas, standing in for an engine's; then a turntable
whose renderer fails, and a picture that can't be decoded.
-->
<script lang="ts">
	import { Card } from '#lib/components/card/index.js';
	import {
		AssetPreview,
		type TurntableRenderer,
		type TurntableView
	} from '#lib/editor/asset-preview/index.js';
	import { art, tone } from '../examples';

	const labels = {
		failed: "The preview couldn't load.",
		play: 'Play',
		pause: 'Pause',
		position: 'Position',
		time: (seconds: number) =>
			`${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`,
		rotation: 'Rotation',
		angle: (degrees: number) => `${degrees} degrees`
	};

	/** The cube's corners, and its edges as pairs of corners. */
	const corners = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z])));
	const edges = corners.flatMap((a, i) =>
		corners
			.map((b, j) => [i, j] as const)
			.filter(
				([, j]) => j > i && a.filter((value, axis) => value !== corners[j][axis]).length === 1
			)
	);

	/** The page's renderer: a wire cube turned about its vertical axis, seen a little from above. */
	const cube: TurntableRenderer = {
		mount(canvas) {
			const context = canvas.getContext('2d');
			if (!context) throw new Error('This browser has no 2D canvas.');
			let angle = 0;
			const draw = () => {
				const { width, height } = canvas;
				const scale = Math.min(width, height) / 4;
				const tilt = 0.45;
				const project = ([x, y, z]: number[]) => {
					const turnedX = x * Math.cos(angle) + z * Math.sin(angle);
					const turnedZ = -x * Math.sin(angle) + z * Math.cos(angle);
					const raisedY = y * Math.cos(tilt) - turnedZ * Math.sin(tilt);
					return [width / 2 + turnedX * scale, height / 2 - raisedY * scale];
				};
				context.clearRect(0, 0, width, height);
				context.strokeStyle = getComputedStyle(canvas).getPropertyValue('--primary');
				context.lineWidth = Math.max(2, width / 160);
				context.beginPath();
				for (const [from, to] of edges) {
					context.moveTo(...(project(corners[from]) as [number, number]));
					context.lineTo(...(project(corners[to]) as [number, number]));
				}
				context.stroke();
			};
			const view: TurntableView = {
				setAngle(next) {
					angle = next;
					draw();
				},
				resize: draw,
				destroy() {}
			};
			return view;
		}
	};

	/** A picture whose bytes are no image, which no browser decodes. */
	const brokenPicture = 'data:image/webp;base64,AAAA';

	const failing: TurntableRenderer = {
		mount: () => Promise.reject(new Error('The model failed to load.'))
	};
</script>

<div class="grid gap-4">
	<Card title="A picture" description="A thumbnail, fitted without cropping.">
		<AssetPreview
			class="max-w-sm"
			source={{ kind: 'image', src: art.frost, alt: 'Frost' }}
			{labels}
		/>
	</Card>
	<Card title="A sound" description="Played by the browser's own audio element.">
		<AssetPreview class="max-w-sm" source={{ kind: 'audio', src: tone }} {labels} />
	</Card>
	<Card title="A turntable" description="Drag it, or turn it with the arrows.">
		<AssetPreview class="max-w-sm" source={{ kind: 'model', renderer: cube }} {labels} />
	</Card>
	<Card title="A failing renderer" description="The renderer's view never comes.">
		<AssetPreview class="max-w-sm" source={{ kind: 'model', renderer: failing }} {labels} />
	</Card>
	<Card title="A broken picture" description="The picture can't be decoded.">
		<AssetPreview
			class="max-w-sm"
			source={{ kind: 'image', src: brokenPicture, alt: 'Broken' }}
			{labels}
		/>
	</Card>
</div>
