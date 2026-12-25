<script lang="ts">
	import { getOutages, type Outage, type OutageHistory, type OutageTarget } from '#lib/api.ts';
	import ArchiveRestore from '@lucide/svelte/icons/archive-restore';
	import CircleHelp from '@lucide/svelte/icons/circle-question-mark';
	import CircleX from '@lucide/svelte/icons/circle-x';
	import Hand from '@lucide/svelte/icons/hand';
	import Power from '@lucide/svelte/icons/power';
	import Rocket from '@lucide/svelte/icons/rocket';
	import Wrench from '@lucide/svelte/icons/wrench';
	import ProblemNotice from '#lib/components/ProblemNotice.svelte';
	import Timeline from '#lib/components/Timeline.svelte';
	import { formatShortDuration, formatTime } from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';

	let history = $state.raw<OutageHistory>();
	let problem = $state(false);
	let selected = $state<OutageTarget | 'all'>('all');
	let loadedAt = $state(0);

	$effect(() =>
		startPolling({
			load: getOutages,
			everyMs: 15_000,
			onResult: (result) => {
				history = result;
				loadedAt = Date.now();
				problem = false;
			},
			onProblem: () => (problem = true)
		})
	);

	const targets: { id: OutageTarget; name: string }[] = [
		{ id: 'vm', name: 'VM' },
		{ id: 'website', name: 'Website' },
		{ id: 'backend', name: 'Backend' },
		{ id: 'corekeeper', name: 'Core Keeper' }
	];
	const tabs = [{ id: 'all' as const, name: 'All' }, ...targets];
	const names = Object.fromEntries(targets.map(({ id, name }) => [id, name]));

	const causes = {
		maintenance: 'Planned maintenance',
		updates: 'Ubuntu software update',
		release: 'New version released',
		crash: 'Stopped unexpectedly',
		reboot: 'VM was off or rebooted',
		steam: 'Nobody could join: Steam login failed',
		closed: 'Nobody could join: the game had closed',
		vm: 'VM was off or rebooted',
		admin: 'Stopped from this dashboard',
		restore: 'World restored from a backup',
		unknown: 'Unknown'
	};

	const looks = {
		maintenance: { icon: Wrench, color: 'text-good' },
		updates: { icon: Wrench, color: 'text-warning' },
		release: { icon: Rocket, color: 'text-good' },
		crash: { icon: CircleX, color: 'text-critical' },
		reboot: { icon: Power, color: 'text-warning' },
		steam: { icon: CircleX, color: 'text-critical' },
		closed: { icon: CircleX, color: 'text-critical' },
		vm: { icon: Power, color: 'text-muted' },
		admin: { icon: Hand, color: 'text-good' },
		restore: { icon: ArchiveRestore, color: 'text-good' },
		unknown: { icon: CircleHelp, color: 'text-warning' }
	};

	const MONTH_MS = 30 * 86_400_000;
	const downSeconds = (startedAt: string, endedAt: string | null) =>
		((endedAt ? Date.parse(endedAt) : loadedAt) - Date.parse(startedAt)) / 1000;

	const rows = $derived(
		(history?.outages ?? []).filter((item) => selected === 'all' || item.target === selected)
	);
	const downNow = $derived(
		(history?.outages ?? []).filter((item) => !item.endedAt).map((item) => item.target)
	);
	const summary = $derived.by(() => {
		const recent = rows.filter((item) => Date.parse(item.startedAt) >= loadedAt - MONTH_MS);
		if (recent.length === 0) return 'No stops in 30 days';
		const count = `${recent.length} ${recent.length === 1 ? 'stop' : 'stops'} in 30 days`;
		// Stops overlap across services, so a total time only makes sense for one of them.
		if (selected === 'all') return count;
		const seconds = recent.reduce(
			(sum, { startedAt, endedAt }) => sum + downSeconds(startedAt, endedAt),
			0
		);
		return `${count} · down for ${formatShortDuration(seconds)}`;
	});
</script>

<svelte:head><title>History · Qihuahua VM</title></svelte:head>

<header class="mb-4">
	<h1 class="text-2xl font-semibold">History</h1>
	<p class="mt-1 text-sm text-muted">
		Restarts and downtime over the past 90 days.
		{#if history?.recordedSince}Recorded since {formatTime(history.recordedSince)}.{/if}
	</p>
</header>

{#if problem}
	<ProblemNotice text="The backend is not responding." />
{/if}

{#if history}
	<section
		class={['rounded-xl border border-line bg-surface', problem && 'opacity-60']}
		aria-label="Stops"
	>
		<div
			role="group"
			aria-label="Show stops for"
			class="flex overflow-x-auto border-b border-line px-1 sm:px-2"
		>
			{#each tabs as { id, name } (id)}
				<button
					aria-pressed={selected === id}
					onclick={() => (selected = id)}
					class="shrink-0 cursor-pointer border-b-2 border-transparent px-2 py-2.5 text-sm text-muted hover:text-ink aria-pressed:border-accent aria-pressed:text-ink sm:px-4"
				>
					{name}
					{#if id !== 'all' && downNow.includes(id)}
						<span class="text-critical">· down</span>
					{/if}
				</button>
			{/each}
		</div>
		<p class="border-b border-line px-4 py-2 text-sm text-muted">{summary}</p>
		{#if rows.length === 0}
			<p class="px-4 py-2.5 text-muted">Nothing recorded.</p>
		{:else}
			<Timeline
				items={rows}
				point={({ target, startedAt, endedAt, cause }: Outage) => ({
					id: target + startedAt,
					at: startedAt,
					...(endedAt ? looks[cause] : { icon: CircleX, color: 'text-critical' })
				})}
			>
				{#snippet children({ target, startedAt, endedAt, cause }: Outage)}
					<p>
						{names[target]}
						<span class={endedAt ? 'text-muted' : 'text-critical'}>
							· {endedAt ? 'down for' : 'down now,'}
							{formatShortDuration(downSeconds(startedAt, endedAt))}
						</span>
					</p>
					<p class="text-muted">
						{target === 'vm' && cause === 'admin'
							? 'Rebooted from this dashboard'
							: causes[cause]}{endedAt ? ` · back at ${formatTime(endedAt)}` : ''}
					</p>
				{/snippet}
			</Timeline>
		{/if}
	</section>
	<p class="mt-4 text-sm text-muted">
		Backend and VM times can be about 10 seconds off. While the VM is off, everything on it is down
		too.
	</p>
{:else if !problem}
	<p class="text-muted">Loading…</p>
{/if}
