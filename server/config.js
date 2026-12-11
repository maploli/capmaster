export const filieres = {
  adm: ['Administration et promotion des collectivités', 'Piloter l’administration publique, les projets territoriaux et la promotion des collectivités.', 'Piste issue de tes réponses ; contenu détaillé à confirmer avec l’ESIG.'],
  com: ['Commerce international et supply chain management', 'Gérer les achats, les ventes internationales et la circulation des marchandises dans une chaîne logistique.', 'Piste issue de tes réponses ; contenu détaillé à confirmer avec l’ESIG.'],
  cf: ['Comptabilité fiscalité', 'Analyser les données financières et appliquer les règles comptables et fiscales aux décisions de l’organisation.', 'Piste issue de tes réponses ; contenu détaillé à confirmer avec l’ESIG.'],
  cca: ['Comptabilité contrôle audit', 'Vérifier les comptes, évaluer les risques et aider les organisations à améliorer leur maîtrise financière.', 'Piste issue de tes réponses ; contenu détaillé à confirmer avec l’ESIG.'],
  elec: ['Électronique automatique approfondie', 'Concevoir et optimiser les systèmes électroniques, les automatismes et les équipements industriels.', 'Piste issue de tes réponses ; contenu détaillé à confirmer avec l’ESIG.'],
  enr: ['Énergie renouvelable et efficacité énergétique', 'Développer des solutions pour produire, économiser et mieux gérer les énergies renouvelables.', 'Piste issue de tes réponses ; contenu détaillé à confirmer avec l’ESIG.'],
  cyber: ['Expert cybersécurité', 'Protéger les systèmes, les données et les réseaux contre les attaques numériques.', 'Piste issue de tes réponses ; contenu détaillé à confirmer avec l’ESIG.'],
  jour: ['Journalisme média et réseaux sociaux', 'Produire, vérifier et diffuser l’information sur les médias traditionnels et les réseaux sociaux.', 'Piste issue de tes réponses ; contenu détaillé à confirmer avec l’ESIG.'],
  mkt: ['Marketing digital et e-commerce', 'Créer des offres, animer des communautés et développer les ventes sur les canaux numériques.', 'Piste issue de tes réponses ; contenu détaillé à confirmer avec l’ESIG.'],
  droit: ['Droit', 'Conseiller, analyser les règles juridiques et accompagner les organisations dans leurs obligations légales.', 'Piste issue de tes réponses ; contenu détaillé à confirmer avec l’ESIG.'],
};

export const freins = {
  temps: 'Le temps', cout: 'Le coût', travail: 'Mon travail', doute: 'Je doute',
};

export const questions = [
  { id: 'satisfaction', text: 'Dans un projet, qu’est-ce qui te donne le plus de satisfaction ?', options: [
    { label: 'Mettre de l’ordre et rendre les choses fiables', scores: { adm: 1, cca: 2, cf: 1 } },
    { label: 'Faire connaître une idée et donner envie d’agir', scores: { mkt: 2, jour: 1, com: 1 } },
    { label: 'Imaginer ou améliorer quelque chose de concret', scores: { elec: 1, enr: 2, cyber: 1 } },
  ] },
  { id: 'probleme', text: 'Quel type de problème aimerais-tu résoudre ?', options: [
    { label: 'Un problème concret de système ou d’équipement', scores: { elec: 2, cyber: 1, enr: 1 } },
    { label: 'Un problème d’organisation entre personnes et étapes', scores: { adm: 2, com: 1, cca: 1 } },
    { label: 'Un problème lié aux règles, aux droits ou à l’équité', scores: { droit: 2, adm: 1, jour: 1 } },
  ] },
  { id: 'decision', text: 'Pour prendre une décision importante, tu préfères…', options: [
    { label: 'Vérifier les faits, les chiffres et les risques', scores: { cca: 1, cf: 2, cyber: 1 } },
    { label: 'Écouter les personnes et comprendre leurs besoins', scores: { adm: 2, jour: 1, droit: 1 } },
    { label: 'Comparer plusieurs solutions et leurs effets pratiques', scores: { com: 1, enr: 1, elec: 1, mkt: 1 } },
  ] },
  { id: 'resultat', text: 'Quel résultat te rendrait le plus fier ?', options: [
    { label: 'Une information claire qui aide les gens à comprendre', scores: { jour: 2, droit: 1, adm: 1 } },
    { label: 'Un produit ou service mieux présenté et mieux connu', scores: { mkt: 2, com: 1, jour: 1 } },
    { label: 'Un système plus sûr, plus fiable ou plus efficace', scores: { cyber: 1, cca: 1, elec: 1, enr: 1 } },
  ] },
  { id: 'role', text: 'Dans un groupe, quel rôle prends-tu le plus volontiers ?', options: [
    { label: 'Organiser le travail et faire avancer le collectif', scores: { adm: 2, com: 1, cca: 1 } },
    { label: 'Présenter une idée et convaincre les autres', scores: { mkt: 1, com: 1, jour: 1, droit: 1 } },
    { label: 'Imaginer une solution et tester si elle fonctionne', scores: { elec: 1, enr: 1, cyber: 1, cf: 1 } },
  ] },
  { id: 'responsabilite', text: 'Quelle responsabilité t’attire le plus ?', options: [
    { label: 'Protéger ce qui est important et prévenir les erreurs', scores: { cyber: 2, droit: 1, cca: 1 } },
    { label: 'Imaginer des améliorations utiles au quotidien', scores: { enr: 2, elec: 1, adm: 1 } },
    { label: 'Faire respecter des règles et défendre une position', scores: { droit: 2, cf: 1, adm: 1 } },
  ] },
  { id: 'echange', text: 'Dans une discussion, tu préfères…', options: [
    { label: 'Négocier un accord et faire avancer un échange', scores: { com: 2, adm: 1, mkt: 1 } },
    { label: 'Expliquer une idée ou transmettre une information', scores: { jour: 2, droit: 1, mkt: 1 } },
    { label: 'Écouter, analyser et clarifier les faits', scores: { cf: 1, cca: 1, adm: 1, cyber: 1 } },
  ] },
  { id: 'outil', text: 'Quel outil aimerais-tu davantage maîtriser ?', options: [
    { label: 'Les chiffres pour comprendre une situation', scores: { cf: 2, cca: 1, com: 1 } },
    { label: 'Les outils numériques pour créer ou partager', scores: { mkt: 1, jour: 1, cyber: 1, elec: 1 } },
    { label: 'Les méthodes pour organiser une équipe ou un projet', scores: { adm: 2, com: 1, enr: 1 } },
  ] },
  { id: 'impact', text: 'Quel changement te semblerait le plus utile ?', options: [
    { label: 'Améliorer un service ou un projet collectif', scores: { adm: 2, enr: 1, droit: 1 } },
    { label: 'Rendre les activités d’une organisation plus fiables', scores: { cca: 1, cf: 1, cyber: 1, com: 1 } },
    { label: 'Aider une activité à mieux toucher son public', scores: { mkt: 2, jour: 1, com: 1 } },
  ] },
  { id: 'ressources', text: 'Qu’aimerais-tu apprendre à mieux faire ?', options: [
    { label: 'Faire circuler des ressources entre lieux et équipes', scores: { com: 2, adm: 1, enr: 1 } },
    { label: 'Concevoir ou améliorer des systèmes techniques', scores: { elec: 2, cyber: 1, enr: 1 } },
    { label: 'Analyser des informations avant de recommander une décision', scores: { cf: 1, cca: 1, droit: 1, jour: 1 } },
  ] },
];
