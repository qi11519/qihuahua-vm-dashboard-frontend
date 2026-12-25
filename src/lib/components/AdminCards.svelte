<script lang="ts">
	import ArrowLeftRight from '@lucide/svelte/icons/arrow-left-right';
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import CircleHelp from '@lucide/svelte/icons/circle-question-mark';
	import CircleX from '@lucide/svelte/icons/circle-x';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import { getAdminOverview, type AdminOverview } from '#lib/api.ts';
	import MaintenanceCard from '#lib/components/MaintenanceCard.svelte';
	import ProblemNotice from '#lib/components/ProblemNotice.svelte';
	import ResourceTable from '#lib/components/ResourceTable.svelte';
	import StatCard from '#lib/components/StatCard.svelte';
	import { formatBytes, formatDay, formatPlanGigabytes, formatTime } from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';

	let overview = $state.raw<AdminOverview>();
	let problem = $state(false);

	$effect(() =>
		startPolling({
			load: getAdminOverview,
			everyMs: 60_000,
			onResult: (result) => {
				overview = result;
				problem = false;
			},
			onProblem: () => (problem = true)
		})
	);

	const WARN_AT_PERCENT = 80;

	const traffic = $derived(overview?.traffic);
	const usedBytes = $derived(traffic ? traffic.receivedBytes + traffic.sentBytes : 0);
	const usedPercent = $derived(traffic ? (usedBytes / traffic.limitBytes) * 100 : null);

	const looks = {
		ok: { label: 'OK', icon: CircleCheck, color: 'text-good' },
		late: { label: 'Late', icon: TriangleAlert, color: 'text-warning' },
		failed: { label: 'Last try failed', icon: CircleX, color: 'text-critical' },
		none: { label: 'No backup yet', icon: TriangleAlert, color: 'text-warning' },
		unknown: { label: 'Unknown', icon: CircleHelp, color: 'text-muted' }
	};
	const backupRows = $derived(
		overview?.backups?.map((backup) => ({ ...backup, look: looks[backup.state] }))
	);
</script>

<section class="mt-8" aria-labelledby="admin-only">
	<h2 id="admin-only" class="text-lg font-semibold">Admin</h2>
	<p class="mt-1 mb-4 text-sm text-muted">Only you can see this.</p>

	{#if problem}
		<ProblemNotice text="Could not load backups and traffic." />
	{/if}
	{#if usedPercent !== null && usedPercent >= WARN_AT_PERCENT}
		<ProblemNotice
			text="{usedPercent.toFixed(0)}% of this month's traffic is used."
			retrying={false}
		/>
	{/if}

	{#if overview}
		<div class={['grid gap-4 xl:grid-cols-2', problem && 'opacity-60']}>
			<StatCard
				label="Traffic this month"
				icon={ArrowLeftRight}
				value={traffic ? formatPlanGigabytes(usedBytes) : null}
				percent={usedPercent}
				detail={traffic &&
					`of ${formatPlanGigabytes(traffic.limitBytes)} · ${formatPlanGigabytes(traffic.receivedBytes)} in · ${formatPlanGigabytes(traffic.sentBytes)} out · counted since ${formatDay(Date.parse(traffic.countedSince))}`}
			/>
			<section class="rounded-xl border border-line bg-surface" aria-labelledby="backups">
				<h3 id="backups" class="border-b border-line px-5 py-4 text-sm text-muted">Backups</h3>
				{#if backupRows}
					<ul class="divide-y divide-line">
						{#each backupRows as { id, name, savedAt, sizeBytes, look } (id)}
							<li class="flex flex-wrap items-center justify-between gap-2 px-5 py-4">
								<div>
									<p>{name}</p>
									{#if savedAt}
										<p class="text-sm text-muted">
											last saved {formatTime(savedAt)}{sizeBytes === null
												? ''
												: ` · ${formatBytes(sizeBytes)}`}
										</p>
									{/if}
								</div>
								<span class="flex items-center gap-2 text-sm">
									<span class={look.color}><look.icon size={16} /></span>
									{look.label}
								</span>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="px-5 py-4 text-muted">Unavailable</p>
				{/if}
			</section>
			<MaintenanceCard updates={overview.updates} />
		</div>
	{:else if !problem}
		<p class="text-muted">Loading…</p>
	{/if}
	<ResourceTable />
</section>
