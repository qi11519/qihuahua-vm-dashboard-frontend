<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import { ApiError, getHistory, type History, type HistoryRange } from '#lib/api.ts';
	import { niceMaxBytes } from '#lib/chart.ts';
	import LineChart from '#lib/components/LineChart.svelte';
	import { formatBytes, formatTime } from '#lib/format.ts';

	const REFRESH_MS = 60_000;
	const ranges: { id: HistoryRange; label: string }[] = [
		{ id: '1h', label: '1 hour' },
		{ id: '24h', label: '24 hours' },
		{ id: '7d', label: '7 days' }
	];

	let range = $state<HistoryRange>('1h');
	let history = $state.raw<History>();
	let problem = $state(false);

	$effect(() => {
		const selected = range;
		let timer: ReturnType<typeof setTimeout> | undefined;
		let active = true;

		async function refresh() {
			try {
				const result = await getHistory(selected);
				if (!active) return;
				history = result;
				problem = false;
			} catch (error) {
				if (!active) return;
				if (error instanceof ApiError && error.status === 401) {
					await goto(resolve('/login'));
					return;
				}
				problem = true;
			}
			timer = setTimeout(() => void refresh(), REFRESH_MS);
		}

		void refresh();
		return () => {
			active = false;
			clearTimeout(timer);
		};
	});

	const points = $derived(history?.points ?? []);
	const shared = $derived(
		history && {
			times: points.map(({ at }) => Date.parse(at)),
			from: Date.parse(history.from),
			to: Date.parse(history.to),
			bucketMs: history.bucketSeconds * 1000
		}
	);
	const networkMax = $derived(
		niceMaxBytes(
			points.reduce(
				(highest, point) =>
					Math.max(highest, point.receivedBytesPerSecond ?? 0, point.sentBytesPerSecond ?? 0),
				0
			)
		)
	);

	const percent = (value: number) => `${value.toFixed(value > 0 && value < 10 ? 1 : 0)}%`;
	const speed = (value: number) => `${formatBytes(value)}/s`;
	const cell = (value: number | null, format: (value: number) => string) =>
		value === null ? 'No reading' : format(value);
</script>

<svelte:head><title>Monitoring · Qihuahua VM</title></svelte:head>

<header class="mb-6 flex flex-wrap items-center justify-between gap-3">
	<h1 class="text-2xl font-semibold">Monitoring</h1>
	<div
		class="flex rounded-lg border border-line bg-surface p-1 text-sm"
		role="group"
		aria-label="Period"
	>
		{#each ranges as { id, label } (id)}
			<button
				onclick={() => (range = id)}
				aria-pressed={range === id}
				class={[
					'cursor-pointer rounded-md px-3 py-1',
					range === id ? 'bg-accent/15' : 'text-muted'
				]}
			>
				{label}
			</button>
		{/each}
	</div>
</header>

{#if problem}
	<p role="alert" class="mb-6 flex gap-2 rounded-xl border border-line bg-surface p-4 text-sm">
		<span class="text-warning"><TriangleAlert size={18} /></span>
		Could not load the history. Trying again automatically.
	</p>
{/if}

{#if shared}
	<div class="grid gap-4 xl:grid-cols-2">
		<LineChart
			{...shared}
			title="CPU"
			series={[
				{ name: 'CPU', color: 'var(--color-accent)', values: points.map((p) => p.cpuPercent) }
			]}
			max={100}
			format={percent}
		/>
		<LineChart
			{...shared}
			title="Memory"
			series={[
				{ name: 'Memory', color: 'var(--color-accent)', values: points.map((p) => p.memoryPercent) }
			]}
			max={100}
			format={percent}
		/>
		<LineChart
			{...shared}
			title="Disk"
			series={[
				{ name: 'Disk', color: 'var(--color-accent)', values: points.map((p) => p.diskPercent) }
			]}
			max={100}
			format={percent}
		/>
		<LineChart
			{...shared}
			title="Network"
			series={[
				{
					name: 'In',
					color: 'var(--color-accent)',
					values: points.map((p) => p.receivedBytesPerSecond)
				},
				{
					name: 'Out',
					color: 'var(--color-second)',
					values: points.map((p) => p.sentBytesPerSecond)
				}
			]}
			max={networkMax}
			format={speed}
		/>
	</div>

	<details class="mt-6 rounded-xl border border-line bg-surface text-sm">
		<summary class="cursor-pointer px-5 py-4 text-muted">Show as a table</summary>
		<div class="max-h-96 overflow-auto border-t border-line">
			<table class="w-full text-left whitespace-nowrap tabular-nums">
				<thead class="sticky top-0 bg-surface text-muted">
					<tr>
						{#each ['Time', 'CPU', 'Memory', 'Disk', 'Network in', 'Network out'] as heading (heading)}
							<th scope="col" class="px-5 py-3 font-normal">{heading}</th>
						{/each}
					</tr>
				</thead>
				<tbody class="divide-y divide-line">
					{#each points.toReversed() as point (point.at)}
						<tr>
							<td class="px-5 py-2">{formatTime(point.at)}</td>
							<td class="px-5 py-2">{cell(point.cpuPercent, percent)}</td>
							<td class="px-5 py-2">{cell(point.memoryPercent, percent)}</td>
							<td class="px-5 py-2">{cell(point.diskPercent, percent)}</td>
							<td class="px-5 py-2">{cell(point.receivedBytesPerSecond, speed)}</td>
							<td class="px-5 py-2">{cell(point.sentBytesPerSecond, speed)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</details>
{:else if !problem}
	<p class="text-muted">Loading…</p>
{/if}
