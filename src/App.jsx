import React, { useEffect, useMemo, useRef, useState } from 'react';

const api = async (path, options = {}) => {
  const response = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('json') ? await response.json() : null;
  if (!response.ok) throw new Error(data?.error || 'Erreur réseau.');
  return data;
};

const event = (stage, playId) => {
  api('/api/event', { method: 'POST', body: JSON.stringify({ stage, playId }) }).catch(() => {});
};

const shuffled = (items) => {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
};

function VisitorApp() {
  const [config, setConfig] = useState(null);
  const [screen, setScreen] = useState('start');
  const [roundQuestions, setRoundQuestions] = useState([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [responses, setResponses] = useState([]);
  const [frein, setFrein] = useState('');
  const [playId, setPlayId] = useState(null);
  const [ranking, setRanking] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [prenom, setPrenom] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const [savingChoice, setSavingChoice] = useState(false);
  const [code, setCode] = useState('');
  const [stats, setStats] = useState(null);
  const idleTimer = useRef(null);

  useEffect(() => {
    api('/api/config').then(setConfig);
    event('landing');
    const refresh = () => api('/api/stats').then(setStats).catch(() => {});
    refresh();
    const timer = setInterval(refresh, 15000);
    return () => clearInterval(timer);
  }, []);

  const resetIdle = () => {
    clearTimeout(idleTimer.current);
    if (screen === 'start') idleTimer.current = setTimeout(reset, 75000);
  };

  useEffect(() => {
    window.addEventListener('pointerdown', resetIdle);
    window.addEventListener('keydown', resetIdle);
    return () => {
      window.removeEventListener('pointerdown', resetIdle);
      window.removeEventListener('keydown', resetIdle);
      clearTimeout(idleTimer.current);
    };
  });

  useEffect(() => {
    if (screen === 'engage' && playId) event('lead_form_opened', playId);
  }, [screen, playId]);

  const reset = () => {
    setScreen('start');
    setQuestionIndex(0);
    setResponses([]);
    setFrein('');
    setPlayId(null);
    setRanking([]);
    setRecommendations([]);
    setPrenom('');
    setPhone('');
    setConsent(false);
    setError('');
    setCode('');
    setSavingChoice(false);
  };

  const start = () => {
    setError('');
    const selected = shuffled(config.questions).slice(0, 5).map((question) => {
      const options = shuffled(question.options);
      return { ...question, options };
    });
    setRoundQuestions(selected);
    setQuestionIndex(0);
    setResponses([]);
    setScreen('questions');
    event('play_start');
  };

  const answer = (option) => {
    setResponses([...responses, { label: option.label, scores: option.scores }]);
    event('question_answered', playId);
    if (questionIndex + 1 < roundQuestions.length) setQuestionIndex(questionIndex + 1);
    else setScreen('frein');
  };

  const finish = (chosenFrein) => {
    setFrein(chosenFrein);
    const potential = Object.fromEntries(Object.keys(config.filieres).map((id) => [id, 0]));
    for (const question of roundQuestions) {
      const maxForQuestion = {};
      for (const option of question.options) {
        for (const [id, points] of Object.entries(option.scores)) {
          maxForQuestion[id] = Math.max(maxForQuestion[id] || 0, points);
        }
      }
      for (const [id, points] of Object.entries(maxForQuestion)) potential[id] += points;
    }
    const scores = Object.fromEntries(Object.keys(config.filieres).map((id) => [id, 0]));
    for (const response of responses) {
      for (const [id, points] of Object.entries(response.scores)) scores[id] += points;
    }
    const ranked = Object.keys(config.filieres)
      .filter((id) => scores[id] > 0 && potential[id] > 0)
      .map((id) => ({ id, fit: scores[id] / potential[id], tie: Math.random() }))
      .sort((a, b) => b.fit - a.fit || b.tie - a.tie);
    if (ranked.length < 3) {
      setError('Je n’ai pas assez d’éléments pour suggérer trois filières. Recommence le jeu.');
      setScreen('start');
      return;
    }
    setRecommendations(ranked.slice(0, 3).map((item) => item.id));
    setScreen('result');
    event('result_viewed');
  };

  const chooseRecommendation = async (id) => {
    if (savingChoice) return;
    setError('');
    setSavingChoice(true);
    const alternatives = recommendations.filter((item) => item !== id);
    setRanking([id, ...alternatives]);
    try {
      const result = await api('/api/play', {
        method: 'POST',
        body: JSON.stringify({ f1: id, f2: alternatives[0], f3: alternatives[1], frein }),
      });
      setPlayId(result.id);
      setScreen('engage');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingChoice(false);
    }
  };

  const submitLead = async () => {
    setError('');
    try {
      if (!playId) throw new Error('Résultat en préparation. Réessaie dans une seconde.');
      const result = await api('/api/lead', {
        method: 'POST',
        body: JSON.stringify({ id: playId, prenom, phone, consent }),
      });
      setCode(result.code);
      setScreen('thanks');
    } catch (err) {
      setError(err.message);
    }
  };

  const skip = () => {
    event('lead_skipped', playId);
    reset();
  };

  if (!config) return <main className="screen loading">Chargement…</main>;

  const answerText = {
    cout: `Les montants communiqués sont ${config.facts.inscription.toLocaleString('fr-FR')} FCFA pour l’inscription et ${config.facts.scolarite.toLocaleString('fr-FR')} FCFA de scolarité en Master 1. Les modalités et autres frais éventuels sont à confirmer par l’ESIG.`,
    temps: 'Rythme et horaires des cours : à confirmer par l’ESIG. L’équipe te répond sur place.',
    travail: 'Suivre le master en travaillant : à confirmer par l’ESIG. L’équipe te répond sur place.',
    doute: 'Tes préférences font ressortir une piste à explorer. Dix minutes avec l’équipe peuvent t’aider à vérifier si elle te correspond.',
  };

  return (
    <>
      {screen === 'start' && (
        <main className="screen start">
          <p className="eyebrow">ESIG GLOBAL SUCCESS <span>·</span> FOIRE TOGO 2000</p>
          <h1>Et si ton prochain défi était <span className="start-accent">un master&nbsp;?</span></h1>
          <p className="lead">Explore les masters de l’ESIG à travers 5 questions rapides sur tes préférences. Découvre 3 pistes et choisis celle que tu veux discuter avec l’équipe.</p>
          <p className="start-note">Pas de bonne ou de mauvaise réponse : tu choisis ensuite la piste que tu veux discuter.</p>
          <button className="primary giant" onClick={start}>Découvrir les pistes de master</button>
          {stats && <p className="count">
            {(stats.resultsViewed ?? stats.plays) > 0
              ? stats.resultsViewed !== undefined
                ? `${stats.resultsViewed} ${stats.resultsViewed === 1 ? 'personne a' : 'personnes ont'} déjà vu ses pistes`
                : `${stats.plays} ${stats.plays === 1 ? 'personne a' : 'personnes ont'} déjà choisi une piste`
              : 'Première partie'}
          </p>}
          <a className="stand-link" href="#stand">Accès équipe</a>
        </main>
      )}

      {screen === 'questions' && (
        <main className="screen question">
          <Progress total={roundQuestions.length} current={questionIndex} />
          <p className="question-count">Question {questionIndex + 1} sur {roundQuestions.length} · à chaque partie, un tirage différent</p>
          <h2>{roundQuestions[questionIndex].text}</h2>
          <div className="choices question-options">
            {roundQuestions[questionIndex].options.map((option, index) => (
              <button className={`choice ${index === 1 ? 'amber' : ''}`} key={option.label} onClick={() => answer(option)}>{option.label}</button>
            ))}
          </div>
        </main>
      )}

      {screen === 'frein' && (
        <main className="screen frein">
          <Progress total={roundQuestions.length} current={roundQuestions.length - 1} />
          <h2>Qu’est-ce qui te retient le plus&nbsp;?</h2>
          <div className="choices list">
            {Object.entries(config.freins).map(([key, label]) => (
              <button className="choice dark" key={key} onClick={() => finish(key)}>{label}</button>
            ))}
          </div>
        </main>
      )}

      {screen === 'result' && (
        <main className="screen result">
          <p className="kicker">TON PARCOURS, TROIS PISTES À EXPLORER</p>
          <h2>Laquelle veux-tu creuser avec l’ESIG&nbsp;?</h2>
          <p className="result-intro">Le jeu rapproche tes préférences des intitulés de masters. Ce n’est ni un test d’aptitude ni une décision d’orientation.</p>
          <div className="recommendations">
            {recommendations.map((id, index) => {
              const selectedPreferences = responses
                .filter((response) => response.scores[id])
                .map((response) => response.label);
              return <article className="recommendation" key={id}>
                <p className="recommendation-rank">{index === 0 ? 'PISTE LA PLUS PROCHE' : `AUTRE PISTE · ${index + 1}`}</p>
                <h3>{config.filieres[id][0]}</h3>
                <p>{config.filieres[id][1]}</p>
                <p className="filiere-source">{config.filieres[id][2]}</p>
                <p className="response-summary"><strong>Ce qui la fait ressortir :</strong> {selectedPreferences.length ? selectedPreferences.join(' · ') : 'tes préférences exprimées'}</p>
                <button className="primary" disabled={savingChoice} onClick={() => chooseRecommendation(id)}>{savingChoice ? 'Enregistrement…' : 'Explorer cette piste'}</button>
              </article>;
            })}
          </div>
          <p className="result-note">Tu gardes le choix : l’équipe pourra confirmer le contenu et les conditions réelles de chaque master.</p>
          <p className="error" role="alert">{error}</p>
          <button className="text-button" onClick={reset}>Recommencer</button>
        </main>
      )}

      {screen === 'engage' && (
        <main className="screen result">
          <div className="result-card">
            <p className="kicker">TA PISTE À EXPLORER AVEC L’ESIG</p>
            <h2>{config.filieres[ranking[0]][0]}</h2>
            <p>{config.filieres[ranking[0]][1]}</p>
            <p className="filiere-source">{config.filieres[ranking[0]][2]}</p>
            <p className="alternate">Deux autres pistes ressortent aussi : <strong>{config.filieres[ranking[1]][0]}</strong> et <strong>{config.filieres[ranking[2]][0]}</strong>.</p>
            <p className="response-summary"><strong>Ton point à éclaircir :</strong> {answerText[frein]}</p>
          </div>
          <div className="box">
            <strong>Repères communiqués :</strong> rentrée du Master 1 le {config.facts.rentreeM1} ; les cours commencent à {config.facts.debutCours}.<br />
            Inscription : {config.facts.inscription.toLocaleString('fr-FR')} FCFA · scolarité Master 1 : {config.facts.scolarite.toLocaleString('fr-FR')} FCFA.<br />
            <small>Modalités de paiement, conditions d’entrée et contenu du master : à confirmer par l’ESIG.</small>
          </div>
          <div className="box"><strong>Prochain pas, sans engagement d’inscription :</strong> demande un échange de 10 minutes avec l’équipe pour vérifier si cette piste et les conditions te conviennent.</div>
          <form onSubmit={(e) => { e.preventDefault(); submitLead(); }}>
            <input value={prenom} onChange={(e) => setPrenom(e.target.value)} placeholder="Ton prénom" maxLength="60" required />
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Ton numéro WhatsApp" inputMode="tel" maxLength="30" required />
            <label className="consent">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />
              <span>J’accepte que l’ESIG conserve mon prénom, mon numéro WhatsApp et les trois pistes choisies pour me recontacter au sujet des masters après la foire. Mon frein est conservé pour préparer cet échange.</span>
            </label>
            <p className="error" role="alert">{error}</p>
            <button className="primary" type="submit">Demander l’échange de 10 min</button>
          </form>
          <button className="text-button" onClick={skip}>Continuer sans laisser mes coordonnées</button>
        </main>
      )}

      {screen === 'thanks' && (
        <main className="screen thanks">
          <h1>Merci {prenom}&nbsp;!</h1>
          <div className="code-card"><p>Montre ce code à l’équipe du stand</p><h2>{code}</h2><p>L’ESIG te rappelle au sujet de : {config.filieres[ranking[0]][0]}</p></div>
          <button className="primary" onClick={reset}>Terminer</button>
        </main>
      )}
    </>
  );
}

function Progress({ total, current }) {
  return <div className="dots" aria-label={`Étape ${current + 1} sur ${total}`}>
    {Array.from({ length: total }).map((_, index) => <i className={index <= current ? 'on' : ''} key={index} />)}
  </div>;
}

const statusLabels = {
  a_rappeler: 'À rappeler', rappele: 'Rappelé', interesse: 'Intéressé', inscrit: 'Inscrit', pas_interesse: 'Pas intéressé',
};

function Stand() {
  const [pin, setPin] = useState('');
  const [token, setToken] = useState(() => sessionStorage.getItem('standToken') || '');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [loading, setLoading] = useState(false);

  const headers = useMemo(() => ({ Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }), [token]);
  const load = () => {
    setLoading(true);
    setError('');
    api('/api/stand/dashboard', { headers })
      .then((result) => {
        setData(result);
        setLastUpdated(new Date());
      })
      .catch((err) => {
        setError(err.message);
        if (err.message === 'Accès requis.') {
          sessionStorage.removeItem('standToken');
          setToken('');
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (token) load();
  }, [token]);

  const login = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const result = await api('/api/stand/login', { method: 'POST', body: JSON.stringify({ pin }) });
      sessionStorage.setItem('standToken', result.token);
      setToken(result.token);
    } catch (err) { setError(err.message); }
  };

  const logout = async () => {
    await api('/api/stand/logout', { method: 'POST', headers }).catch(() => {});
    sessionStorage.removeItem('standToken');
    setToken('');
  };

  const updateStatus = async (id, statut) => {
    setError('');
    try {
      await api('/api/stand/status', { method: 'PATCH', headers, body: JSON.stringify({ id, statut }) });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const purge = async () => {
    if (!window.confirm('Supprimer définitivement toutes les parties et tous les contacts ? Cette action est irréversible.')) return;
    setError('');
    try {
      await api('/api/stand/purge', { method: 'POST', headers });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (!token) return <main className="stand-login"><form onSubmit={login}><h1>Page Stand</h1><input type="password" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="Code" autoFocus /><p className="error">{error}</p><button className="primary">Entrer</button></form></main>;

  if (!data) return <main className="stand loading">Chargement…</main>;

  const filteredLeads = data.leads.filter((lead) => {
    const masterIds = [lead.f1, lead.f2, lead.f3].filter(Boolean);
    const masterNames = masterIds.map((id) => data.masters?.[id] || id);
    const code = `CM-${String(lead.id).padStart(4, '0')}`;
    const searchable = [code, lead.prenom, lead.phone, lead.frein, ...masterNames]
      .join(' ')
      .toLocaleLowerCase('fr-FR');
    return (statusFilter === 'all' || lead.statut === statusFilter)
      && searchable.includes(query.trim().toLocaleLowerCase('fr-FR'));
  });
  const toRecall = data.leads.filter((lead) => lead.statut === 'a_rappeler').length;
  const hasResultsViewedMetric = data.resultsViewed !== undefined;
  const resultsViewed = data.resultsViewed ?? data.plays;
  const freinsLabels = { temps: 'Le temps', cout: 'Le coût', travail: 'Mon travail', doute: 'Je doute' };

  return <main className="stand">
    <header className="stand-header">
      <div><p className="stand-eyebrow">ESIG GLOBAL SUCCESS · FOIRE TOGO 2000</p><h1>Cap Master <span>Équipe du stand</span></h1></div>
      <nav><button className="stand-refresh" onClick={load} disabled={loading}>{loading ? 'Actualisation…' : 'Actualiser'}</button><button className="stand-logout" onClick={logout}>Quitter</button></nav>
    </header>
    <p className="stand-updated">{lastUpdated ? `Dernière mise à jour à ${lastUpdated.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : 'Chargement des données…'}</p>
    {error && <p className="stand-alert" role="alert">{error}</p>}
    <section className={`kpis ${hasResultsViewedMetric ? 'with-results-viewed' : ''}`}>
      <div className="kpi-results"><span>{hasResultsViewedMetric ? 'Résultats affichés' : 'Pistes choisies'}</span><b>{resultsViewed}</b><small>{hasResultsViewedMetric ? 'Parcours terminés' : 'Les personnes ont choisi une piste'}</small></div>
      {hasResultsViewedMetric && <div className="kpi-results"><span>Pistes choisies</span><b>{data.plays}</b><small>Choix à discuter avec l’équipe</small></div>}
      <div className="kpi-leads"><span>Contacts consentis</span><b>{data.leadsCount}</b><small>Coordonnées conservées avec accord</small></div>
      <div className="kpi-conversion"><span>Taux d’engagement</span><b>{data.conversion}%</b><small>Contacts / {hasResultsViewedMetric ? 'résultats affichés' : 'pistes choisies'}</small></div>
      <div className="kpi-pending"><span>À rappeler</span><b>{toRecall}</b><small>Contacts en attente de suivi</small></div>
    </section>
    <section className="stand-insights">
      <article><h2>Freins exprimés</h2><div className="stand-tags">
        {data.freinsCount.length
          ? data.freinsCount.map((item) => <span className="stand-tag" key={item.frein}>{freinsLabels[item.frein] || item.frein}<b>{item.count}</b></span>)
          : <p>Aucun frein recensé pour le moment.</p>}
      </div></article>
      <article><h2>Étapes du parcours</h2><div className="stand-funnel">
        {data.funnel.map((item) => <span key={item.stage}>{item.label}<b>{item.count}</b></span>)}
      </div></article>
    </section>
    <section className="stand-leads">
      <div className="leads-heading"><div><h2>Contacts à suivre</h2><p>{filteredLeads.length} affiché(s) sur {data.leadsCount}</p></div></div>
      <div className="lead-filters">
        <input aria-label="Rechercher un contact" placeholder="Rechercher prénom, code, piste, numéro…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select aria-label="Filtrer par statut" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">Tous les statuts</option>
          {Object.entries(statusLabels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
        </select>
      </div>
      <div className="table-wrap"><table><thead><tr><th>Visiteur</th><th>Piste choisie</th><th>Autres pistes</th><th>Frein</th><th>Suivi</th><th>Contact</th></tr></thead><tbody>
      {filteredLeads.map((lead) => {
        const master = data.masters?.[lead.f1];
        const alternatives = [lead.f2, lead.f3].map((id) => data.masters?.[id] || id).filter(Boolean);
        const msg = `Bonjour ${lead.prenom}, ici l’ESIG Global Success (Foire de Lomé). Tu avais choisi d’explorer ${master || lead.f1}, avec aussi ${alternatives.join(' et ')}. Quand es-tu disponible pour ton échange de 10 minutes ?`;
        return <tr key={lead.id}>
          <td><strong>{lead.prenom}</strong><small>CM-{String(lead.id).padStart(4, '0')} · {lead.phone}</small></td>
          <td>{master || lead.f1}</td><td>{alternatives.join(' · ') || '—'}</td>
          <td>{freinsLabels[lead.frein] || lead.frein}</td>
          <td><select value={lead.statut} onChange={(e) => updateStatus(lead.id, e.target.value)}>{Object.entries(statusLabels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></td>
          <td><a className="whatsapp-link" target="_blank" rel="noopener" href={`https://wa.me/${lead.phone}?text=${encodeURIComponent(msg)}`}>Ouvrir WhatsApp</a></td>
        </tr>;
      })}
      {!filteredLeads.length && <tr><td className="empty-row" colSpan="6">{data.leads.length ? 'Aucun contact ne correspond à ces filtres.' : 'Aucun contact consenti pour le moment. Les demandes apparaîtront ici.'}</td></tr>}
    </tbody></table></div>
    </section>
    <details className="stand-danger"><summary>Gestion des données</summary><p>La suppression efface définitivement tous les résultats et tous les contacts enregistrés.</p><button className="purge" onClick={purge}>Supprimer toutes les données</button></details>
  </main>;
}

export default function App() {
  const [standPage, setStandPage] = useState(window.location.hash === '#stand');

  useEffect(() => {
    const updatePage = () => setStandPage(window.location.hash === '#stand');
    window.addEventListener('hashchange', updatePage);
    return () => window.removeEventListener('hashchange', updatePage);
  }, []);

  return standPage ? <Stand /> : <VisitorApp />;
}
