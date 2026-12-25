# Qihuahua VM Dashboard: Frontend

The web interface for a personal dashboard that monitors and manages a self-hosted server.

## Features

- **Visitor view:** anyone can open the server overview, history and game servers.
- **Admin view:** logging in adds the private pages and logs.
- **Status banner:** one line that says whether everything is running, or what is down.
- **Announcements:** a short message from the administrator at the top of every page.
- **New version notice:** an open page says when a new version is ready and offers to refresh.
- **Server overview:** live CPU, memory, disk, network and uptime with trends for the past hour, and the game that is on right now.
- **Monitoring history:** CPU, memory, disk and network charts for the past hour, day or 7 days.
- **World backups:** when each backup of a game world was made, and a button to restore one, for the administrator.
- **One game server at a time:** the overview shows which game is on and how many people are playing. Switching to another game needs an extra confirmation.
- **Game updates:** a notice when a new version of a game server is out, and a button to install it, for the administrator.
- **Game server downtime:** when a game server was down over the past 30 days and for how long, and when its world was last backed up.
- **Game server controls:** start, stop and restart a game server and copy its game ID, for the administrator.
- **Backups and traffic:** backup status and monthly traffic use, for the administrator.
- **Deployments:** live progress and recent results of the project's own releases, for the administrator.
- **History:** restarts and downtime of the server, website, backend and game server, with the cause when known, for the administrator.
- **Service details:** memory, file cache and CPU of each service, for the administrator.
- **Database:** size, connections, tables and last backup of the dashboard's database, for the administrator.
- **Docker:** status, restarts, memory and CPU of each container, for the administrator.
- **Maintenance:** software updates, backups and a reboot button for the server, for the administrator.
- **Maintenance notice:** tells players when a software update is planned or running.
- **Terminal:** a live, read-only view of the backend's messages, for the administrator.
- **Game servers:** a list of game servers, each with its own page for players, CPU, memory and history.

## Built with

Svelte 5, SvelteKit, TypeScript and Tailwind CSS.
