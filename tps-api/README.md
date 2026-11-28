# MaoLauncher TPS API (PHP hosting)

This endpoint works on ordinary PHP hosting. It does not need Node.js, npm, PM2, a daemon, or an exposed TCP port.

## Upload

Upload the contents of this folder to your website's document root at:

`public_html/api/tps/`

The endpoint will then be:

`https://maopickme.ru/api/tps`

The folder must contain `index.php`, `config.example.php`, and `.htaccess`.

## Configure the secret

In SSH, generate a random secret:

```bash
php -r 'echo bin2hex(random_bytes(32)), PHP_EOL;'
```

Copy `config.example.php` to `config.php` in the same folder and replace the placeholder with the generated secret. Do not share this value or put it in MaoLauncher. Put the exact same secret in MaoTAB's `config.yml` under `tps-api.token`.

Make sure PHP can create the `storage` directory in this folder. The endpoint creates it automatically on the first POST. The included access rules deny direct web access to the config and stored data.

If your hosting uses Nginx and does not honor `.htaccess`, place `config.php` and the storage directory outside the public document root, or configure equivalent deny rules in the hosting panel before enabling the endpoint.

## Test

After uploading and configuring:

```bash
curl -i https://maopickme.ru/api/tps
```

Before MaoTAB sends its first update, a successful GET returns JSON with `"online":false`. Once MaoTAB is running with the same token, the response should show current TPS. Data older than 5 seconds is reported as offline.

MaoTAB already sends authenticated JSON POST requests to this endpoint, and MaoLauncher already reads it. No code or URL changes are needed in those projects for this PHP deployment.
