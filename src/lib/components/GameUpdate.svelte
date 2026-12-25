<script lang="ts">
	import { tick } from 'svelte';
	import CircleArrowUp from '@lucide/svelte/icons/circle-arrow-up';
	import {
		ApiError,
		getControlStatus,
		getGameVersion,
		updateGame,
		type GameServer,
		type GameVersion
	} from '#lib/api.ts';
	import PlayersWarning from '#lib/components/PlayersWarning.svelte';
	import { formatDay, formatTime } from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';
	import { toast } from '#lib/toast.svelte.ts';

	let { server }: { server: GameServer } = $props();

	const WORD = 'UPDATE';

	let version = $state.raw<GameVersion | null>(null);
	/** False on a development backend, which never controls the real game. */
	let enabled = $state(false);
	let busy = $state(false);
	let updating = $state(false);
	let asking = $state(false);
	let typed = $state('');
	let sending = $state(false);
	let dialog = $state<HTMLDialogElement>();

	$effect(() => {
		const id = server.id;
		return startPolling({
			load: () => Promise.all([getGameVersion(id), getControlStatus(id)]),
			everyMs: 5_000,
			onResult: ([nextVersion, status]) => {
				version = nextVersion;
				enabled = status.enabled;
				busy = status.running !== null;
				updating = status.running?.action === 'update';
			},
			// The page already says when the backend does not respond.
			onProblem: () => undefined
		});
	});

	async function ask() {
		typed = '';
		asking = true;
		await tick();
		dialog?.showModal();
	}

	async function update(event: SubmitEvent) {
		event.preventDefault();
		if (typed !== WORD) return;
		sending = true;
		try {
			await updateGame(server.id, typed);
			busy = updating = true;
		} catch (error) {
			const status = error instanceof ApiError ? error.status : undefined;
			if (status === 409) toast.show('Another action was still running.', 'problem');
			else if (status === 404) toast.show('There is no update to install.', 'problem');
			else toast.show('Could not send the request. Try again.', 'problem');
		} finally {
			sending = false;
			dialog?.close();
		}
	}

	const day = (time: string | null) => (time ? formatDay(Date.parse(time)) : 'an unknown date');
	const button =
		'flex cursor-pointer items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm hover:bg-line disabled:cursor-not-allowed disabled:opacity-40';
</script>

{#if version}
	<section
		class={[
			'mb-4 rounded-xl border bg-surface p-4',
			version.updateAvailable ? 'border-warning' : 'border-line'
		]}
		aria-labelledby="game-update"
	>
		<h2 id="game-update" class="text-sm text-muted">Game version · only you can see this</h2>
		<div class="mt-3 flex flex-wrap items-center justify-between gap-3">
			<div>
				<p class={['font-semibold', version.updateAvailable && 'text-warning']}>
					{#if version.updateAvailable}
						A new version is out
					{:else if version.updateAvailable === null}
						Unknown: Steam was not checked recently
					{:else}
						Up to date
					{/if}
				</p>
				<p class="text-sm text-muted">
					Installed {day(version.installedAt)} · newest released {day(version.releasedAt)} · checked
					{formatTime(version.checkedAt)}
				</p>
			</div>
			{#if version.updateAvailable && enabled}
				<button class={button} disabled={busy || server.state !== 'running'} onclick={ask}>
					<CircleArrowUp size={16} /> Update game
				</button>
			{/if}
		</div>
		{#if updating}
			<p role="status" class="mt-3 text-sm">
				Updating. The new version is downloaded first, and people can play until it is ready…
			</p>
		{:else if version.updateAvailable && enabled && server.state !== 'running'}
			<p class="mt-3 text-sm text-muted">Start the game first, so the update can be checked.</p>
		{/if}
	</section>
{/if}

<dialog
	bind:this={dialog}
	aria-labelledby="ask-update"
	class="m-auto w-full max-w-md rounded-xl border border-line bg-surface p-6 text-ink backdrop:bg-black/60"
	onclose={() => (asking = false)}
>
	{#if asking}
		<form onsubmit={update}>
			<h2 id="ask-update" class="text-lg font-semibold">Update {server.name}?</h2>
			<PlayersWarning players={server.players} />
			<p class="mt-2 text-sm">
				Friends can only join with the same version. Check that Steam has updated the game for you
				too.
			</p>
			<p class="mt-2 text-sm text-muted">
				The new version is downloaded while people play. Then the world is backed up and the game
				restarts, which takes a few minutes. If the new version does not load, the old one and the
				world are put back.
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
					Update
				</button>
			</div>
		</form>
	{/if}
</dialog>
