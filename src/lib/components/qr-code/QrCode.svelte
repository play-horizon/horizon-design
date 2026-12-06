<!--
@component
A QR code of a value, on the fixed `paper` background so scanners read it in both themes (Ark
QrCode), with the quiet zone of 4 modules ISO/IEC 18004 asks for around it, at every size.
`label` names the image for assistive technology.
-->
<script lang="ts">
	import { QrCode, type QrCodeRootProps } from '@ark-ui/svelte';

	let {
		value,
		label,
		class: className = '',
		size = 160,
		encoding,
		...rest
	}: {
		/** What the code encodes, such as a link. */
		value: string;
		/** The image's accessible name, such as "QR code of the invitation link". */
		label: string;
		/** Classes added to the root. */
		class?: string;
		/** The code's width and height, in pixels, its quiet zone included. */
		size?: number;
		/** Ark's encoding options, such as the error correction level (`ecc`); the quiet zone is the kit's. */
		encoding?: QrCodeRootProps['encoding'];
		/** Other props of Ark's `QrCode.Root`. */
		[key: string]: unknown;
	} = $props();
</script>

<!-- The quiet zone is part of the code Ark draws (its encoder's border, in modules), so it scales
     with the modules whatever the size. -->
<QrCode.Root
	{value}
	encoding={{ ...encoding, border: 4 }}
	class={className || undefined}
	data-slot="qr-code"
	{...rest}
>
	<QrCode.Frame
		class="rounded-xl bg-paper shadow-lg"
		style="width: {size}px; height: {size}px;"
		role="img"
		aria-label={label}
	>
		<QrCode.Pattern />
	</QrCode.Frame>
</QrCode.Root>
