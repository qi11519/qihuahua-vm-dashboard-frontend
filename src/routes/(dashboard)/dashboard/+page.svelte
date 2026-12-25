<script lang="ts">
	import Clock from '@lucide/svelte/icons/clock';
	import Cpu from '@lucide/svelte/icons/cpu';
	import HardDrive from '@lucide/svelte/icons/hard-drive';
	import MemoryStick from '@lucide/svelte/icons/memory-stick';
	import Network from '@lucide/svelte/icons/network';
	import { getOverview, type AvailableOverview } from '#lib/api.ts';
	import AttentionBox from '#lib/components/AttentionBox.svelte';
	import ProblemNotice from '#lib/components/ProblemNotice.svelte';
	import ServiceStatus from '#lib/components/ServiceStatus.svelte';
	import StatusBanner from '#lib/components/StatusBanner.svelte';
	import StatCard from '#lib/components/StatCard.svelte';
	import { formatBytes, formatDuration, formatTime } from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let overview = $state<AvailableOverview>();
	let problem = $state<string>();

	$effect(() =>
		startPolling({
			load: getOverview,
			everyMs: 5_000,
			onResult: (result) => {
				if (result.status === 'available') {
					overview = result;
					problem = undefined;
				} else {
					problem = 'The server is not sending readings right now.';
				}
			},
			onProblem: () => (problem = 'The backend is not responding.')
		})
	);

	const memoryUsed = $derived(
		overview?.memory ? overview.memory.totalBytes - overview.memory.availableBytes : null
	);
</script>

<svelte:head><title>Overview · Qihuahua VM</title></svelte:head>

<header class="mb-4 flex flex-wrap items-baseline justify-between gap-2">
	<h1 class="text-2xl font-semibold">Overview</h1>
	{#if overview}
		<p class="text-sm text-muted">Updated {formatTime(overview.collectedAt)}</p>
	{/if}
</header>

{#if overview && !problem}
	<StatusBanner services={overview.services} />
{/if}
{#if data.session}
	<AttentionBox />
{/if}

{#if problem}
	<ProblemNotice text={overview ? `${problem} Showing the last known values.` : problem} />
{/if}

{#if overview}
	<div class={['grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-5', problem && 'opacity-60']}>
		<StatCard
			label="CPU"
			icon={Cpu}
			value={overview.cpu.usagePercent === null ? null : `${overview.cpu.usagePercent.toFixed(0)}%`}
			percent={overview.cpu.usagePercent}
			detail={[
				overview.cpu.cores && `${overview.cpu.cores} cores`,
				overview.load && `load ${overview.load[0].toFixed(2)}`
			]
				.filter(Boolean)
				.join(' · ')}
		/>
		<StatCard
			label="Memory"
			icon={MemoryStick}
			value={memoryUsed === null ? null : formatBytes(memoryUsed)}
			percent={overview.memory && memoryUsed !== null
				? (memoryUsed / overview.memory.totalBytes) * 100
				: null}
			detail={overview.memory &&
				`of ${formatBytes(overview.memory.totalBytes)} · ${formatBytes(overview.memory.cacheBytes)} file cache`}
		/>
		<StatCard
			label="Disk"
			icon={HardDrive}
			value={overview.disk && formatBytes(overview.disk.usedBytes)}
			percent={overview.disk && (overview.disk.usedBytes / overview.disk.totalBytes) * 100}
			detail={overview.disk &&
				`of ${formatBytes(overview.disk.totalBytes)} · ${formatBytes(overview.disk.availableBytes)} free`}
		/>
		<StatCard
			label="Network"
			icon={Network}
			value={overview.network && `${formatBytes(overview.network.receivedBytesPerSecond)}/s in`}
			detail={overview.network && `${formatBytes(overview.network.sentBytesPerSecond)}/s out`}
		/>
		<StatCard
			label="Uptime"
			icon={Clock}
			value={overview.uptimeSeconds === null ? null : formatDuration(overview.uptimeSeconds)}
			detail="since the server last started"
		/>
	</div>

	<section
		class={['mt-3 rounded-xl border border-line bg-surface', problem && 'opacity-60']}
		aria-labelledby="services"
	>
		<h2 id="services" class="border-b border-line px-4 py-2.5 text-sm text-muted">Services</h2>
		<ul class="divide-y divide-line">
			{#each overview.services as service (service.id)}
				<li class="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
					<div>
						<p>{service.name}</p>
						{#if service.runningSince}
							<p class="text-sm text-muted">since {formatTime(service.runningSince)}</p>
						{/if}
					</div>
					<ServiceStatus state={service.state} />
				</li>
			{/each}
		</ul>
	</section>
{:else if !problem}
	<p class="text-muted">Loading…</p>
{/if}
