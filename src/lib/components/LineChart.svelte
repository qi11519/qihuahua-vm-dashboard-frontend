<script lang="ts">
	import { nearestIndex, splitAtGaps } from '#lib/chart.ts';
	import { formatClock, formatDay, formatTime } from '#lib/format.ts';

	interface Series {
		name: string;
		color: string;
		values: (number | null)[];
	}

	interface Props {
		title: string;
		/** Start of each averaged period, in milliseconds. */
		times: number[];
		series: Series[];
		from: number;
		to: number;
		bucketMs: number;
		/** Top of the vertical scale. It always starts at zero. */
		max: number;
		format: (value: number) => string;
	}

	let { title, times, series, from, to, bucketMs, max, format }: Props = $props();

	const HEIGHT = 180;
	const TOP = 10;
	const BOTTOM = 24;
	const LEFT = 64;
	const RIGHT = 12;

	let width = $state(0);
	let hovered = $state(-1);

	const plotWidth = $derived(Math.max(width - LEFT - RIGHT, 1));
	const x = (time: number) => LEFT + ((time - from) / (to - from)) * plotWidth;
	const y = (value: number) => TOP + (1 - Math.min(value / max, 1)) * (HEIGHT - TOP - BOTTOM);

	const lines = $derived(
		series.map(({ color, values }) => ({
			color,
			parts: splitAtGaps(
				times.map((time, index) => ({ time, value: values[index] ?? null })),
				bucketMs
			)
		}))
	);
	const timeTicks = $derived.by(() => {
		const count = width < 420 ? 3 : 5;
		return Array.from({ length: count }, (_, index) => {
			return from + ((to - from) * (index + 0.5)) / count;
		});
	});
	const formatTick = $derived(to - from > 2 * 86_400_000 ? formatDay : formatClock);
	const hoveredTime = $derived(times[hovered]);
	const hasData = $derived(lines.some(({ parts }) => parts.length > 0));

	function handleMove(event: PointerEvent & { currentTarget: SVGElement }) {
		const offset = event.clientX - event.currentTarget.getBoundingClientRect().left;
		hovered = nearestIndex(times, from + ((offset - LEFT) / plotWidth) * (to - from));
	}
</script>

<section class="min-w-0 rounded-xl border border-line bg-surface p-4">
	<div class="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
		<h2>{title}</h2>
		{#if series.length > 1}
			<ul class="flex gap-3">
				{#each series as { name, color } (name)}
					<li class="flex items-center gap-2">
						<span class="h-0.5 w-4 rounded" style:background={color}></span>
						{name}
					</li>
				{/each}
			</ul>
		{/if}
	</div>

	<div class="relative mt-3" bind:clientWidth={width}>
		<svg
			{width}
			height={HEIGHT}
			class="block touch-pan-y"
			role="img"
			aria-label="{title} over time. The same values are in the table below."
			onpointermove={handleMove}
			onpointerdown={handleMove}
			onpointerleave={() => (hovered = -1)}
		>
			{#each [0, max / 2, max] as tick (tick)}
				<line x1={LEFT} x2={width - RIGHT} y1={y(tick)} y2={y(tick)} class="stroke-line" />
				<text x={LEFT - 8} y={y(tick) + 4} text-anchor="end" class="fill-muted text-xs">
					{format(tick)}
				</text>
			{/each}
			{#each timeTicks as tick (tick)}
				<text x={x(tick)} y={HEIGHT - 4} text-anchor="middle" class="fill-muted text-xs">
					{formatTick(tick)}
				</text>
			{/each}

			{#if hoveredTime !== undefined}
				<line
					x1={x(hoveredTime)}
					x2={x(hoveredTime)}
					y1={TOP}
					y2={HEIGHT - BOTTOM}
					class="stroke-muted"
				/>
			{/if}
			{#each lines as { color, parts }, index (index)}
				{#each parts as part (part[0]?.time)}
					{#if part.length === 1}
						<circle cx={x(part[0].time)} cy={y(part[0].value)} r="2" fill={color} />
					{:else}
						<polyline
							points={part.map(({ time, value }) => `${x(time)},${y(value)}`).join(' ')}
							fill="none"
							stroke={color}
							stroke-width="2"
							stroke-linejoin="round"
							stroke-linecap="round"
						/>
					{/if}
				{/each}
				{@render marker(color, series[index]?.values[hovered])}
			{/each}
		</svg>

		{#if !hasData}
			<p class="pointer-events-none absolute inset-0 grid place-items-center text-sm text-muted">
				No readings in this period yet
			</p>
		{/if}
		{#if hoveredTime !== undefined}
			<div
				class="pointer-events-none absolute top-0 rounded-lg border border-line bg-page px-3 py-2 text-xs whitespace-nowrap"
				style:left={x(hoveredTime) < width / 2 ? `${x(hoveredTime) + 12}px` : undefined}
				style:right={x(hoveredTime) < width / 2 ? undefined : `${width - x(hoveredTime) + 12}px`}
			>
				<p class="text-muted">{formatTime(hoveredTime)}</p>
				{#each series as { name, color, values } (name)}
					<p class="mt-1 flex items-center gap-2">
						<span class="h-0.5 w-3 rounded" style:background={color}></span>
						{name}
						<strong class="ml-auto pl-3">
							{values[hovered] == null ? 'No reading' : format(values[hovered] ?? 0)}
						</strong>
					</p>
				{/each}
			</div>
		{/if}
	</div>
</section>

{#snippet marker(color: string, value: number | null | undefined)}
	{#if hoveredTime !== undefined && value != null}
		<circle
			cx={x(hoveredTime)}
			cy={y(value)}
			r="4"
			fill={color}
			class="stroke-surface"
			stroke-width="2"
		/>
	{/if}
{/snippet}
