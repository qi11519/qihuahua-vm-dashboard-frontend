<script lang="ts">
	import { getHistory, type History, type HistoryRange } from '#lib/api.ts';
	import { chartPeriod, niceMaxBytes } from '#lib/chart.ts';
	import HistoryTable from '#lib/components/HistoryTable.svelte';
	import LineChart from '#lib/components/LineChart.svelte';
	import ProblemNotice from '#lib/components/ProblemNotice.svelte';
	import RangePicker from '#lib/components/RangePicker.svelte';
	import ResourceTable from '#lib/components/ResourceTable.svelte';
	import TrafficCard from '#lib/components/TrafficCard.svelte';
	import { formatBytes, formatPercent, formatTime, orNoReading } from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let range = $state<HistoryRange>('1h');
	let history = $state.raw<History>();
	let problem = $state(false);

	$effect(() => {
		const selected = range;
		return startPolling({
			load: () => getHistory(selected),
			everyMs: 60_000,
			onResult: (result) => {
				history = result;
				problem = false;
			},
			onProblem: () => (problem = true)
		});
	});

	const points = $derived(history?.points ?? []);
	const shared = $derived(history && chartPeriod(history));
	const networkMax = $derived(
		niceMaxBytes(
			points.reduce(
				(highest, point) =>
					Math.max(highest, point.receivedBytesPerSecond ?? 0, point.sentBytesPerSecond ?? 0),
				0
			)
		)
	);

	const speed = (value: number) => `${formatBytes(value)}/s`;
</script>

<svelte:head><title>Monitoring · Qihuahua VM</title></svelte:head>

<header class="mb-4 flex flex-wrap items-center justify-between gap-3">
	<h1 class="text-2xl font-semibold">Monitoring</h1>
	<RangePicker bind:value={range} />
</header>

{#if problem}
	<ProblemNotice text="Could not load the history." />
{/if}

{#if shared}
	<div class="grid gap-3 xl:grid-cols-2">
		<LineChart
			{...shared}
			title="CPU"
			series={[
				{ name: 'CPU', color: 'var(--color-accent)', values: points.map((p) => p.cpuPercent) }
			]}
			max={100}
			format={formatPercent}
		/>
		<LineChart
			{...shared}
			title="Memory"
			series={[
				{ name: 'Memory', color: 'var(--color-accent)', values: points.map((p) => p.memoryPercent) }
			]}
			max={100}
			format={formatPercent}
		/>
		<LineChart
			{...shared}
			title="Disk"
			series={[
				{ name: 'Disk', color: 'var(--color-accent)', values: points.map((p) => p.diskPercent) }
			]}
			max={100}
			format={formatPercent}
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

	<HistoryTable
		headings={['Time', 'CPU', 'Memory', 'Disk', 'Network in', 'Network out']}
		rows={points
			.toReversed()
			.map((p) => [
				formatTime(p.at),
				orNoReading(p.cpuPercent, formatPercent),
				orNoReading(p.memoryPercent, formatPercent),
				orNoReading(p.diskPercent, formatPercent),
				orNoReading(p.receivedBytesPerSecond, speed),
				orNoReading(p.sentBytesPerSecond, speed)
			])}
	/>
{:else if !problem}
	<p class="text-muted">Loading…</p>
{/if}

{#if data.session}
	<section class="mt-6" aria-labelledby="usage">
		<h2 id="usage" class="text-lg font-semibold">Usage details</h2>
		<p class="mt-1 mb-4 text-sm text-muted">Only you can see this.</p>
		<TrafficCard />
		<ResourceTable />
	</section>
{/if}
