<script lang="ts">
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import CircleHelp from '@lucide/svelte/icons/circle-question-mark';
	import CircleX from '@lucide/svelte/icons/circle-x';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import type { Backup } from '#lib/api.ts';
	import { formatBytes, formatTime } from '#lib/format.ts';

	let { backups }: { backups: Backup[] | null } = $props();

	const looks = {
		ok: { label: 'OK', icon: CircleCheck, color: 'text-good' },
		late: { label: 'Late', icon: TriangleAlert, color: 'text-warning' },
		failed: { label: 'Last try failed', icon: CircleX, color: 'text-critical' },
		none: { label: 'No backup yet', icon: TriangleAlert, color: 'text-warning' },
		unknown: { label: 'Unknown', icon: CircleHelp, color: 'text-muted' }
	};
	const backupRows = $derived(backups?.map((backup) => ({ ...backup, look: looks[backup.state] })));
</script>

<section class="rounded-xl border border-line bg-surface" aria-labelledby="backups">
	<h2 id="backups" class="border-b border-line px-4 py-2.5 text-sm text-muted">Backups</h2>
	{#if backupRows}
		<ul class="divide-y divide-line">
			{#each backupRows as { id, name, savedAt, sizeBytes, look } (id)}
				<li class="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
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
		<p class="px-4 py-2.5 text-muted">Unavailable</p>
	{/if}
</section>
