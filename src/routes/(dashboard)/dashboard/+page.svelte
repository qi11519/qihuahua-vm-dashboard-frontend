<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Clock from '@lucide/svelte/icons/clock';
	import Cpu from '@lucide/svelte/icons/cpu';
	import HardDrive from '@lucide/svelte/icons/hard-drive';
	import MemoryStick from '@lucide/svelte/icons/memory-stick';
	import Network from '@lucide/svelte/icons/network';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import { ApiError, getOverview, type AvailableOverview } from '#lib/api.ts';
	import ServiceStatus from '#lib/components/ServiceStatus.svelte';
	import StatCard from '#lib/components/StatCard.svelte';
	import { formatBytes, formatDuration, formatTime } from '#lib/format.ts';

	const REFRESH_MS = 5_000;

	let overview = $state<AvailableOverview>();
	let problem = $state<string>();

	$effect(() => {
		let timer: ReturnType<typeof setTimeout> | undefined;
		let active = true;

		async function refresh() {
			try {
				const result = await getOverview();
				if (!active) return;
				if (result.status === 'available') {
					overview = result;
					problem = undefined;
				} else {
					problem = 'The server is not sending readings right now.';
				}
			} catch (error) {
				if (!active) return;
				if (error instanceof ApiError && error.status === 401) {
					await goto(resolve('/login'));
					return;
				}
				problem = 'The backend is not responding.';
			}
			timer = setTimeout(() => void refresh(), REFRESH_MS);
		}

		void refresh();
		return () => {
			active = false;
			clearTimeout(timer);
		};
	});

	const memoryUsed = $derived(
		overview?.memory ? overview.memory.totalBytes - overview.memory.availableBytes : null
	);
</script>

<svelte:head><title>Overview · Qihuahua VM</title></svelte:head>

<header class="mb-6 flex flex-wrap items-baseline justify-between gap-2">
	<h1 class="text-2xl font-semibold">Overview</h1>
	{#if overview}
		<p class="text-sm text-muted">Updated {formatTime(overview.collectedAt)}</p>
	{/if}
</header>

{#if problem}
	<p role="alert" class="mb-6 flex gap-2 rounded-xl border border-line bg-surface p-4 text-sm">
		<span class="text-warning"><TriangleAlert size={18} /></span>
		{problem}
		{overview ? 'Showing the last known values.' : ''} Trying again automatically.
	</p>
{/if}

{#if overview}
	<div class={['grid gap-4 sm:grid-cols-2 xl:grid-cols-3', problem && 'opacity-60']}>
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
		class={['mt-6 rounded-xl border border-line bg-surface', problem && 'opacity-60']}
		aria-labelledby="services"
	>
		<h2 id="services" class="border-b border-line px-5 py-4 text-sm text-muted">Services</h2>
		<ul class="divide-y divide-line">
			{#each overview.services as service (service.id)}
				<li class="flex flex-wrap items-center justify-between gap-2 px-5 py-4">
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
