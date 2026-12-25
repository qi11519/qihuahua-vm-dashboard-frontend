<script lang="ts">
	import Ban from '@lucide/svelte/icons/ban';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Circle from '@lucide/svelte/icons/circle';
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import CircleX from '@lucide/svelte/icons/circle-x';
	import Hand from '@lucide/svelte/icons/hand';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import { getDeployments, type Deployments, type Release, type StepState } from '#lib/api.ts';
	import ProblemNotice from '#lib/components/ProblemNotice.svelte';
	import Timeline from '#lib/components/Timeline.svelte';
	import { formatShortDuration, formatTime } from '#lib/format.ts';
	import { startPolling } from '#lib/polling.ts';

	let deployments = $state.raw<Deployments>();
	let problem = $state(false);
	let checking = $state(false);

	function show(result: Deployments) {
		deployments = result;
		problem = false;
	}

	$effect(() =>
		startPolling({
			load: getDeployments,
			everyMs: 5_000,
			onResult: show,
			onProblem: () => (problem = true)
		})
	);

	async function checkNow() {
		checking = true;
		try {
			show(await getDeployments(true));
		} catch {
			problem = true;
		} finally {
			checking = false;
		}
	}

	const steps = {
		pending: { label: 'Not started', icon: Circle, color: 'text-muted' },
		running: { label: 'Running', icon: LoaderCircle, color: 'text-accent' },
		waiting: { label: 'Needs approval', icon: Hand, color: 'text-warning' },
		done: { label: 'Done', icon: CircleCheck, color: 'text-good' },
		failed: { label: 'Failed', icon: CircleX, color: 'text-critical' },
		skipped: { label: 'Skipped', icon: Ban, color: 'text-muted' }
	};
	const releaseLooks = {
		running: { ...steps.running, label: 'In progress' },
		waiting: steps.waiting,
		live: { ...steps.done, label: 'Released' },
		failed: steps.failed,
		cancelled: { ...steps.skipped, label: 'Cancelled' }
	};

	/** How the line from one step to the next looks. */
	function lineAfter(index: number, states: StepState[]): { color: string; moving: boolean } {
		const next = states[index + 1];
		const nextIsLast = index + 2 === states.length;
		if (states[index] === 'running' || (next === 'running' && nextIsLast)) {
			return { color: 'text-accent', moving: true };
		}
		if (next === 'done' || next === 'running') return { color: 'text-good', moving: false };
		if (next === 'failed') return { color: 'text-critical', moving: false };
		if (next === 'waiting') return { color: 'text-warning', moving: false };
		return { color: 'text-line', moving: false };
	}

	/** Each step with its look and the line to the next step. */
	function flow(project: Deployments['projects'][number]) {
		const states = project.steps.map(({ state }) => state);
		return project.steps.map(({ name, state }, index) => ({
			name,
			state,
			...steps[state],
			line: index < states.length - 1 ? lineAfter(index, states) : null
		}));
	}

	function took({ startedAt, finishedAt }: Release): string {
		if (!finishedAt) return '';
		const seconds = (Date.parse(finishedAt) - Date.parse(startedAt)) / 1000;
		return ` · took ${formatShortDuration(seconds)}`;
	}
</script>

<svelte:head><title>Deployments · Qihuahua VM</title></svelte:head>

<header class="mb-4 flex flex-wrap items-center justify-between gap-3">
	<div>
		<h1 class="text-2xl font-semibold">Deployments</h1>
		<p class="mt-1 text-sm text-muted">
			Releases to the live site, read from GitHub.
			{#if deployments?.checkedAt}Checked {formatTime(deployments.checkedAt)}.{/if}
		</p>
	</div>
	<button
		class="flex cursor-pointer items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm hover:bg-line disabled:cursor-not-allowed disabled:opacity-40"
		disabled={checking}
		onclick={checkNow}
	>
		<RefreshCw size={16} />
		{checking ? 'Checking…' : 'Check now'}
	</button>
</header>

{#if problem}
	<ProblemNotice
		text="The backend is not responding. It restarts briefly during its own release."
	/>
{:else if deployments?.stale}
	<ProblemNotice text="GitHub is not answering right now, so this may be out of date." />
{/if}

{#if deployments}
	<div class={['grid grid-cols-1 gap-3 xl:grid-cols-2', problem && 'opacity-60']}>
		{#each deployments.projects as project (project.id)}
			{@render projectCard(project, project.releases?.[0])}
		{/each}
	</div>
{:else if !problem}
	<p class="text-muted">Loading…</p>
{/if}

{#snippet projectCard(project: Deployments['projects'][number], newest: Release | undefined)}
	<section
		class="self-start rounded-xl border border-line bg-surface"
		aria-labelledby="project-{project.id}"
	>
		<h2 id="project-{project.id}" class="border-b border-line px-4 py-2.5 font-semibold">
			{project.name}
		</h2>
		{#if !project.releases}
			<p class="px-4 py-2.5 text-muted">Unavailable</p>
		{:else if !newest}
			<p class="px-4 py-2.5 text-muted">No releases yet.</p>
		{:else}
			<ol class="flex px-4 py-4">
				{#each flow(project) as { name, state, label, icon: Icon, color, line } (name)}
					<li class={[line && 'flex-1']}>
						<div class="flex items-center">
							<span
								class={[
									'grid size-9 shrink-0 place-items-center rounded-full border border-current/40 bg-current/10',
									color,
									state === 'waiting' && 'motion-safe:animate-pulse'
								]}
							>
								<span class={[state === 'running' && 'motion-safe:animate-spin']}>
									<Icon size={18} />
								</span>
							</span>
							{#if line}
								<span
									class={['mx-1.5 flex min-w-0 flex-1 items-center', line.color]}
									aria-hidden="true"
								>
									<span class={['line h-0.5 flex-1', line.moving && 'moving']}></span>
									<span class="-ml-2.5 shrink-0"><ChevronRight size={16} /></span>
								</span>
							{/if}
						</div>
						<p class="mt-2 text-sm font-medium">{name}</p>
						<p class="text-sm text-muted">{label}</p>
					</li>
				{/each}
			</ol>
			{#if newest.state === 'waiting'}
				<!-- eslint-disable svelte/no-navigation-without-resolve -- a page on GitHub -->
				<p class="px-4 pb-4">
					<a
						href={newest.url}
						target="_blank"
						rel="noreferrer"
						class="inline-block rounded-lg bg-accent px-4 py-2 text-sm font-medium text-page"
					>
						Approve on GitHub
					</a>
				</p>
			{/if}
			<div class="border-t border-line">
				<Timeline
					items={project.releases}
					point={(release: Release) => ({
						id: release.id,
						at: release.startedAt,
						icon: releaseLooks[release.state].icon,
						color: releaseLooks[release.state].color,
						spinning: release.state === 'running'
					})}
				>
					{#snippet children(release: Release)}
						<a
							href={release.url}
							target="_blank"
							rel="noreferrer"
							class="break-words hover:underline"
						>
							{release.title}
						</a>
						<p class="text-muted">
							{releaseLooks[release.state].label} · {release.commit}{took(release)}
						</p>
					{/snippet}
				</Timeline>
			</div>
		{/if}
	</section>
{/snippet}

<style>
	.line {
		background: currentColor;
	}

	.moving {
		background: repeating-linear-gradient(90deg, currentColor 0 8px, transparent 8px 14px);
		background-size: 14px 100%;
	}

	@media (prefers-reduced-motion: no-preference) {
		.moving {
			animation: move 0.6s linear infinite;
		}
	}

	@keyframes move {
		to {
			background-position-x: 14px;
		}
	}
</style>
