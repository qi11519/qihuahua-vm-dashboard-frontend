<script lang="ts">
	import Power from '@lucide/svelte/icons/power';
	import {
		ApiError,
		getGameServers,
		getOverview,
		getVmControlStatus,
		rebootVm,
		type ControlStatus,
		type Overview
	} from '#lib/api.ts';
	import PlayersWarning from '#lib/components/PlayersWarning.svelte';
	import { startPolling } from '#lib/polling.ts';
	import { toast } from '#lib/toast.svelte.ts';

	/** Null when the VM has not said. */
	let { needed }: { needed: boolean | null } = $props();

	let status = $state.raw<ControlStatus>();
	let overview = $state.raw<Overview>();
	let dialog = $state<HTMLDialogElement>();
	let sending = $state(false);
	let players = $state.raw<string[] | null>(null);
	let offline = $state(false);
	/** Set while a reboot is under way: when it began, and the start time it should replace. */
	let reboot = $state.raw<{ begunAt: number; bootedAt: number }>();
	let now = $state(Date.now());

	const LATE_AFTER_MS = 10 * 60_000;
	const problems = {
		'backup-failed': 'The world backup failed, so the VM was not rebooted.',
		busy: 'An update, release or other action is running. Try again later.',
		failed: 'The VM could not be rebooted. Check that Core Keeper is running.',
		// Only for restoring a world.
		invalid: 'The VM could not be rebooted. Check that Core Keeper is running.',
		undone: 'The VM could not be rebooted. Check that Core Keeper is running.',
		unknown: 'No answer from the VM. Check its status.'
	};

	function bootTime(reading: Overview | undefined): number | undefined {
		if (reading?.status !== 'available' || reading.uptimeSeconds === null) return undefined;
		return Date.parse(reading.collectedAt) - reading.uptimeSeconds * 1000;
	}

	function begin() {
		reboot ??= { begunAt: Date.now(), bootedAt: bootTime(overview) ?? Date.now() };
	}

	function update([nextStatus, nextOverview]: [ControlStatus, Overview]) {
		offline = false;
		now = Date.now();
		const finished = nextStatus.last;
		if (reboot && finished && finished.finishedAt !== status?.last?.finishedAt) {
			if (finished.outcome !== 'done') {
				toast.show(problems[finished.outcome], 'problem');
				reboot = undefined;
			}
		}
		status = nextStatus;
		overview = nextOverview;
		if (nextStatus.running) begin();
		// The start time shifts by a second or so between readings.
		if (reboot && (bootTime(nextOverview) ?? 0) > reboot.bootedAt + 30_000) {
			reboot = undefined;
			toast.show('The VM is back');
		}
	}

	$effect(() =>
		startPolling({
			load: () => Promise.all([getVmControlStatus(), getOverview()]),
			everyMs: 3_000,
			onResult: update,
			onProblem: () => {
				offline = true;
				now = Date.now();
			}
		})
	);

	async function ask() {
		players = null;
		dialog?.showModal();
		try {
			const games = await getGameServers();
			if (games.status !== 'available') return;
			const lists = games.servers.map((game) => (game.state === 'running' ? game.players : []));
			players = lists.includes(null) ? null : lists.flatMap((list) => list ?? []);
		} catch {
			// Stays "unavailable".
		}
	}

	async function confirm() {
		sending = true;
		try {
			status = await rebootVm();
			begin();
		} catch (error) {
			const busy = error instanceof ApiError && error.status === 409;
			toast.show(busy ? problems.busy : 'Could not send the request. Try again.', 'problem');
		} finally {
			sending = false;
			dialog?.close();
		}
	}

	const late = $derived(reboot && now - reboot.begunAt > LATE_AFTER_MS);
	const button =
		'flex cursor-pointer items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm hover:bg-line disabled:cursor-not-allowed disabled:opacity-40';
</script>

<section class="rounded-xl border border-line bg-surface p-4" aria-labelledby="reboot">
	<h2 id="reboot" class="text-sm text-muted">Reboot</h2>
	<p class={['mt-3 text-xl font-semibold', needed && 'text-warning']}>
		{needed === null ? 'Unknown' : needed ? 'Reboot needed' : 'No reboot needed'}
	</p>
	<p class="mt-2 text-sm text-muted">
		{needed
			? 'An installed update only takes full effect after a reboot.'
			: 'Only useful when an update asks for it.'}
	</p>
	{#if reboot}
		<p role="status" class={['mt-4 text-sm', late && 'text-critical']}>
			{#if late}
				The VM is taking longer than 10 minutes. Check it in your VM provider's control panel.
			{:else if offline}
				The VM is rebooting. This page tells you when it is back.
			{:else if status?.running}
				Backing up the world and stopping Core Keeper…
			{:else}
				Rebooting…
			{/if}
		</p>
	{:else if status?.enabled}
		<button class={[button, 'mt-4']} disabled={sending || offline} onclick={ask}>
			<Power size={16} /> Reboot VM
		</button>
	{:else if status}
		<p class="mt-4 text-sm text-muted">The button only works on the live site.</p>
	{/if}
</section>

<dialog
	bind:this={dialog}
	aria-labelledby="ask-reboot"
	class="m-auto w-full max-w-md rounded-xl border border-line bg-surface p-6 text-ink backdrop:bg-black/60"
>
	<h2 id="ask-reboot" class="text-lg font-semibold">Reboot the whole VM?</h2>
	<PlayersWarning {players} />
	<p class="mt-2 text-sm text-muted">
		The world is backed up and Core Keeper is stopped first. This website and the game go offline,
		then start again by themselves.
	</p>
	<div class="mt-6 flex justify-end gap-3">
		<!-- svelte-ignore a11y_autofocus -->
		<button class={button} autofocus onclick={() => dialog?.close()}>Cancel</button>
		<button
			class="cursor-pointer rounded-lg bg-accent px-4 py-2 text-sm font-medium text-page disabled:opacity-40"
			disabled={sending}
			onclick={confirm}
		>
			Reboot VM
		</button>
	</div>
</dialog>
