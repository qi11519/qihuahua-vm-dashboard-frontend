<script lang="ts">
	import { tick } from 'svelte';
	import Copy from '@lucide/svelte/icons/copy';
	import Play from '@lucide/svelte/icons/play';
	import RotateCw from '@lucide/svelte/icons/rotate-cw';
	import Square from '@lucide/svelte/icons/square';
	import {
		ApiError,
		getControlStatus,
		getGameId,
		getGameServers,
		startGameAction,
		type ControlStatus,
		type GameAction,
		type GameServer
	} from '#lib/api.ts';
	import PlayersWarning from '#lib/components/PlayersWarning.svelte';
	import { startPolling } from '#lib/polling.ts';
	import { gamesOn } from '#lib/status.ts';
	import { toast } from '#lib/toast.svelte.ts';

	let { server }: { server: GameServer } = $props();

	let status = $state.raw<ControlStatus>();
	let asking = $state<GameAction>();
	/** Other games that must stop before this one can start. */
	let others = $state.raw<GameServer[]>([]);
	let typed = $state('');
	let sending = $state(false);
	let dialog = $state<HTMLDialogElement>();
	let gameId = $state<string | null>();
	let loadingId = $state(false);

	const WORD = 'CONFIRM';
	const words = {
		start: { label: 'Start', doing: 'Starting…', done: 'started' },
		stop: { label: 'Stop', doing: 'Backing up the world, then stopping…', done: 'stopped' },
		restart: {
			label: 'Restart',
			doing: 'Backing up the world, then restarting…',
			done: 'restarted'
		},
		restore: {
			label: 'Restore',
			doing: 'Backing up the world, then restoring the older one. This can take a few minutes…',
			done: 'world restored'
		},
		update: {
			label: 'Update',
			doing: 'Downloading the new version, then updating. This can take a while…',
			done: 'updated'
		},
		reboot: { label: 'Reboot', doing: 'Rebooting the VM…', done: 'rebooted' }
	};
	const problems = {
		'backup-failed': 'The world backup failed, so nothing was changed.',
		busy: 'Another action was still running.',
		invalid: 'This backup is missing or damaged, so nothing was changed.',
		undone: 'The restored world did not load, so the world from before is back.',
		'download-failed': 'The new version could not be downloaded, so nothing was changed.',
		'up-to-date': 'The newest version was already installed, so nothing was changed.',
		failed: 'The server did not respond as expected. Check its status.',
		unknown: 'No answer from the server. Check its status.'
	};

	function update(next: ControlStatus) {
		const finished = next.last;
		// Announce only results that arrive while this page is open.
		if (status && finished && finished.finishedAt !== status.last?.finishedAt) {
			if (finished.outcome === 'done') {
				toast.show(`${server.name} ${words[finished.action].done}`);
			} else {
				const undoneUpdate = finished.action === 'update' && finished.outcome === 'undone';
				toast.show(
					undoneUpdate
						? 'The new version did not load, so the old version and world are back.'
						: problems[finished.outcome],
					'problem'
				);
			}
		}
		status = next;
	}

	$effect(() => {
		const id = server.id;
		return startPolling({
			load: () => getControlStatus(id),
			everyMs: 3_000,
			onResult: update,
			// The page already says when the backend does not respond.
			onProblem: () => undefined
		});
	});

	async function ask(action: GameAction) {
		others = [];
		typed = '';
		if (action === 'start') {
			sending = true;
			try {
				const games = await getGameServers();
				if (games.status !== 'available') throw new Error('no readings');
				others = gamesOn(games.servers).filter(({ id }) => id !== server.id);
			} catch {
				toast.show('Could not check which game server is on. Try again.', 'problem');
				return;
			} finally {
				sending = false;
			}
		}
		asking = action;
		// The buttons must exist first, so that Cancel gets the focus.
		await tick();
		dialog?.showModal();
	}

	async function confirm(event: SubmitEvent) {
		event.preventDefault();
		if (!asking || !allowed) return;
		const replace = others.length > 0 && { games: others.map(({ id }) => id), confirm: typed };
		sending = true;
		try {
			update(await startGameAction(server.id, asking, replace || undefined));
		} catch (error) {
			const code = error instanceof ApiError ? error.status : undefined;
			if (code === 409) toast.show(problems.busy, 'problem');
			else if (code === 428) {
				toast.show('Another game server was just switched on or off. Try again.', 'problem');
			} else toast.show('Could not send the request. Try again.', 'problem');
		} finally {
			sending = false;
			dialog?.close();
		}
	}

	async function showGameId() {
		loadingId = true;
		try {
			gameId = await getGameId(server.id);
		} catch {
			toast.show('Could not load the Game ID. Try again.', 'problem');
		} finally {
			loadingId = false;
		}
	}

	async function copyGameId() {
		try {
			await navigator.clipboard.writeText(gameId ?? '');
			toast.show('Game ID copied');
		} catch {
			toast.show('Could not copy. Select the Game ID and copy it yourself.', 'problem');
		}
	}

	const busy = $derived(sending || status?.running != null || server.state === 'changing');
	const allowed = $derived(others.length === 0 || typed === WORD);
	const canStart = $derived(server.state === 'stopped' || server.state === 'failed');
	const canStop = $derived(server.state === 'running' || server.state === 'not-joinable');

	const button =
		'flex cursor-pointer items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm hover:bg-line disabled:cursor-not-allowed disabled:opacity-40';
</script>

{#if status?.enabled}
	<section
		class="mb-4 rounded-xl border border-line bg-surface p-4"
		aria-labelledby="controls-{server.id}"
	>
		<h2 id="controls-{server.id}" class="text-sm text-muted">Controls · only you can see this</h2>
		<div class="mt-4 flex flex-wrap items-center gap-3">
			<button class={button} disabled={busy || !canStart} onclick={() => ask('start')}>
				<Play size={16} /> Start
			</button>
			<button class={button} disabled={busy || !canStop} onclick={() => ask('restart')}>
				<RotateCw size={16} /> Restart
			</button>
			<button class={button} disabled={busy || !canStop} onclick={() => ask('stop')}>
				<Square size={16} /> Stop
			</button>
			{#if status.running}
				<p role="status" class="text-sm text-muted">{words[status.running.action].doing}</p>
			{/if}
		</div>
		<div class="mt-5 flex min-h-10 flex-wrap items-center gap-3 border-t border-line pt-4 text-sm">
			<span class="text-muted">Game ID</span>
			{#if gameId}
				<code class="rounded bg-page px-2 py-1 break-all select-all">{gameId}</code>
				<button class={button} onclick={copyGameId}><Copy size={16} /> Copy</button>
				<button class={button} onclick={() => (gameId = undefined)}>Hide</button>
			{:else if gameId === null}
				<span>Unavailable</span>
			{:else}
				<button class={button} disabled={loadingId} onclick={showGameId}>
					{loadingId ? 'Loading…' : 'Show'}
				</button>
			{/if}
		</div>
	</section>
{/if}

<dialog
	bind:this={dialog}
	aria-labelledby="ask-{server.id}"
	class="m-auto w-full max-w-md rounded-xl border border-line bg-surface p-6 text-ink backdrop:bg-black/60"
	onclose={() => (asking = undefined)}
>
	{#if asking}
		<form onsubmit={confirm}>
			<h2 id="ask-{server.id}" class="text-lg font-semibold">
				{others.length > 0 ? 'Switch to' : words[asking].label}
				{server.name}?
			</h2>
			{#if asking !== 'start'}
				<PlayersWarning players={server.players} />
				<p class="mt-2 text-sm text-muted">The world is backed up first.</p>
			{/if}
			{#if others.length > 0}
				{#each others as other (other.id)}
					<p class="mt-3 text-sm"><strong>{other.name}</strong> is on right now.</p>
					<PlayersWarning players={other.players} />
				{/each}
				<p class="mt-3 text-sm text-muted">
					Only one game server runs at a time. The world above is backed up and stopped first, then
					{server.name} starts. If the backup fails, nothing changes.
				</p>
				<label class="mt-4 block text-sm">
					Type {WORD} to continue
					<input
						bind:value={typed}
						autocomplete="off"
						autocapitalize="characters"
						spellcheck="false"
						class="mt-1 block w-full rounded-lg border border-line bg-page px-3 py-2"
					/>
				</label>
			{/if}
			<div class="mt-6 flex justify-end gap-3">
				<!-- svelte-ignore a11y_autofocus -->
				<button type="button" class={button} autofocus onclick={() => dialog?.close()}>
					Cancel
				</button>
				<button
					class="cursor-pointer rounded-lg bg-accent px-4 py-2 text-sm font-medium text-page disabled:cursor-not-allowed disabled:opacity-40"
					disabled={sending || !allowed}
				>
					{others.length > 0 ? 'Switch' : words[asking].label}
				</button>
			</div>
		</form>
	{/if}
</dialog>
