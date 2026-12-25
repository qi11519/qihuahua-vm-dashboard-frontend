<script lang="ts">
	import { resolve } from '$app/paths';
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import CircleHelp from '@lucide/svelte/icons/circle-question-mark';
	import CircleX from '@lucide/svelte/icons/circle-x';
	import Wrench from '@lucide/svelte/icons/wrench';
	import { getGameServers, type GameServer, type GameServers, type Service } from '#lib/api.ts';
	import { playersOnline } from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';
	import { describeStatus, gamesOn } from '#lib/status.ts';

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
	const live = $derived(games?.status === 'available' ? gamesOn(games.servers) : undefined);

	function describeGame({ state, players }: GameServer): string {
		if (state === 'running') return playersOnline(players);
		if (state === 'not-joinable') return 'Nobody can join right now';
		return state === 'changing' ? 'Starting or stopping' : 'Status unknown';
	}
</script>

{#if status}
	<section aria-label="Status" class={['mb-3 rounded-xl border bg-surface px-4 py-3', look.border]}>
		<p role="status" class="flex items-center gap-2 font-semibold">
			<span class={['shrink-0', look.color]}><look.icon size={18} /></span>
			{status.text}
		</p>
		<!-- Lines up with the text above, after its icon. -->
		<div class="mt-1 pl-[26px] text-sm text-muted">
			{#if !live}
				<p>Game server status unavailable</p>
			{:else}
				{#each live as game (game.id)}
					<p>
						Now playing:
						<a
							href={resolve('/(dashboard)/game-servers/[id]', { id: game.id })}
							class="text-ink hover:underline"
						>
							{game.name}
						</a>
						· {describeGame(game)}
					</p>
				{:else}
					<p>No game server is running right now</p>
				{/each}
			{/if}
		</div>
	</section>
{/if}
