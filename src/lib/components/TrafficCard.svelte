<script lang="ts">
	import ArrowLeftRight from '@lucide/svelte/icons/arrow-left-right';
	import { getAdminOverview, type Traffic } from '#lib/api.ts';
	import ProblemNotice from '#lib/components/ProblemNotice.svelte';
	import StatCard from '#lib/components/StatCard.svelte';
	import { formatDay, formatPlanGigabytes } from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';

	let traffic = $state.raw<Traffic | null>();
	let problem = $state(false);

	$effect(() =>
		startPolling({
			load: getAdminOverview,
			everyMs: 60_000,
			onResult: (result) => {
				traffic = result.traffic;
				problem = false;
			},
			onProblem: () => (problem = true)
		})
	);

	const usedBytes = $derived(traffic ? traffic.receivedBytes + traffic.sentBytes : 0);
</script>

{#if problem}
	<ProblemNotice text="Could not load the traffic." />
{/if}
{#if traffic !== undefined}
	<StatCard
		label="Traffic this month"
		icon={ArrowLeftRight}
		value={traffic && formatPlanGigabytes(usedBytes)}
		percent={traffic && (usedBytes / traffic.limitBytes) * 100}
		detail={traffic &&
			`of ${formatPlanGigabytes(traffic.limitBytes)} · ${formatPlanGigabytes(traffic.receivedBytes)} in · ${formatPlanGigabytes(traffic.sentBytes)} out · counted since ${formatDay(Date.parse(traffic.countedSince))}`}
	/>
{/if}
