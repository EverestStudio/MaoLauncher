# MaoLauncher TPS API

A tiny Node.js API. The game server pushes TPS using a bearer token; the launcher reads the latest snapshot over HTTPS.

## Requirements

- Node.js 18+
- PM2
- HTTPS reverse proxy for `/api/tps` to `http://127.0.0.1:3017/api/tps`

The API binds only to localhost. Do not expose port 3017 publicly.

## Install on maopickme.ru

Upload this directory to your hosting account, then run over SSH:

```bash
cd /path/to/tps-api
npm start
```

For PM2, install it if needed (`npm install -g pm2`), then set a long random token and start:

```bash
export TPS_API_TOKEN='REPLACE_WITH_A_LONG_RANDOM_SECRET'
pm2 start ecosystem.config.cjs --update-env
pm2 save
```

Keep the token safe. Use the exact same value in the MaoTAB server config. Do not put it in the launcher.

After configuring the hosting panel's reverse proxy, this URL must return JSON:

`https://maopickme.ru/api/tps`

Proxy target: `http://127.0.0.1:3017`

## Reverse proxy

For Nginx, inside the HTTPS virtual host for maopickme.ru:

```nginx
location = /api/tps {
    proxy_pass http://127.0.0.1:3017/api/tps;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
}
```

If the hosting panel manages Nginx/Apache itself, configure the equivalent proxy/pass rule there instead of editing managed config files manually.

## Health check

```bash
curl -i https://maopickme.ru/api/tps
pm2 status
pm2 logs maolauncher-tps-api
```

Before MaoTAB is configured and starts pushing, the API correctly reports `"online":false`.
