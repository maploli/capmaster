<?php
session_start();
require __DIR__ . '/../src/db.php';
$cfg = require __DIR__ . '/../src/config.php';
$D = require __DIR__ . '/../src/data.php';
$h = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
if (isset($_POST['pin'])) { if (hash_equals($cfg['pin'], $_POST['pin'])) $_SESSION['ok'] = 1; else $bad = 1; }
if (isset($_GET['out'])) { session_destroy(); header('Location: stand.php'); exit; }
if (empty($_SESSION['ok'])) { ?>
<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Stand · Cap Master</title>
<body style="font-family:system-ui;max-width:360px;margin:15vh auto;padding:16px">
<h2>Page Stand</h2><form method="post"><input name="pin" type="password" placeholder="Code" autofocus style="font-size:20px;padding:10px;width:100%">
<?php if (!empty($bad)) echo '<p style="color:#b00">Code incorrect.</p>'; ?>
<button style="margin-top:12px;font-size:20px;padding:10px 20px">Entrer</button></form></body>
<?php exit; }
$pdo = db();
$S = ['a_rappeler'=>'À rappeler','rappele'=>'Rappelé','interesse'=>'Intéressé','inscrit'=>'Inscrit','pas_interesse'=>'Pas intéressé'];
if (isset($_POST['id'], $_POST['statut']) && isset($S[$_POST['statut']]))
  $pdo->prepare("UPDATE plays SET statut=? WHERE id=?")->execute([$_POST['statut'], (int)$_POST['id']]);
if (!empty($_POST['purge'])) $pdo->exec("DELETE FROM plays; DELETE FROM sqlite_sequence WHERE name='plays'");
$leads = $pdo->query("SELECT * FROM plays WHERE consent=1 AND phone<>'' ORDER BY id DESC")->fetchAll(PDO::FETCH_ASSOC);
$plays = (int)$pdo->query("SELECT COUNT(*) FROM plays")->fetchColumn();
$n = count($leads); $taux = $plays ? round(100 * $n / $plays) : 0;
$cnt = fn($col) => $pdo->query("SELECT $col k, COUNT(*) c FROM plays GROUP BY $col ORDER BY c DESC")->fetchAll(PDO::FETCH_KEY_PAIR);
$fr = $cnt('frein'); $fi = $cnt('f1');
?>
<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Stand · Cap Master</title>
<style>body{font-family:system-ui;margin:0;padding:16px;max-width:1000px;margin:auto}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ddd;padding:8px;text-align:left;font-size:15px}
.k{display:flex;gap:12px;flex-wrap:wrap;margin:12px 0}.k div{background:#10163A;color:#fff;border-radius:12px;padding:12px 18px}.k b{font-size:28px;display:block}
a.b,button{padding:8px 12px;border-radius:8px;border:1px solid #10163A;background:#fff;cursor:pointer;text-decoration:none;color:#10163A;font-size:14px}</style>
<h2>Cap Master · Stand</h2>
<div class="k"><div><b><?= $plays ?></b>parties jouées</div><div><b><?= $n ?></b>contacts avec accord</div><div><b><?= $taux ?> %</b>taux d'engagement</div></div>
<p><b>Freins :</b> <?php foreach ($fr as $k=>$c) echo $h($D['freins'][$k] ?? $k) . " ($c) · "; ?>
<br><b>Masters conseillés n°1 :</b> <?php foreach ($fi as $k=>$c) echo $h($D['filieres'][$k][0] ?? $k) . " ($c) · "; ?></p>
<p><a class="b" href="">Actualiser</a> <a class="b" href="?out=1">Quitter</a></p>
<table><tr><th>Code</th><th>Prénom</th><th>Master</th><th>Frein</th><th>Statut</th><th>WhatsApp</th></tr>
<?php foreach ($leads as $l):
  $msg = "Bonjour {$l['prenom']}, ici l'ESIG Global Success (Foire de Lomé). Ton profil Cap Master : {$D['filieres'][$l['f1']][0]}. Quand es-tu disponible pour ton échange de 10 minutes ?"; ?>
<tr><td><?= sprintf('CM-%04d', $l['id']) ?></td><td><?= $h($l['prenom']) ?></td><td><?= $h($D['filieres'][$l['f1']][0]) ?></td><td><?= $h($D['freins'][$l['frein']]) ?></td>
<td><form method="post"><input type="hidden" name="id" value="<?= $l['id'] ?>"><select name="statut" onchange="this.form.submit()"><?php foreach ($S as $k=>$v) echo "<option value=\"$k\"" . ($k === $l['statut'] ? ' selected' : '') . ">$v</option>"; ?></select></form></td>
<td><a class="b" target="_blank" rel="noopener" href="https://wa.me/<?= $h($l['phone']) ?>?text=<?= rawurlencode($msg) ?>">Écrire</a></td></tr>
<?php endforeach; if (!$leads) echo '<tr><td colspan="6">Aucun contact pour le moment.</td></tr>'; ?></table>
<form method="post" style="margin-top:32px" onsubmit="return confirm('Supprimer TOUTES les données (parties et contacts) ?')"><input type="hidden" name="purge" value="1"><button>Vider toutes les données (avant la foire)</button></form>
</html>
