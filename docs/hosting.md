# Hosting Brick Town on the home server

Brick Town is a static website: no database, no backend, no accounts. Everything
the children do is saved in the browser on their own device.

## Build and copy

```sh
npm install
npm run build          # makes dist/
```

Copy everything inside `dist/` to a folder your web server serves, for example
`/var/www/bricktown/`. It works at the top of a site or in a sub-folder
(`http://homeserver/bricktown/`), because all paths are relative.

To try it on the home network before setting up a proper server:

```sh
npm run serve          # http://<this-computer's-IP>:8080 from any device on the Wi-Fi
```

## Web server settings

Any web server works. Three things matter:

1. **`sw.js` must not be cached**, or tablets will hold on to an old version.
   Everything in `assets/` has a content hash in its name and can be cached forever.
2. Serve `.webmanifest` as `application/manifest+json`.
3. **Use HTTPS if you can.** Installing to the home screen and the offline cache
   (service worker) only work on `https://` or on `localhost`. Over plain
   `http://` on the LAN the games still play, but won't install or work offline.

### Caddy (easiest, does HTTPS for you)

```
bricktown.example.home {
    root * /var/www/bricktown
    file_server
    header /sw.js Cache-Control "no-cache"
    header /assets/* Cache-Control "public, max-age=31536000, immutable"
}
```

For a LAN-only name with no public domain, use `tls internal` in the site block
and trust Caddy's local certificate on each tablet once.

### nginx

```nginx
server {
    listen 80;
    server_name bricktown.local;
    root /var/www/bricktown;

    location = /sw.js { add_header Cache-Control "no-cache"; }
    location /assets/ { add_header Cache-Control "public, max-age=31536000, immutable"; }
    types { application/manifest+json webmanifest; }
    include /etc/nginx/mime.types;
}
```

## Updating

Run `npm run build` again and copy the new `dist/` over the old one. Tablets pick up
the new version the next time the app is opened (sometimes it takes a second open).
Saves are not touched by updates.

## Size

The town loads about 0.7 MB (gzipped ~0.2 MB). Bolt's Big Rescue adds about 4.4 MB
(1.7 MB gzipped), mostly the physics engine, downloaded the first time the game is opened.
