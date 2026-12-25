<script lang="ts">
	import { resolve } from '$app/paths';
	import Archive from '@lucide/svelte/icons/archive';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Clock from '@lucide/svelte/icons/clock';
	import Cpu from '@lucide/svelte/icons/cpu';
	import MemoryStick from '@lucide/svelte/icons/memory-stick';
	import Save from '@lucide/svelte/icons/save';
	import {
		getGameHistory,
		getGameLogs,
		getGameServers,
		type GameHistoryPoint,
		type GameServer,
		type History,
		type HistoryRange,
		type Maintenance
	} from '#lib/api.ts';
	import { chartPeriod, niceMaxBytes, niceMaxCount } from '#lib/chart.ts';
	import GameControls from '#lib/components/GameControls.svelte';
	import GameDowntime from '#lib/components/GameDowntime.svelte';
	import GameMemoryCards from '#lib/components/GameMemoryCards.svelte';
	import GameUpdate from '#lib/components/GameUpdate.svelte';
	import HistoryTable from '#lib/components/HistoryTable.svelte';
	import LineChart from '#lib/components/LineChart.svelte';
	import LogScreen from '#lib/components/LogScreen.svelte';
	import MaintenanceLabel from '#lib/components/MaintenanceLabel.svelte';
	import ProblemNotice from '#lib/components/ProblemNotice.svelte';
	import RangePicker from '#lib/components/RangePicker.svelte';
	import ServiceStatus from '#lib/components/ServiceStatus.svelte';
	import StatCard from '#lib/components/StatCard.svelte';
	import WorldBackups from '#lib/components/WorldBackups.svelte';
	import {
		formatBytes,
		formatDuration,
		formatPercent,
		formatTime,
		orNoReading
	} from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';
	import type { PageProps } from './$types';

	let { params, data }: PageProps = $props();

	let server = $state.raw<GameServer>();
	let maintenance = $state.raw<Maintenance | null>(null);
	let updatedAt = $state<string>();
	let unknown = $state(false);
	let problem = $state<string>();
	let range = $state<HistoryRange>('1h');
	let history = $state.raw<History<GameHistoryPoint>>();
	let historyProblem = $state(false);

	$effect(() => {
		const id = params.id;
		return startPolling({
			load: getGameServers,
			everyMs: 5_000,
			onResult: (result) => {
				if (result.status === 'available') {
					server = result.servers.find((item) => item.id === id);
					unknown = !server;
					maintenance = result.maintenance;
					updatedAt = result.collectedAt;
					problem = undefined;
				} else {
					problem = 'The server is not sending readings right now.';
				}
			},
			onProblem: () => (problem = 'The backend is not responding.')
		});
	});

	$effect(() => {
		if (unknown) return;
		const id = params.id;
		const selected = range;
		return startPolling({
			load: () => getGameHistory(id, selected),
			everyMs: 60_000,
			onResult: (result) => {
				history = result;
				historyProblem = false;
			},
			onProblem: () => (historyProblem = true)
		});
	});

	const points = $derived(history?.points ?? []);
	const period = $derived(history && chartPeriod(history));
	const highest = (values: (number | null)[]) => Math.max(0, ...values.map((value) => value ?? 0));
	const memoryMax = $derived(niceMaxBytes(highest(points.map((p) => p.memoryBytes))));
	const playerMax = $derived(niceMaxCount(highest(points.map((p) => p.playerCount))));
	const runningFor = $derived(
		server?.runningSince && updatedAt
			? formatDuration((Date.parse(updatedAt) - Date.parse(server.runningSince)) / 1000)
			: null
	);
	const backedUpAgo = $derived(
		server?.lastBackedUpAt && updatedAt
			? formatDuration(
					Math.max(0, Date.parse(updatedAt) - Date.parse(server.lastBackedUpAt)) / 1000
				)
			: null
	);
	const loadLog = (instance: string | undefined, afterId: number) =>
		getGameLogs(params.id, instance, afterId);
	const count = (value: number) => String(Math.round(value));
</script>

<svelte:head><title>{server?.name ?? 'Game server'} · Qihuahua VM</title></svelte:head>

<a
	href={resolve('/(dashboard)/game-servers')}
	class="mb-4 inline-flex items-center gap-2 text-sm text-muted hover:text-ink"
>
	<ArrowLeft size={16} /> Game Servers
</a>

{#if problem}
	<ProblemNotice text={problem} />
{/if}

{#if unknown}
	<h1 class="text-2xl font-semibold">Game server not found</h1>
{:else if server}
	<header class="mb-4 flex flex-wrap items-center justify-between gap-3">
		<div class="flex flex-wrap items-center gap-3">
			<h1 class="text-2xl font-semibold">{server.name}</h1>
			<ServiceStatus state={server.state} />
		</div>
		{#if updatedAt}
			<p class="text-sm text-muted">Updated {formatTime(updatedAt)}</p>
		{/if}
	</header>

	{#if maintenance}
		<MaintenanceLabel {maintenance} />
	{/if}

	{#if server.state === 'not-joinable'}
		<ProblemNotice
			text="The server is on, but the game did not load, so nobody can join. The VM restarts it by itself, up to 3 times."
			retrying={false}
		/>
	{/if}

	{#if data.session}
		{#key server.id}
			<GameUpdate {server} />
			<GameControls {server} />
		{/key}
	{/if}

	<section class={[problem && 'opacity-60']}>
		<h2 class="mb-4 text-lg font-semibold">
			Players online{server.players?.length ? ` (${server.players.length})` : ''}
		</h2>
		{#if server.players?.length}
			<ul class="divide-y divide-line rounded-xl border border-line bg-surface">
				<!-- Two players can share a name, so the position is the key. -->
				{#each server.players as name, index (index)}
					<li class="px-4 py-2 break-words">{name}</li>
				{/each}
			</ul>
		{:else}
			<p class="rounded-xl border border-line bg-surface px-4 py-2 text-muted">
				{server.players ? 'Nobody is online' : 'Unavailable'}
			</p>
		{/if}
	</section>

	<h2 class="mt-6 mb-3 text-lg font-semibold">Usage</h2>
	<div class={['grid grid-cols-2 gap-3 lg:grid-cols-3', problem && 'opacity-60']}>
		<StatCard
			label="CPU"
			icon={Cpu}
			value={server.cpuPercent === null ? null : formatPercent(server.cpuPercent)}
			percent={server.cpuPercent}
			detail="of the whole VM"
		/>
		<StatCard
			label="Memory"
			icon={MemoryStick}
			value={server.memoryBytes === null ? null : formatBytes(server.memoryBytes)}
			detail="used by the game, without file cache"
		/>
		{#if data.session}
			{#key server.id}
				<GameMemoryCards id={server.id} />
			{/key}
		{/if}
		<StatCard
			label="Running for"
			icon={Clock}
			value={runningFor}
			detail={server.runningSince && `since ${formatTime(server.runningSince)}`}
		/>
		<StatCard
			label="Last world save"
			icon={Save}
			value={server.lastSavedAt && formatTime(server.lastSavedAt)}
			detail="the game saves while people are playing"
		/>
		<StatCard
			label="Last world backup"
			icon={Archive}
			value={backedUpAgo && `${backedUpAgo} ago`}
			detail={server.lastBackedUpAt && formatTime(server.lastBackedUpAt)}
		/>
	</div>

	<div class="mt-6 mb-3 flex flex-wrap items-center justify-between gap-3">
		<h2 class="text-lg font-semibold">Charts</h2>
		<RangePicker bind:value={range} />
	</div>
	{#if historyProblem}
		<ProblemNotice text="Could not load the history." />
	{/if}
	{#if period}
		<div class="grid gap-3 xl:grid-cols-2">
			<LineChart
				{...period}
				title="Players online"
				series={[
					{
						name: 'Players',
						color: 'var(--color-accent)',
						values: points.map((p) => p.playerCount)
					}
				]}
				max={playerMax}
				format={count}
			/>
			<LineChart
				{...period}
				title="CPU"
				series={[
					{ name: 'CPU', color: 'var(--color-accent)', values: points.map((p) => p.cpuPercent) }
				]}
				max={100}
				format={formatPercent}
			/>
			<LineChart
				{...period}
				title="Memory"
				series={[
					{ name: 'Memory', color: 'var(--color-accent)', values: points.map((p) => p.memoryBytes) }
				]}
				max={memoryMax}
				format={formatBytes}
			/>
		</div>
		<HistoryTable
			headings={['Time', 'Players', 'CPU', 'Memory']}
			rows={points
				.toReversed()
				.map((p) => [
					formatTime(p.at),
					orNoReading(p.playerCount, count),
					orNoReading(p.cpuPercent, formatPercent),
					orNoReading(p.memoryBytes, formatBytes)
				])}
		/>
	{/if}

	{#key server.id}
		<GameDowntime id={server.id} />
		{#if data.session}
			<WorldBackups {server} />
		{/if}
	{/key}

	{#if data.session}
		<section class="mt-6">
			<h2 class="text-lg font-semibold">Server log</h2>
			<p class="mt-1 mb-4 text-sm text-muted">
				Live lines from the game's own log, newest last. Only you can see this. The game does not
				record times.
			</p>
			{#key params.id}
				<LogScreen label="{server.name} log" load={loadLog} showTimes={false} class="h-96" />
			{/key}
		</section>
	{/if}
{:else if !problem}
	<p class="text-muted">Loading…</p>
{/if}
