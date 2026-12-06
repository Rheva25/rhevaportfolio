<?php
// Jembatan database Studio Iqbalabs.
// Aplikasi di Vercel tidak bisa tersambung langsung ke MySQL di hosting, jadi
// semua query dikirim ke file ini lewat HTTPS, lalu dijalankan ke MySQL lokal.
//
// Upload bersama studio-db-config.php ke folder yang sama di hosting.
// Tanpa kunci yang cocok, file ini menolak semua permintaan.

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');

function out(int $status, array $body): void {
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    out(405, ['error' => 'Gunakan POST.']);
}

$cfgFile = __DIR__ . '/studio-db-config.php';
if (!is_file($cfgFile)) out(500, ['error' => 'studio-db-config.php belum ada di folder ini.']);
$cfg = require $cfgFile;

$key = (string)($cfg['api_key'] ?? '');
if (strlen($key) < 24 || str_starts_with($key, 'GANTI_')) {
    out(500, ['error' => 'api_key di studio-db-config.php belum diisi (minimal 24 karakter).']);
}

$sent = $_SERVER['HTTP_X_STUDIO_KEY'] ?? '';
if (!is_string($sent) || !hash_equals($key, $sent)) {
    usleep(400000); // memperlambat tebak-tebakan kunci
    out(401, ['error' => 'Kunci salah.']);
}

$raw = file_get_contents('php://input');
if ($raw === false || strlen($raw) > 12 * 1024 * 1024) out(413, ['error' => 'Permintaan terlalu besar.']);
$req = json_decode($raw, true);
if (!is_array($req) || !isset($req['sql']) || !is_string($req['sql'])) out(400, ['error' => 'Format permintaan salah.']);

$sql = trim($req['sql']);
$params = isset($req['params']) && is_array($req['params']) ? array_values($req['params']) : [];
$method = ($req['method'] ?? 'execute') === 'all' ? 'all' : 'execute';

// Hanya perintah yang dibutuhkan aplikasi, hanya ke tabel studio_*, satu perintah.
if (!preg_match('/^(select|insert|update|delete|create\s+table\s+if\s+not\s+exists)\b/i', $sql)) {
    out(400, ['error' => 'Perintah tidak diizinkan.']);
}
if (preg_match('/\b(into\s+(out|dump)file|load_file|load\s+data|information_schema|mysql\.|sleep\s*\(|benchmark\s*\()/i', $sql)) {
    out(400, ['error' => 'Perintah tidak diizinkan.']);
}
if (preg_match_all('/\b(?:from|into|(?<!key )update|join|table(?:\s+if\s+not\s+exists)?)\s+`?([a-z0-9_]+)`?/i', $sql, $t)) {
    foreach ($t[1] as $tbl) {
        if (strncmp(strtolower($tbl), 'studio_', 7) !== 0 && strtolower($tbl) !== 'exists') {
            out(400, ['error' => 'Tabel tidak diizinkan.']);
        }
    }
}

try {
    $dsn = sprintf(
        'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
        $cfg['host'] ?? 'localhost',
        (int)($cfg['port'] ?? 3306),
        $cfg['name'] ?? ''
    );
    $pdo = new PDO($dsn, (string)($cfg['user'] ?? ''), (string)($cfg['pass'] ?? ''), [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_STRINGIFY_FETCHES => false,
    ]);
    $pdo->exec("SET time_zone = '+00:00'");
    $st = $pdo->prepare($sql);
    foreach ($params as $i => $v) {
        if ($v === null) $st->bindValue($i + 1, null, PDO::PARAM_NULL);
        elseif (is_bool($v)) $st->bindValue($i + 1, $v ? 1 : 0, PDO::PARAM_INT);
        elseif (is_int($v)) $st->bindValue($i + 1, $v, PDO::PARAM_INT);
        elseif (is_scalar($v)) $st->bindValue($i + 1, (string)$v, PDO::PARAM_STR);
        else $st->bindValue($i + 1, json_encode($v, JSON_UNESCAPED_UNICODE), PDO::PARAM_STR);
    }
    $st->execute();
    $rows = $st->columnCount() > 0 ? $st->fetchAll(PDO::FETCH_NUM) : [];
    out(200, ['rows' => $rows, 'affected' => $st->rowCount(), 'insertId' => (int)$pdo->lastInsertId()]);
} catch (PDOException $e) {
    // Kode 1062 = data kembar; aplikasi memakainya untuk nomor proposal.
    $code = (int)($e->errorInfo[1] ?? 0);
    out(400, ['error' => $e->getMessage(), 'code' => $code]);
} catch (Throwable $e) {
    out(500, ['error' => 'Kesalahan server.']);
}
