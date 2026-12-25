<script lang="ts">
	import Archive from '@lucide/svelte/icons/archive';
	import Clock from '@lucide/svelte/icons/clock';
	import HardDrive from '@lucide/svelte/icons/hard-drive';
	import Plug from '@lucide/svelte/icons/plug';
	import { getDatabase, type Database } from '#lib/api.ts';
	import ProblemNotice from '#lib/components/ProblemNotice.svelte';
	import ServiceStatus from '#lib/components/ServiceStatus.svelte';
	import StatCard from '#lib/components/StatCard.svelte';
	import { formatBytes, formatDuration, formatTime } from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';

	let database = $state.raw<Database>();
	let loadedAt = $state(0);
	let problem = $state(false);

	$effect(() =>
		startPolling({
			load: getDatabase,
			everyMs: 30_000,
			onResult: (result) => {
				database = result;
				loadedAt = Date.now();
				problem = false;
			},
			onProblem: () => (problem = true)
		})
	);

	/** What each table is for. A new table shows its name only. */
	const purposes: Record<string, string> = {
		metric_sample: 'VM charts, kept for 7 days',
		game_sample: 'Game server charts, kept for 7 days',
		outage: 'Downtime history, kept for 90 days',
		admin_action: 'Record of admin actions, kept for 14 days',
		auth_event: 'Record of logins, kept for 14 days',
		admin_account: 'Your admin login',
		admin_session: 'Current logins',
		announcement: 'The current announcement',
		backend_heartbeat: 'When the backend was last alive',
		traffic_month: 'Monthly traffic',
		schema_migration: 'Which database updates were installed'
	};
	const backupStates = {
		ok: 'OK',
		late: 'Late',
		failed: 'The last try failed',
		none: 'No backup yet',
		unknown: 'Unknown'
	};
	const age = (time: string) => formatDuration(Math.max(0, loadedAt - Date.parse(time)) / 1000);
	const details = $derived(database?.details);
	const backup = $derived(database?.backup);
</script>

<svelte:head><title>Database · Qihuahua VM</title></svelte:head>

<header class="mb-4">
	<div class="flex flex-wrap items-center gap-3">
		<h1 class="text-2xl font-semibold">Database</h1>
		{#if database}<ServiceStatus state={database.service?.state ?? 'unknown'} />{/if}
	</div>
	<p class="mt-1 text-sm text-muted">
		PostgreSQL{details ? ` ${details.version}` : ''} stores the dashboard's charts, history and login.
		Only you can see this.
	</p>
</header>

{#if problem}
	<ProblemNotice text="Could not read the database." />
{/if}

{#if details}
	<div class={['grid grid-cols-2 gap-3 xl:grid-cols-4', problem && 'opacity-60']}>
		<StatCard
			label="Size"
			icon={HardDrive}
			value={formatBytes(details.sizeBytes)}
			detail="on the VM's disk"
		/>
		<StatCard
			label="Connections"
			icon={Plug}
			value={String(details.connections.used)}
			percent={(details.connections.used / details.connections.limit) * 100}
			detail="of {details.connections.limit} allowed"
		/>
		<StatCard
			label="Running for"
			icon={Clock}
			value={age(details.startedAt)}
			detail="since {formatTime(details.startedAt)}"
		/>
		<StatCard
			label="Last backup"
			icon={Archive}
			value={backup?.savedAt ? `${age(backup.savedAt)} ago` : null}
			detail={backup && backupStates[backup.state]}
		/>
	</div>

	<section
		class={['mt-3 rounded-xl border border-line bg-surface', problem && 'opacity-60']}
		aria-labelledby="tables"
	>
		<h2 id="tables" class="border-b border-line px-4 py-2.5 text-sm text-muted">
			Tables ({details.tables.length})
		</h2>
		<table class="w-full text-left text-sm tabular-nums">
			<thead class="text-muted">
				<tr>
					<th scope="col" class="py-2 pl-4 font-normal">Table</th>
					<th scope="col" class="px-3 py-2 text-right font-normal">Rows</th>
					<th scope="col" class="py-2 pr-4 pl-3 text-right font-normal">Size</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-line border-t border-line">
				{#each details.tables as { name, rows, sizeBytes } (name)}
					<tr>
						<td class="py-1.5 pl-4 wrap-anywhere">
							{name}
							{#if purposes[name]}<p class="text-xs text-muted">{purposes[name]}</p>{/if}
						</td>
						<td class="px-3 py-1.5 text-right">{rows.toLocaleString('en-GB')}</td>
						<td class="py-1.5 pr-4 pl-3 text-right whitespace-nowrap">{formatBytes(sizeBytes)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</section>
{:else if !problem}
	<p class="text-muted">Loading…</p>
{/if}
