<?php
require __DIR__ . '/../src/db.php';
header('Content-Type: application/json; charset=utf-8');
$D = require __DIR__ . '/../src/data.php';
$in = json_decode(file_get_contents('php://input'), true) ?: [];
$a = $_GET['a'] ?? ($in['a'] ?? '');
$pdo = db();
function out($x, $c = 200) { http_response_code($c); echo json_encode($x); exit; }

if ($a === 'stats') {
  $p = (int)$pdo->query("SELECT COUNT(*) FROM plays")->fetchColumn();
  $l = (int)$pdo->query("SELECT COUNT(*) FROM plays WHERE consent=1 AND phone<>''")->fetchColumn();
  out(['plays'=>$p, 'leads'=>$l]);
}
if ($a === 'play') {
  $f1 = $in['f1'] ?? ''; $f2 = $in['f2'] ?? ''; $fr = $in['frein'] ?? '';
  if (!isset($D['filieres'][$f1], $D['filieres'][$f2], $D['freins'][$fr])) out(['error'=>'invalide'], 400);
  $pdo->prepare("INSERT INTO plays(f1,f2,frein) VALUES(?,?,?)")->execute([$f1,$f2,$fr]);
  out(['id'=>(int)$pdo->lastInsertId()]);
}
if ($a === 'lead') {
  $id = (int)($in['id'] ?? 0);
  $prenom = trim((string)($in['prenom'] ?? '')); preg_match('/^.{0,60}/us', $prenom, $m); $prenom = $m[0] ?? '';
  $d = preg_replace('/\D/', '', (string)($in['phone'] ?? ''));
  if (strpos($d, '00') === 0) $d = substr($d, 2);
  if (strlen($d) === 8) $d = '228' . $d;
  if (($in['consent'] ?? false) !== true) out(['error'=>'Coche la case pour continuer.'], 400);
  if ($prenom === '' || strlen($d) < 8 || strlen($d) > 15) out(['error'=>'Prénom et numéro WhatsApp valides, s\'il te plaît.'], 400);
  $st = $pdo->prepare("UPDATE plays SET prenom=?, phone=?, consent=1 WHERE id=?");
  $st->execute([$prenom, $d, $id]);
  if (!$st->rowCount()) out(['error'=>'Partie introuvable.'], 404);
  out(['code'=>sprintf('CM-%04d', $id)]);
}
out(['error'=>'action inconnue'], 400);
