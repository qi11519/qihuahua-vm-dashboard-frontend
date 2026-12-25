<script lang="ts">
	import { getDocker, type Container, type Docker } from '#lib/api.ts';
	import ProblemNotice from '#lib/components/ProblemNotice.svelte';
	import ServiceStatus from '#lib/components/ServiceStatus.svelte';
	import {
		formatBytes,
		formatDuration,
		formatPercent,
		formatTime,
		orNoReading
	} from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';

	let docker = $state.raw<Docker>();
	let loadedAt = $state(0);
	let problem = $state(false);

	$effect(() =>
		startPolling({
			load: getDocker,
			everyMs: 10_000,
			onResult: (result) => {
				docker = result;
				loadedAt = Date.now();
				problem = false;
			},
			onProblem: () => (problem = true)
		})
	);

	/** The VM looks once a minute, so this means it stopped looking. */
	const OLD_AFTER_MS = 5 * 60_000;
	const details = $derived(docker?.details);
	const old = $derived(details && loadedAt - Date.parse(details.checkedAt) > OLD_AFTER_MS);
	const age = (time: string) => formatDuration(Math.max(0, loadedAt - Date.parse(time)) / 1000);

	function facts({ runningSince, stoppedAt, ...container }: Container) {
		return [
			runningSince
				? { label: 'Running for', value: age(runningSince) }
				: { label: 'Stopped', value: stoppedAt ? formatTime(stoppedAt) : 'Unknown' },
			{ label: 'Memory', value: orNoReading(container.memoryBytes, formatBytes) },
			{ label: 'CPU', value: orNoReading(container.cpuPercent, formatPercent) },
			{
				label: 'Restarted by itself',
				value: container.restarts === 0 ? 'Never' : `${container.restarts}×`
			},
			{
				label: 'Version built',
				value: container.builtAt ? formatTime(container.builtAt) : 'Unknown'
			}
		];
	}
</script>

<svelte:head><title>Docker · Qihuahua VM</title></svelte:head>

<header class="mb-4">
	<div class="flex flex-wrap items-center gap-3">
		<h1 class="text-2xl font-semibold">Docker</h1>
		{#if docker}<ServiceStatus state={docker.service?.state ?? 'unknown'} />{/if}
	</div>
	<p class="mt-1 text-sm text-muted">
		Docker{details ? ` ${details.version}` : ''} runs apps in containers, separate from the rest of the
		VM. Only you can see this.
	</p>
</header>

{#if problem}
	<ProblemNotice text="The backend is not responding." />
{/if}

{#if details}
	{#if old}
		<ProblemNotice
			text="The VM last checked the containers {formatTime(
				details.checkedAt
			)}, so this may be out of date."
			retrying={false}
		/>
	{/if}
	<ul class={['space-y-3', (problem || old) && 'opacity-60']}>
		{#each details.containers as container (container.name)}
			<li class="rounded-xl border border-line bg-surface">
				<div
					class="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5"
				>
					<div class="min-w-0">
						<h2 class="font-semibold wrap-anywhere">{container.name}</h2>
						<p class="text-sm wrap-anywhere text-muted">{container.image}</p>
					</div>
					<ServiceStatus state={container.state} />
				</div>
				<dl
					class="grid grid-cols-2 gap-x-6 gap-y-3 px-4 py-3 text-sm sm:grid-cols-3 xl:grid-cols-5"
				>
					{#each facts(container) as { label, value } (label)}
						<div>
							<dt class="text-muted">{label}</dt>
							<dd class="mt-0.5">{value}</dd>
						</div>
					{/each}
				</dl>
			</li>
		{:else}
			<li class="rounded-xl border border-line bg-surface px-4 py-3 text-muted">No containers</li>
		{/each}
	</ul>
	<p class="mt-3 text-sm text-muted">Checked {formatTime(details.checkedAt)}, once a minute.</p>
{:else if docker}
	<p class="rounded-xl border border-line bg-surface px-4 py-3 text-muted">
		{docker.service
			? 'The VM does not share container details yet. Run setup-docker-status.bat once.'
			: 'The server is not sending readings right now.'}
	</p>
{:else if !problem}
	<p class="text-muted">Loading…</p>
{/if}
