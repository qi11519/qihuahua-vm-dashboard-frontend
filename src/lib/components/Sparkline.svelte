<script lang="ts">
	import { splitAtGaps } from '#lib/chart.ts';

	interface Props {
		label: string;
		/** Oldest first. Null values leave a gap. */
		points: { time: number; value: number | null }[];
		bucketMs: number;
		/** The scale starts at zero and reaches at least this, so small changes stay small. */
		minMax: number;
	}

	let { label, points, bucketMs, minMax }: Props = $props();

	const HEIGHT = 28;
	let width = $state(0);

	const parts = $derived(splitAtGaps(points, bucketMs));
	const first = $derived(points[0]?.time ?? 0);
	const length = $derived(Math.max((points.at(-1)?.time ?? 0) - first, 1));
	const max = $derived(Math.max(minMax, ...points.map(({ value }) => (value ?? 0) * 1.1)));
	const x = (time: number) => 1 + ((time - first) / length) * Math.max(width - 2, 1);
	const y = (value: number) => 2 + (1 - value / max) * (HEIGHT - 4);
</script>

{#if parts.length > 0}
	<div class="mt-2.5" bind:clientWidth={width}>
		<svg {width} height={HEIGHT} class="block" role="img" aria-label="{label}, past hour">
			{#each parts as part (part[0]?.time)}
				<polyline
					points={part.map(({ time, value }) => `${x(time)},${y(value)}`).join(' ')}
					fill="none"
					class="stroke-accent"
					stroke-width="1.5"
					stroke-linejoin="round"
					stroke-linecap="round"
				/>
			{/each}
		</svg>
	</div>
{/if}
