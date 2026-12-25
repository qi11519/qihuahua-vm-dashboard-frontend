<script lang="ts">
	import { afterNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import ChartLine from '@lucide/svelte/icons/chart-line';
	import Container from '@lucide/svelte/icons/container';
	import Database from '@lucide/svelte/icons/database';
	import Gamepad2 from '@lucide/svelte/icons/gamepad-2';
	import HistoryIcon from '@lucide/svelte/icons/history';
	import LayoutDashboard from '@lucide/svelte/icons/layout-dashboard';
	import LogIn from '@lucide/svelte/icons/log-in';
	import LogOut from '@lucide/svelte/icons/log-out';
	import Menu from '@lucide/svelte/icons/menu';
	import Rocket from '@lucide/svelte/icons/rocket';
	import SquareTerminal from '@lucide/svelte/icons/square-terminal';
	import Wrench from '@lucide/svelte/icons/wrench';
	import X from '@lucide/svelte/icons/x';
	import { logout } from '#lib/api.ts';
	import AnnouncementBox from '#lib/components/AnnouncementBox.svelte';
	import { toast } from '#lib/toast.svelte.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	let logoutFailed = $state(false);

	const everyone = [
		{ href: resolve('/(dashboard)/dashboard'), label: 'Overview', icon: LayoutDashboard },
		{ href: resolve('/(dashboard)/game-servers'), label: 'Game Servers', icon: Gamepad2 },
		{ href: resolve('/(dashboard)/monitoring'), label: 'Monitoring', icon: ChartLine }
	];
	const adminOnly = [
		{ href: resolve('/(dashboard)/maintenance'), label: 'Maintenance', icon: Wrench },
		{ href: resolve('/(dashboard)/history'), label: 'History', icon: HistoryIcon },
		{ href: resolve('/(dashboard)/deployments'), label: 'Deployments', icon: Rocket },
		{ href: resolve('/(dashboard)/terminal'), label: 'Terminal', icon: SquareTerminal },
		{ href: resolve('/(dashboard)/database'), label: 'Database', icon: Database },
		{ href: resolve('/(dashboard)/docker'), label: 'Docker', icon: Container }
	];

	/** Only used on small screens, where the menu is folded away. */
	let menuOpen = $state(false);
	afterNavigate(() => (menuOpen = false));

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
		class="border-b border-line bg-surface px-4 py-3 md:sticky md:top-0 md:flex md:h-screen md:w-56 md:shrink-0 md:flex-col md:overflow-y-auto md:border-r md:border-b-0 md:py-6"
	>
		<div class="flex items-center justify-between md:px-3">
			<p class="font-semibold">Qihuahua VM</p>
			<button
				class="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-line md:hidden"
				aria-expanded={menuOpen}
				aria-controls="menu"
				onclick={() => (menuOpen = !menuOpen)}
			>
				{#if menuOpen}<X size={18} />{:else}<Menu size={18} />{/if}
				Menu
			</button>
		</div>
		<div
			id="menu"
			class={[
				'mt-3 text-sm md:mt-6 md:flex md:flex-1 md:flex-col md:justify-between',
				!menuOpen && 'max-md:hidden'
			]}
		>
			<nav aria-label="Main">
				{@render group(everyone)}
				{#if data.session}
					<p id="admin-pages" class="mt-5 mb-1 px-3 text-muted">Admin</p>
					{@render group(adminOnly, 'admin-pages')}
				{/if}
			</nav>
			<div class="mt-3 border-t border-line pt-3">
				{#if data.session}
					<p class="truncate px-3 pb-1 text-muted">{data.session.username}</p>
					<button
						onclick={handleLogout}
						class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 hover:bg-line"
					>
						<LogOut size={16} /> Log out
					</button>
				{:else}
					<a
						href={resolve('/login')}
						class="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-line"
					>
						<LogIn size={16} /> Admin login
					</a>
				{/if}
				{#if logoutFailed}
					<p role="alert" class="px-3 pt-2">Could not log out. Try again.</p>
				{/if}
			</div>
		</div>
	</aside>
	<main class="min-w-0 flex-1 p-4 md:p-6">
		<AnnouncementBox />
		{@render children()}
	</main>
</div>

{#snippet group(links: typeof everyone, labelledby?: string)}
	<ul class="space-y-1" aria-labelledby={labelledby}>
		{#each links as { href, label, icon: Icon } (href)}
			<li>
				<a
					{href}
					aria-current={isCurrent(href) ? 'page' : undefined}
					class="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-line aria-[current=page]:bg-accent/15"
				>
					<Icon size={16} />
					{label}
				</a>
			</li>
		{/each}
	</ul>
{/snippet}
