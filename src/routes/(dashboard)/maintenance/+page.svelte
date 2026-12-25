<script lang="ts">
	import { getAdminOverview, type AdminOverview } from '#lib/api.ts';
	import AnnouncementCard from '#lib/components/AnnouncementCard.svelte';
	import BackupsCard from '#lib/components/BackupsCard.svelte';
	import ProblemNotice from '#lib/components/ProblemNotice.svelte';
	import RebootVm from '#lib/components/RebootVm.svelte';
	import UpdatesCard from '#lib/components/UpdatesCard.svelte';
	import { startPolling } from '#lib/polling.ts';

	let overview = $state.raw<AdminOverview>();
	let problem = $state(false);

	$effect(() =>
		startPolling({
			load: getAdminOverview,
			everyMs: 30_000,
			onResult: (result) => {
				overview = result;
				problem = false;
			},
			onProblem: () => (problem = true)
		})
	);
</script>

<svelte:head><title>Maintenance · Qihuahua VM</title></svelte:head>

<header class="mb-4">
	<h1 class="text-2xl font-semibold">Maintenance</h1>
	<p class="mt-1 text-sm text-muted">Announcements, and updates, reboots and backups of the VM.</p>
</header>

{#if problem}
	<ProblemNotice text="The backend is not responding." />
{/if}

<div class="mb-3"><AnnouncementCard /></div>

{#if overview}
	<div class="grid gap-3 xl:grid-cols-2">
		<UpdatesCard updates={overview.updates} />
		<RebootVm needed={overview.updates?.rebootRequired ?? null} />
		<div class="xl:col-span-2"><BackupsCard backups={overview.backups} /></div>
	</div>
{:else if !problem}
	<p class="text-muted">Loading…</p>
{/if}
