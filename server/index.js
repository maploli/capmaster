import express from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { db } from './db.js';
import { filieres, freins, questions } from './config.js';

const app = express();
const port = Number(process.env.PORT || 8080);
const standPin = process.env.STAND_PIN || 'esig2026';
const standTokens = new Set();

app.use(express.json({ limit: '64kb' }));

app.get('/api/config', (_req, res) => {
  res.json({ filieres, freins, questions, facts: {
    inscription: 100000,
    scolarite: 650000,
    devise: 'FCFA',
    rentreeM1: '14 décembre 2026',
    debutCours: '18 h 00',
  } });
});

app.post('/api/event', (req, res) => {
  const allowed = new Set(['landing', 'play_start', 'question_answered', 'result_viewed', 'lead_form_opened', 'lead_submitted', 'lead_skipped']);
  const stage = String(req.body?.stage || '');
  const playId = Number(req.body?.playId || 0) || null;
  if (!allowed.has(stage)) return res.status(400).json({ error: 'Événement inconnu.' });
  db.prepare('INSERT INTO events(play_id, stage) VALUES (?, ?)').run(playId, stage);
  res.status(204).end();
});

app.post('/api/play', (req, res) => {
  const f1 = String(req.body?.f1 || '');
  const f2 = String(req.body?.f2 || '');
  const f3 = String(req.body?.f3 || '');
  const frein = String(req.body?.frein || '');
  if (!filieres[f1] || !filieres[f2] || !filieres[f3] || new Set([f1, f2, f3]).size !== 3 || !freins[frein]) {
    return res.status(400).json({ error: 'Réponse invalide.' });
  }
  const result = db.prepare('INSERT INTO plays(f1, f2, f3, frein) VALUES (?, ?, ?, ?)').run(f1, f2, f3, frein);
  const playId = Number(result.lastInsertRowid);
  res.status(201).json({ id: playId });
});

app.post('/api/lead', (req, res) => {
  const id = Number(req.body?.id || 0);
  const prenom = String(req.body?.prenom || '').trim().slice(0, 60);
  let phone = String(req.body?.phone || '').replace(/\D/g, '');
  if (phone.startsWith('00')) phone = phone.slice(2);
  if (/^\d{8}$/.test(phone)) phone = `228${phone}`;
  if (req.body?.consent !== true) return res.status(400).json({ error: 'Coche la case pour continuer.' });
  if (!prenom || !/^\d{8,15}$/.test(phone)) {
    return res.status(400).json({ error: 'Prénom et numéro WhatsApp valides, s’il te plaît.' });
  }
  const result = db.prepare('UPDATE plays SET prenom=?, phone=?, consent=1 WHERE id=?').run(prenom, phone, id);
  if (!result.changes) return res.status(404).json({ error: 'Partie introuvable.' });
  db.prepare('INSERT INTO events(play_id, stage) VALUES (?, ?)').run(id, 'lead_submitted');
  res.json({ code: `CM-${String(id).padStart(4, '0')}` });
});

app.get('/api/stats', (_req, res) => {
  const plays = db.prepare('SELECT COUNT(*) AS n FROM plays').get().n;
  const resultsViewed = db.prepare("SELECT COUNT(*) AS n FROM events WHERE stage='result_viewed'").get().n;
  const leads = db.prepare("SELECT COUNT(*) AS n FROM plays WHERE consent=1 AND phone<>''").get().n;
  const submitted = db.prepare("SELECT COUNT(*) AS n FROM events WHERE stage='lead_submitted'").get().n;
  res.json({ plays, resultsViewed, leads, submitted });
});

function standAuth(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  if (!token || !standTokens.has(token)) return res.status(401).json({ error: 'Accès requis.' });
  next();
}

app.post('/api/stand/login', (req, res) => {
  const pin = String(req.body?.pin || '');
  if (!crypto.timingSafeEqual(Buffer.from(pin.padEnd(256, '\0').slice(0, 256)), Buffer.from(standPin.padEnd(256, '\0').slice(0, 256)))) {
    return res.status(401).json({ error: 'Code incorrect.' });
  }
  const token = crypto.randomBytes(24).toString('hex');
  standTokens.add(token);
  res.json({ token });
});

app.post('/api/stand/logout', standAuth, (req, res) => {
  standTokens.delete(req.headers.authorization.replace(/^Bearer /, ''));
  res.status(204).end();
});

app.get('/api/stand/dashboard', standAuth, (_req, res) => {
  const statuses = ['a_rappeler', 'rappele', 'interesse', 'inscrit', 'pas_interesse'];
  const leads = db.prepare("SELECT * FROM plays WHERE consent=1 AND phone<>'' ORDER BY id DESC").all();
  const plays = db.prepare('SELECT COUNT(*) AS n FROM plays').get().n;
  const resultsViewed = db.prepare("SELECT COUNT(*) AS n FROM events WHERE stage='result_viewed'").get().n;
  const leadsCount = leads.length;
  const conversion = resultsViewed ? Math.round(leadsCount * 100 / resultsViewed) : 0;
  const freinsCount = db.prepare('SELECT frein, COUNT(*) AS count FROM plays GROUP BY frein ORDER BY count DESC').all();
  const mastersCount = db.prepare('SELECT f1, COUNT(*) AS count FROM plays GROUP BY f1 ORDER BY count DESC').all();
  const eventLabels = {
    landing: 'Arrivée',
    play_start: 'Jeu commencé',
    question_answered: 'Réponse donnée',
    result_viewed: 'Résultat affiché',
    lead_form_opened: 'Formulaire affiché',
    lead_submitted: 'Contact accordé',
    lead_skipped: 'Contact refusé',
  };
  const funnel = db.prepare("SELECT stage, COUNT(*) AS count FROM events GROUP BY stage")
    .all()
    .map((item) => ({ ...item, label: eventLabels[item.stage] || item.stage }));
  res.json({ leads, plays, resultsViewed, leadsCount, conversion, freinsCount, mastersCount, funnel, statuses, masters: Object.fromEntries(Object.entries(filieres).map(([key, value]) => [key, value[0]])) });
});

app.patch('/api/stand/status', standAuth, (req, res) => {
  const id = Number(req.body?.id || 0);
  const statuses = new Set(['a_rappeler', 'rappele', 'interesse', 'inscrit', 'pas_interesse']);
  const statut = String(req.body?.statut || '');
  if (!statuses.has(statut)) return res.status(400).json({ error: 'Statut invalide.' });
  db.prepare('UPDATE plays SET statut=? WHERE id=?').run(statut, id);
  res.status(204).end();
});

app.post('/api/stand/purge', standAuth, (_req, res) => {
  db.exec('DELETE FROM events; DELETE FROM plays;');
  res.status(204).end();
});

const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/.*/, (_req, res) => res.sendFile(path.join(distDir, 'index.html')));
}

app.listen(port, '0.0.0.0', () => {
  console.log(`Cap Master: http://0.0.0.0:${port}`);
});
