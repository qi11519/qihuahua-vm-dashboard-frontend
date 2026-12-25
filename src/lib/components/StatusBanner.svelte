<script lang="ts">
	import { resolve } from '$app/paths';
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import CircleHelp from '@lucide/svelte/icons/circle-question-mark';
	import CircleX from '@lucide/svelte/icons/circle-x';
	import Wrench from '@lucide/svelte/icons/wrench';
	import { getGameServers, type GameServers, type Service } from '#lib/api.ts';
	import { playersOnline } from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';
	import { describeStatus } from '#lib/status.ts';

	let { services }: { services: Service[] } = $props();

	let games = $state.raw<GameServers>();

	$effect(() =>
		startPolling({
			load: getGameServers,
			everyMs: 5_000,
			onResult: (result) => (games = result),
			onProblem: () => (games = { status: 'unavailable' })
		})
	);

	const looks = {
		good: { icon: CircleCheck, color: 'text-good', border: 'border-good' },
		busy: { icon: Wrench, color: 'text-warning', border: 'border-warning' },
		down: { icon: CircleX, color: 'text-critical', border: 'border-critical' },
		unknown: { icon: CircleHelp, color: 'text-muted', border: 'border-line' }
	};
	const status = $derived(games && describeStatus(services, games));
	const look = $derived(looks[status?.level ?? 'unknown']);
	const playable = $derived(
		games?.status === 'available' ? games.servers.filter(({ state }) => state === 'running') : []
	);
</script>

{#if status}
	<section
		aria-label="Status"
		class={[
			'mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-xl border bg-surface px-4 py-3',
			look.border
		]}
	>
		<p role="status" class="flex items-center gap-2 font-semibold">
			<span class={['shrink-0', look.color]}><look.icon size={18} /></span>
			{status.text}
		</p>
		{#each playable as { id, name, players } (id)}
			<a
				href={resolve('/(dashboard)/game-servers/[id]', { id })}
				class="text-sm text-muted hover:text-ink hover:underline"
			>
				{name}: {playersOnline(players)}
			</a>
		{/each}
	</section>
{/if}
