<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');

function respond(int $status, array $payload): never {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function numericValue(mixed $value, float $min, float $max): ?float {
    if (!is_int($value) && !is_float($value)) return null;
    if (!is_finite((float)$value)) return null;
    return max($min, min($max, (float)$value));
}

$configFile = __DIR__ . '/config.php';
if (!is_file($configFile)) respond(503, ['error' => 'API is not configured']);
require $configFile;
if (!isset($TPS_API_TOKEN) || !is_string($TPS_API_TOKEN) || $TPS_API_TOKEN === '') {
    respond(503, ['error' => 'API is not configured']);
}

$storageDir = __DIR__ . '/storage';
$dataFile = $storageDir . '/latest.json';
if (!is_dir($storageDir) && !mkdir($storageDir, 0700, true) && !is_dir($storageDir)) {
    respond(500, ['error' => 'Storage unavailable']);
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $latest = null;
    if (is_file($dataFile)) {
        $raw = @file_get_contents($dataFile);
        if ($raw !== false) {
            $decoded = json_decode($raw, true);
            if (is_array($decoded)) $latest = $decoded;
        }
    }

    $updatedAt = isset($latest['updatedAt']) && is_numeric($latest['updatedAt'])
        ? (int)$latest['updatedAt'] : 0;
    $fresh = $updatedAt > 0 && (int)floor(microtime(true) * 1000) - $updatedAt <= 5000;

    respond(200, [
        'online' => $fresh && ($latest['online'] ?? false) === true,
        'tps' => $latest['tps'] ?? 0,
        'tps1m' => $latest['tps1m'] ?? 0,
        'tps5m' => $latest['tps5m'] ?? 0,
        'tps15m' => $latest['tps15m'] ?? 0,
        'players' => $latest['players'] ?? 0,
        'maxPlayers' => $latest['maxPlayers'] ?? 0,
        'updatedAt' => $updatedAt > 0 ? $updatedAt : null,
    ]);
}

if ($method === 'POST') {
    $auth = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if (!preg_match('/^Bearer\s+(.+)$/i', $auth, $matches)
        || !hash_equals($TPS_API_TOKEN, trim($matches[1]))) {
        respond(401, ['error' => 'Unauthorized']);
    }

    $contentLength = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
    if ($contentLength > 4096) respond(413, ['error' => 'Request body too large']);
    $body = file_get_contents('php://input', false, null, 0, 4097);
    if ($body === false || strlen($body) > 4096) respond(413, ['error' => 'Request body too large']);

    try {
        $data = json_decode($body, true, 16, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        respond(400, ['error' => 'Invalid JSON body']);
    }
    if (!is_array($data) || ($data['online'] ?? null) !== true) {
        respond(400, ['error' => 'Invalid TPS payload']);
    }

    $tps = numericValue($data['tps'] ?? null, 0, 20);
    if ($tps === null) respond(400, ['error' => 'Invalid TPS payload']);

    $snapshot = [
        'online' => true,
        'tps' => $tps,
        'tps1m' => numericValue($data['tps1m'] ?? null, 0, 20) ?? $tps,
        'tps5m' => numericValue($data['tps5m'] ?? null, 0, 20) ?? $tps,
        'tps15m' => numericValue($data['tps15m'] ?? null, 0, 20) ?? $tps,
        'players' => (int)round(numericValue($data['players'] ?? null, 0, 100000) ?? 0),
        'maxPlayers' => (int)round(numericValue($data['maxPlayers'] ?? null, 0, 100000) ?? 0),
        'updatedAt' => (int)floor(microtime(true) * 1000),
    ];

    $encoded = json_encode($snapshot, JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    $tempFile = $storageDir . '/latest-' . bin2hex(random_bytes(6)) . '.tmp';
    if (file_put_contents($tempFile, $encoded, LOCK_EX) === false || !rename($tempFile, $dataFile)) {
        @unlink($tempFile);
        respond(500, ['error' => 'Could not save TPS data']);
    }
    @chmod($dataFile, 0600);
    respond(200, ['ok' => true]);
}

header('Allow: GET, POST');
respond(405, ['error' => 'Method not allowed']);
