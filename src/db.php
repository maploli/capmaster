<?php
function db(): PDO {
  static $pdo = null;
  if ($pdo) return $pdo;
  $cfg = require __DIR__ . '/config.php';
  @mkdir(dirname($cfg['db']), 0775, true);
  $pdo = new PDO('sqlite:' . $cfg['db']);
  $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
  $pdo->exec("CREATE TABLE IF NOT EXISTS plays(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    f1 TEXT, f2 TEXT, frein TEXT,
    prenom TEXT, phone TEXT, consent INTEGER DEFAULT 0,
    statut TEXT DEFAULT 'a_rappeler')");
  return $pdo;
}
