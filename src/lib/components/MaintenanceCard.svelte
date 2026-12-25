<script lang="ts">
	import type { Updates } from '#lib/api.ts';
	import { formatTime } from '#lib/format.ts';

	let { updates }: { updates: Updates | null } = $props();

	const outcomes = {
		done: 'updates installed',
		postponed: 'postponed, someone was playing',
		'backup-failed': 'nothing installed, the world backup failed',
		'game-failed': 'Core Keeper did not start again. Start it from its page',
		failed: 'the update failed'
	};
	const waiting = $derived(
		updates?.waiting === 0
			? 'Up to date'
			: `${updates?.waiting} ${updates?.waiting === 1 ? 'update' : 'updates'} waiting for 6:00am`
	);
</script>

<section class="rounded-xl border border-line bg-surface p-5" aria-labelledby="updates">
	<h3 id="updates" class="text-sm text-muted">Ubuntu updates</h3>
	{#if !updates}
		<p class="mt-3 text-xl text-muted">Unavailable</p>
	{:else}
		{#if updates.waiting === null}
			<p class="mt-3 text-xl text-warning">Not checked recently</p>
		{:else}
			<p class="mt-3 text-xl font-semibold">{waiting}</p>
		{/if}
		{#if updates.rebootRequired}
			<p class="mt-2 text-sm text-warning">The VM needs a reboot to finish an update.</p>
		{/if}
		{#if updates.last}
			<p class="mt-2 text-sm text-muted">
				Last maintenance {formatTime(updates.last.startedAt)}: {outcomes[updates.last.outcome]}
			</p>
		{/if}
		<p class="mt-2 text-sm text-muted">Checked {formatTime(updates.checkedAt)}</p>
	{/if}
</section>
