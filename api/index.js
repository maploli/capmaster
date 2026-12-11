import express from 'express';
import crypto from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { filieres, freins, questions } from '../server/config.js';

const app = express();
app.use(express.json({ limit: '64kb' }));

const standPin = process.env.STAND_PIN;
if (!standPin) throw new Error('STAND_PIN doit être configuré dans les variables Vercel.');
const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;
let schemaReady;

async function ensureSchema() {
  if (!sql) throw new Error('DATABASE_URL n’est pas configurée');
  if (!schemaReady) {
    schemaReady = (async () => {
      await sql`CREATE TABLE IF NOT EXISTS plays (
        id SERIAL PRIMARY KEY,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        f1 TEXT, f2 TEXT, f3 TEXT, frein TEXT,
        prenom TEXT, phone TEXT, consent INTEGER NOT NULL DEFAULT 0,
        statut TEXT NOT NULL DEFAULT 'a_rappeler'
      )`;
      await sql`CREATE TABLE IF NOT EXISTS events (
        id SERIAL PRIMARY KEY,
        play_id INTEGER REFERENCES plays(id) ON DELETE CASCADE,
        stage TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`;
    })();
  }
  await schemaReady;
}

function standToken() {
  return crypto.createHmac('sha256', standPin).update('cap-master-stand').digest('hex');
}

function standAuth(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '') || '';
  const expected = standToken();
  const ok = token.length === expected.length && crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected));
  if (!ok) return res.status(401).json({ error: 'Accès requis.' });
  next();
}

app.get('/api/config', (_req, res) => res.json({
  filieres, freins, questions,
  facts: { inscription: 100000, scolarite: 650000, devise: 'FCFA', rentreeM1: '14 décembre 2026', debutCours: '18 h 00' },
}));

app.post('/api/event', async (req, res) => {
  try {
    await ensureSchema();
    const allowed = new Set(['landing', 'play_start', 'question_answered', 'result_viewed', 'lead_form_opened', 'lead_submitted', 'lead_skipped']);
    const stage = String(req.body?.stage || '');
    const playId = Number(req.body?.playId || 0) || null;
    if (!allowed.has(stage)) return res.status(400).json({ error: 'Événement inconnu.' });
    await sql`INSERT INTO events(play_id, stage) VALUES (${playId}, ${stage})`;
    res.status(204).end();
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/play', async (req, res) => {
  try {
    await ensureSchema();
    const f1 = String(req.body?.f1 || ''), f2 = String(req.body?.f2 || ''), f3 = String(req.body?.f3 || ''), frein = String(req.body?.frein || '');
    if (!filieres[f1] || !filieres[f2] || !filieres[f3] || new Set([f1, f2, f3]).size !== 3 || !freins[frein]) return res.status(400).json({ error: 'Réponse invalide.' });
    const rows = await sql`INSERT INTO plays(f1, f2, f3, frein) VALUES (${f1}, ${f2}, ${f3}, ${frein}) RETURNING id`;
    res.status(201).json({ id: Number(rows[0].id) });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/lead', async (req, res) => {
  try {
    await ensureSchema();
    const id = Number(req.body?.id || 0);
    let prenom = String(req.body?.prenom || '').trim().slice(0, 60);
    let phone = String(req.body?.phone || '').replace(/\D/g, '');
    if (phone.startsWith('00')) phone = phone.slice(2);
    if (/^\d{8}$/.test(phone)) phone = `228${phone}`;
    if (req.body?.consent !== true) return res.status(400).json({ error: 'Coche la case pour continuer.' });
    if (!prenom || !/^\d{8,15}$/.test(phone)) return res.status(400).json({ error: 'Prénom et numéro WhatsApp valides, s’il te plaît.' });
    const rows = await sql`UPDATE plays SET prenom=${prenom}, phone=${phone}, consent=1 WHERE id=${id} RETURNING id`;
    if (!rows.length) return res.status(404).json({ error: 'Partie introuvable.' });
    await sql`INSERT INTO events(play_id, stage) VALUES (${id}, 'lead_submitted')`;
    res.json({ code: `CM-${String(id).padStart(4, '0')}` });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.get('/api/stats', async (_req, res) => {
  try {
    await ensureSchema();
    const [plays] = await sql`SELECT COUNT(*)::int AS n FROM plays`;
    const [resultsViewed] = await sql`SELECT COUNT(*)::int AS n FROM events WHERE stage='result_viewed'`;
    const [leads] = await sql`SELECT COUNT(*)::int AS n FROM plays WHERE consent=1 AND phone<>''`;
    const [submitted] = await sql`SELECT COUNT(*)::int AS n FROM events WHERE stage='lead_submitted'`;
    res.json({ plays: plays.n, resultsViewed: resultsViewed.n, leads: leads.n, submitted: submitted.n });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/stand/login', (req, res) => {
  const pin = String(req.body?.pin || '').trim();
  if (pin.length !== standPin.length) return res.status(401).json({ error: 'Code incorrect.' });
  if (!crypto.timingSafeEqual(Buffer.from(pin), Buffer.from(standPin))) return res.status(401).json({ error: 'Code incorrect.' });
  res.json({ token: standToken() });
});
app.post('/api/stand/logout', standAuth, (_req, res) => res.status(204).end());

app.get('/api/stand/dashboard', standAuth, async (_req, res) => {
  try {
    await ensureSchema();
    const leads = await sql`SELECT * FROM plays WHERE consent=1 AND phone<>'' ORDER BY id DESC`;
    const [plays] = await sql`SELECT COUNT(*)::int AS n FROM plays`;
    const [resultsViewed] = await sql`SELECT COUNT(*)::int AS n FROM events WHERE stage='result_viewed'`;
    const freinsCount = await sql`SELECT frein, COUNT(*)::int AS count FROM plays GROUP BY frein ORDER BY count DESC`;
    const mastersCount = await sql`SELECT f1, COUNT(*)::int AS count FROM plays GROUP BY f1 ORDER BY count DESC`;
    const funnelRows = await sql`SELECT stage, COUNT(*)::int AS count FROM events GROUP BY stage`;
    const eventLabels = { landing: 'Arrivée', play_start: 'Jeu commencé', question_answered: 'Réponse donnée', result_viewed: 'Résultat affiché', lead_form_opened: 'Formulaire affiché', lead_submitted: 'Contact accordé', lead_skipped: 'Contact refusé' };
    const funnel = funnelRows.map((item) => ({ ...item, label: eventLabels[item.stage] || item.stage }));
    const conversion = resultsViewed.n ? Math.round(leads.length * 100 / resultsViewed.n) : 0;
    res.json({
      leads, plays: plays.n, resultsViewed: resultsViewed.n, leadsCount: leads.length, conversion, freinsCount, mastersCount, funnel,
      statuses: ['a_rappeler', 'rappele', 'interesse', 'inscrit', 'pas_interesse'],
      masters: Object.fromEntries(Object.entries(filieres).map(([key, value]) => [key, value[0]])),
    });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.patch('/api/stand/status', standAuth, async (req, res) => {
  try {
    await ensureSchema();
    const id = Number(req.body?.id || 0);
    const statut = String(req.body?.statut || '');
    if (!['a_rappeler', 'rappele', 'interesse', 'inscrit', 'pas_interesse'].includes(statut)) return res.status(400).json({ error: 'Statut invalide.' });
    await sql`UPDATE plays SET statut=${statut} WHERE id=${id}`;
    res.status(204).end();
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/stand/purge', standAuth, async (_req, res) => {
  try { await ensureSchema(); await sql`DELETE FROM events`; await sql`DELETE FROM plays`; res.status(204).end(); }
  catch (error) { res.status(500).json({ error: error.message }); }
});

export default app;
