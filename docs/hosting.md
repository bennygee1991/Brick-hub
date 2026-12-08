# Hosting Learn & Play on the home server

Learn & Play is three pages:

- the front door (`/`);
- Homework Hub (`/homework/`);
- Brick Town (`/bricktown/`).

A small family server serves them and keeps each child's tickets, homework and
Brick Town saves in step across the tablets.

- **Server:** `server/server.ts`, in Node.js 22, with no extra packages.
- **Data:** two small SQLite files in one folder:
  - `hh.db` for homework and tickets;
  - `bt.db` for Brick Town players.
- **No outside calls.** The server never contacts anything outside the house, and the pages load nothing from outside.
- **Offline first.** If the server is off, every tablet still works on its own and catches up the next time it can reach the server.

## Option 1: Docker (recommended)

From the repository folder:

```sh
docker compose up -d --build
```

This builds the app and starts the server on port 8080 of this machine only
(`127.0.0.1:8080`). The data goes in `./data/` next to `docker-compose.yml`.

### HTTPS for the tablets with Tailscale

Installing to the home screen and working offline need HTTPS. With Tailscale on
the home server and on each tablet:

```sh
tailscale serve --bg 8080
```

The app is then at `https://<server-name>.<tailnet>.ts.net/` on every tablet in
your tailnet. Open it on each tablet and use "Add to Home Screen".

## Option 2: Node.js directly

You need Node.js 22.18 or newer.

```sh
npm install
npm run build                      # makes dist/
DATA_DIR=./data PORT=8080 npm run server
```

| Setting | Default | What it does |
| --- | --- | --- |
| `PORT` | `8080` | Port to listen on |
| `HOST` | `0.0.0.0` | Use `127.0.0.1` when only Tailscale or Caddy on this machine should reach it |
| `DATA_DIR` | `./data` | Where `hh.db` and `bt.db` live |
| `STATIC_DIR` | `./dist` | The built app |

Put `tailscale serve --bg 8080` (or Caddy, below) in front of it for HTTPS.

### Caddy instead of Tailscale

```
learnplay.example.home {
    reverse_proxy 127.0.0.1:8080
}
```

For a LAN-only name with no public domain, add `tls internal` to the site block
and trust Caddy's local certificate on each tablet once.

## The first time

1. Open the app on a grown-up's phone or a tablet. Tap the round grown-ups button
   on the front door and hold "Hold me" for 3 seconds.
2. Check each child's name and school year. Set what earns a ticket, the times
   tables, and this week's spellings.
3. Set a **grown-ups PIN**, so the hold button is not enough on its own.
4. At the bottom of the settings, the server line should say the server is
   reachable. Every tablet then shares the same settings and tickets.
5. In Brick Town's grown-ups area, check each player is linked to the right
   child, so the train brings them to their own player.

## Backups

All the family's data is in the data folder (`./data/` with Docker). Back up
`hh.db` and `bt.db`. To copy them while the server is running, use:

```sh
sqlite3 data/hh.db ".backup data/hh-backup.db"
sqlite3 data/bt.db ".backup data/bt-backup.db"
```

Or stop the server, copy the folder and start it again. If the server's data is
lost, each tablet still has its own copy and sends it again on the next sync.

## Updating

```sh
git pull
docker compose up -d --build       # or: npm run build, then restart npm run server
```

- Tablets pick up the new version the next time the app is opened (sometimes it takes a second open).
- Saves are not touched by updates.
- The server already sends the right cache headers:
  - `sw.js` and the pages are never cached;
  - `assets/` files have a content hash in their names, so they can be cached forever.

## Just the static files (no server)

`dist/` still works from any static web server. Each tablet then keeps its own
data, with no syncing between tablets and no granting tickets from another
device. See the cache rule above: `sw.js` must not be cached.

## Size

- The front door is tiny.
- Homework Hub loads about 0.8 MB (about 0.2 MB gzipped).
- Brick Town's village is about 0.7 MB (about 0.2 MB gzipped).
- Bolt's Big Rescue adds about 4.4 MB (1.7 MB gzipped), mostly the physics engine. It downloads the first time the game is opened.
