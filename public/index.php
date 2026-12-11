<?php $D = require __DIR__ . '/../src/data.php'; ?>
<!doctype html>
<html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Cap Master · ESIG</title>
<style>
:root{--nuit:#10163A;--ambre:#FFB800;--blanc:#fff;--menthe:#2EC4A0;--gris:#C9CEE8}
*{box-sizing:border-box}[hidden]{display:none!important}
body{margin:0;min-height:100vh;background:var(--nuit);color:var(--blanc);font-family:"Trebuchet MS",system-ui,sans-serif}
section{min-height:100vh;padding:24px;display:flex;flex-direction:column;justify-content:center;gap:18px;max-width:760px;margin:auto}
h1{font-size:clamp(40px,10vw,84px);line-height:1;margin:0;font-weight:800;letter-spacing:-1px}
h2{font-size:clamp(28px,6vw,44px);margin:0;line-height:1.1}
p{margin:0;font-size:20px;color:var(--gris)}
button{font:inherit;border:0;border-radius:20px;cursor:pointer;min-height:64px;padding:16px 24px;font-weight:800;font-size:24px}
button:focus-visible,input:focus-visible{outline:4px solid var(--menthe);outline-offset:2px}
.go{background:var(--ambre);color:var(--nuit);font-size:32px;min-height:92px}
.opt{background:var(--blanc);color:var(--nuit);min-height:28vh;font-size:clamp(26px,6vw,40px)}
.opt.b{background:var(--ambre)}
.dots{display:flex;gap:8px}.dots i{flex:1;height:10px;border-radius:5px;background:#2A3270}.dots i.on{background:var(--ambre)}
.fr{background:#1D2559;color:var(--blanc);border:3px solid var(--gris)}
.card{background:var(--blanc);color:var(--nuit);border-radius:24px;padding:24px;display:flex;flex-direction:column;gap:10px}
.card h2{font-size:clamp(30px,7vw,52px)}.card p{color:#3A4170}
.box{border:3px solid var(--ambre);border-radius:20px;padding:16px;font-size:20px;line-height:1.35}
input[type=text],input[type=tel]{width:100%;padding:16px;border-radius:14px;border:3px solid var(--gris);font:inherit;font-size:22px;color:var(--nuit)}
label.c{display:flex;gap:12px;align-items:flex-start;font-size:17px;color:var(--gris)}
label.c input{width:28px;height:28px;flex:none}
.err{color:#FF8FA3;font-size:18px;min-height:22px}
.link{background:none;color:var(--gris);font-size:18px;min-height:44px;text-decoration:underline;font-weight:400}
@media (prefers-reduced-motion:no-preference){.go{animation:p 2s ease-in-out infinite}@keyframes p{50%{transform:scale(1.03)}}}
</style></head><body>

<section id="start">
  <h1>Quel master est fait pour toi ?</h1>
  <p>5 choix · 90 secondes · ton résultat tout de suite</p>
  <button class="go" id="play">Jouer</button>
  <p id="count"></p>
</section>

<section id="q" hidden>
  <div class="dots" id="dots"></div>
  <h2 id="qt"></h2>
  <button class="opt" id="qa"></button>
  <button class="opt b" id="qb"></button>
</section>

<section id="fr" hidden>
  <div class="dots"><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i></div>
  <h2>Qu'est-ce qui te retient le plus ?</h2>
  <?php foreach ($D['freins'] as $k=>$v): ?>
  <button class="fr" data-f="<?= $k ?>"><?= htmlspecialchars($v) ?></button>
  <?php endforeach; ?>
</section>

<section id="res" hidden>
  <div class="card">
    <p>Ton master n°1</p>
    <h2 id="r1"></h2><p id="r1t"></p>
    <p id="r2"></p>
  </div>
  <div class="box" id="ans"></div>
  <div class="box" id="date"></div>
  <h2 style="font-size:26px">Réserve ton échange de 10 min avec l'équipe</h2>
  <input type="text" id="prenom" placeholder="Ton prénom" autocomplete="off" maxlength="60">
  <input type="tel" id="phone" placeholder="Ton numéro WhatsApp" autocomplete="off">
  <label class="c"><input type="checkbox" id="ok"><span>J'accepte que l'ESIG garde mon prénom et mon numéro pour me rappeler au sujet de mon résultat. Rien d'autre.</span></label>
  <div class="err" id="err"></div>
  <button class="go" id="send" style="font-size:26px;min-height:76px">Réserver mon échange</button>
  <button class="link" id="skip">Je ne laisse pas mon numéro</button>
</section>

<section id="thx" hidden>
  <h1>Merci <span id="tn"></span> !</h1>
  <div class="card"><p>Montre ce code à l'équipe du stand</p><h2 id="code"></h2><p id="tm"></p></div>
  <button class="go" id="again" style="font-size:26px;min-height:76px">Terminer</button>
</section>

<script>
const D=<?= json_encode($D, JSON_UNESCAPED_UNICODE) ?>;
const $=s=>document.querySelector(s), fmt=n=>n.toLocaleString('fr-FR');
let i,score,frein,playId,f1,f2,idle;
const api=(a,b)=>fetch('api.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({a,...b})}).then(r=>r.json().then(j=>({ok:r.ok,...j})));
function show(id){document.querySelectorAll('section').forEach(s=>s.hidden=s.id!==id);window.scrollTo(0,0)}
function reset(){show('start');loadCount()}
function bump(){clearTimeout(idle);if(!$('#start').hidden)return;idle=setTimeout(reset,75000)}
['pointerdown','keydown'].forEach(e=>addEventListener(e,bump));
function loadCount(){fetch('api.php?a=stats').then(r=>r.json()).then(s=>{$('#count').textContent=s.plays>0?s.plays+' visiteurs ont déjà joué':''}).catch(()=>{})}
function ask(){
  const q=D.questions[i];$('#qt').textContent=q.t;$('#qa').textContent=q.a[0];$('#qb').textContent=q.b[0];
  $('#dots').innerHTML=D.questions.map((_,k)=>'<i class="'+(k<=i?'on':'')+'"></i>').join('');
}
function pick(side){
  for(const[k,v]of Object.entries(D.questions[i][side][1]))score[k]=(score[k]||0)+v;
  i++; i<D.questions.length?ask():show('fr');
}
function answer(f){
  const x=D.facts;
  return {cout:`Inscription ${fmt(x.inscription)} + scolarité ${fmt(x.scolarite)} = ${fmt(x.inscription+x.scolarite)} ${x.devise}. Facilités de paiement : à confirmer par l'ESIG.`,
    temps:"Rythme et horaires des cours : à confirmer par l'ESIG. L'équipe te répond sur place.",
    travail:"Suivre le master en travaillant : à confirmer par l'ESIG. L'équipe te répond sur place.",
    doute:"Tes réponses pointent vers ces deux masters. 10 minutes avec l'équipe te diront si c'est vrai pour toi."}[f];
}
function result(){
  const ids=Object.keys(D.filieres), r=ids.sort((a,b)=>(score[b]||0)-(score[a]||0));
  f1=r[0];f2=r[1];
  $('#r1').textContent=D.filieres[f1][0];$('#r1t').textContent=D.filieres[f1][1];
  $('#r2').textContent='Aussi pour toi : '+D.filieres[f2][0];
  $('#ans').textContent=answer(frein);
  $('#date').textContent='Date à retenir : '+D.facts.date+" (à confirmer par l'ESIG)";
  ['#prenom','#phone'].forEach(s=>$(s).value='');$('#ok').checked=false;$('#err').textContent='';
  show('res');
  api('play',{f1,f2,frein}).then(j=>{playId=j.id});
}
$('#play').onclick=()=>{i=0;score={};ask();show('q');bump()};
$('#qa').onclick=()=>pick('a');$('#qb').onclick=()=>pick('b');
document.querySelectorAll('.fr').forEach(b=>b.onclick=()=>{frein=b.dataset.f;result()});
$('#skip').onclick=reset;$('#again').onclick=reset;
$('#send').onclick=()=>{
  $('#err').textContent='';
  api('lead',{id:playId,prenom:$('#prenom').value,phone:$('#phone').value,consent:$('#ok').checked}).then(j=>{
    if(!j.ok){$('#err').textContent=j.error||'Erreur, réessaie.';return}
    $('#tn').textContent=$('#prenom').value.trim();$('#code').textContent=j.code;
    $('#tm').textContent="L'ESIG te rappelle au sujet de : "+D.filieres[f1][0];show('thx');
  }).catch(()=>{$('#err').textContent='Connexion perdue. Réessaie ou parle à l’équipe.'});
};
reset();setInterval(()=>{if(!$('#start').hidden)loadCount()},15000);
</script></body></html>
