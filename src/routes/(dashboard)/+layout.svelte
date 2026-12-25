<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import ChartLine from '@lucide/svelte/icons/chart-line';
	import Gamepad2 from '@lucide/svelte/icons/gamepad-2';
	import HistoryIcon from '@lucide/svelte/icons/history';
	import LayoutDashboard from '@lucide/svelte/icons/layout-dashboard';
	import LogIn from '@lucide/svelte/icons/log-in';
	import LogOut from '@lucide/svelte/icons/log-out';
	import Rocket from '@lucide/svelte/icons/rocket';
	import SquareTerminal from '@lucide/svelte/icons/square-terminal';
	import { logout } from '#lib/api.ts';
	import { toast } from '#lib/toast.svelte.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	let logoutFailed = $state(false);

	const publicLinks = [
		{ href: resolve('/(dashboard)/dashboard'), label: 'Overview', icon: LayoutDashboard },
		{ href: resolve('/(dashboard)/monitoring'), label: 'Monitoring', icon: ChartLine },
		{ href: resolve('/(dashboard)/game-servers'), label: 'Game Servers', icon: Gamepad2 }
	];
	const terminalLink = {
		href: resolve('/(dashboard)/terminal'),
		label: 'Terminal',
		icon: SquareTerminal
	};
	const deploymentsLink = {
		href: resolve('/(dashboard)/deployments'),
		label: 'Deployments',
		icon: Rocket
	};
	const historyLink = {
		href: resolve('/(dashboard)/history'),
		label: 'History',
		icon: HistoryIcon
	};
	// Deployments, Terminal and History come before Game Servers, for the administrator only.
	const links = $derived(
		data.session
			? publicLinks.toSpliced(2, 0, deploymentsLink, terminalLink, historyLink)
			: publicLinks
	);

	const isCurrent = (href: string) =>
		page.url.pathname === href || page.url.pathname.startsWith(`${href}/`);

	async function handleLogout() {
		logoutFailed = false;
		try {
			await logout();
			await goto(resolve('/(dashboard)/dashboard'), { refreshAll: true });
			toast.show('Logged out');
		} catch {
			logoutFailed = true;
		}
	}
</script>

<div class="min-h-screen md:flex">
	<aside
		class="flex items-center justify-between gap-4 border-b border-line bg-surface px-4 py-3 max-sm:gap-1 md:sticky md:top-0 md:h-screen md:w-56 md:shrink-0 md:flex-col md:items-stretch md:border-r md:border-b-0 md:py-6"
	>
		<div class="flex items-center gap-4 max-sm:gap-2 md:flex-col md:items-stretch md:gap-6">
			<p class="font-semibold md:px-3">Qihuahua VM</p>
			<nav aria-label="Main" class="flex gap-1 max-sm:gap-0 md:flex-col">
				{#each links as { href, label, icon: Icon } (href)}
					<a
						{href}
						aria-current={isCurrent(href) ? 'page' : undefined}
						class="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-line aria-[current=page]:bg-accent/15 max-sm:px-2"
					>
						<Icon size={16} />
						<span class="max-sm:sr-only">{label}</span>
					</a>
				{/each}
			</nav>
		</div>
		<div class="text-sm">
			{#if data.session}
				<p class="hidden truncate px-3 pb-2 text-muted md:block">{data.session.username}</p>
				<button
					onclick={handleLogout}
					class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 hover:bg-line"
				>
					<LogOut size={16} />
					<span class="max-sm:sr-only">Log out</span>
				</button>
			{:else}
				<a
					href={resolve('/login')}
					class="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-line"
				>
					<LogIn size={16} />
					<span class="max-sm:sr-only">Admin login</span>
				</a>
			{/if}
			{#if logoutFailed}
				<p role="alert" class="px-3 pt-2">Could not log out. Try again.</p>
			{/if}
		</div>
	</aside>
	<main class="min-w-0 flex-1 p-4 md:p-8">
		{@render children()}
	</main>
</div>
