<script lang="ts">
	import { tick } from 'svelte';
	import ArchiveRestore from '@lucide/svelte/icons/archive-restore';
	import {
		ApiError,
		getControlStatus,
		getWorldBackups,
		restoreWorld,
		type GameServer,
		type WorldBackup
	} from '#lib/api.ts';
	import PlayersWarning from '#lib/components/PlayersWarning.svelte';
	import ProblemNotice from '#lib/components/ProblemNotice.svelte';
	import { formatBytes, formatDuration, formatTime } from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';
	import { toast } from '#lib/toast.svelte.ts';

	let { server }: { server: GameServer } = $props();

	const FEW = 5;
	const WORD = 'RESTORE';

	let backups = $state.raw<WorldBackup[] | null>();
	let loadedAt = $state(0);
	let problem = $state(false);
	let showAll = $state(false);
	/** False on a development backend, which never controls the real game. */
	let enabled = $state(false);
	let busy = $state(false);
	let chosen = $state.raw<WorldBackup>();
	let typed = $state('');
	let sending = $state(false);
	let dialog = $state<HTMLDialogElement>();

	$effect(() => {
		const id = server.id;
		return startPolling({
			load: async () => ({ ...(await getWorldBackups(id)), status: await getControlStatus(id) }),
			everyMs: 5_000,
			onResult: (result) => {
				backups = result.backups;
				enabled = result.status.enabled;
				busy = result.status.running !== null;
				loadedAt = Date.now();
				problem = false;
			},
			onProblem: () => (problem = true)
		});
	});

	const age = ({ savedAt }: WorldBackup) =>
		formatDuration(Math.max(0, loadedAt - Date.parse(savedAt)) / 1000);

	async function ask(backup: WorldBackup) {
		typed = '';
		chosen = backup;
		await tick();
		dialog?.showModal();
	}

	async function restore(event: SubmitEvent) {
		event.preventDefault();
		if (!chosen || typed !== WORD) return;
		sending = true;
		try {
			await restoreWorld(server.id, chosen.id, typed);
			busy = true;
			toast.show('Restoring the world…');
		} catch (error) {
			const status = error instanceof ApiError ? error.status : undefined;
			if (status === 409) toast.show('Another action was still running.', 'problem');
			else if (status === 404) toast.show('This backup no longer exists.', 'problem');
			else toast.show('Could not send the request. Try again.', 'problem');
		} finally {
			sending = false;
			dialog?.close();
		}
	}

	const button =
		'flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm hover:bg-line disabled:cursor-not-allowed disabled:opacity-40';
</script>

<section class="mt-6" aria-labelledby="world-backups">
	<h2 id="world-backups" class="text-lg font-semibold">World backups</h2>
	<p class="mt-1 mb-3 text-sm text-muted">
		Made every 6 hours and before every stop or restart, and kept for 7 days. Only you can see this.
	</p>
	{#if problem}
		<ProblemNotice text="Could not load the backups." />
	{/if}
	{#if backups !== undefined}
		<div class={['rounded-xl border border-line bg-surface', problem && 'opacity-60']}>
			{#if backups === null}
				<p class="px-4 py-2 text-muted">Unavailable</p>
			{:else if backups.length === 0}
				<p class="px-4 py-2 text-muted">No backups listed</p>
			{:else}
				<ul class="divide-y divide-line">
					{#each showAll ? backups : backups.slice(0, FEW) as backup (backup.id)}
						<li class="flex items-center justify-between gap-3 px-4 py-2">
							<div class="min-w-0">
								<p>{formatTime(backup.savedAt)}</p>
								<p class="text-sm text-muted">
									{age(backup)} ago · {formatBytes(backup.sizeBytes)}
								</p>
							</div>
							{#if enabled}
								<button
									class={button}
									disabled={busy || problem}
									aria-label="Restore the backup from {formatTime(backup.savedAt)}"
									onclick={() => ask(backup)}
								>
									<ArchiveRestore size={16} /> Restore
								</button>
							{/if}
						</li>
					{/each}
				</ul>
				{#if backups.length > FEW}
					<button
						onclick={() => (showAll = !showAll)}
						class="w-full cursor-pointer border-t border-line px-4 py-2 text-sm text-muted hover:text-ink"
					>
						{showAll ? 'Show fewer' : `Show all ${backups.length}`}
					</button>
				{/if}
			{/if}
		</div>
	{/if}
</section>

<dialog
	bind:this={dialog}
	aria-labelledby="ask-restore"
	class="m-auto w-full max-w-md rounded-xl border border-line bg-surface p-6 text-ink backdrop:bg-black/60"
	onclose={() => (chosen = undefined)}
>
	{#if chosen}
		<form onsubmit={restore}>
			<h2 id="ask-restore" class="text-lg font-semibold">
				Go back to {formatTime(chosen.savedAt)}?
			</h2>
			<PlayersWarning players={server.players} />
			<p class="mt-2 text-sm">
				Everything built in {server.name} in the {age(chosen)} since then will be gone.
			</p>
			<p class="mt-2 text-sm text-muted">
				The current world is backed up first, so you can go back to it from this list. If the older
				world does not load, the current one is put back.
			</p>
			<label class="mt-4 block text-sm">
				Type {WORD} to confirm
				<input
					bind:value={typed}
					autocomplete="off"
					autocapitalize="characters"
					spellcheck="false"
					class="mt-1 block w-full rounded-lg border border-line bg-page px-3 py-2"
				/>
			</label>
			<div class="mt-6 flex justify-end gap-3">
				<button type="button" class={button} onclick={() => dialog?.close()}>Cancel</button>
				<button
					class="cursor-pointer rounded-lg bg-accent px-4 py-2 text-sm font-medium text-page disabled:cursor-not-allowed disabled:opacity-40"
					disabled={sending || typed !== WORD}
				>
					Restore
				</button>
			</div>
		</form>
	{/if}
</dialog>
