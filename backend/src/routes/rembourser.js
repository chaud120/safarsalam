const {
  envoyerEmailPaiementBloque,
  envoyerEmailPaiementConducteurEnAttente,
  envoyerEmailFondsLiberes,
  envoyerEmailRemboursement,
} = require('../services/emailService');

// ─── FONCTION CALCUL REMBOURSEMENT ───────────────────────────────────────────
function calculerRemboursement(montant, date_trajet, heure_depart) {
  const maintenant = new Date();
  const depart = new Date(`${date_trajet}T${heure_depart}:00`);
  const heuresRestantes = (depart - maintenant) / (1000 * 60 * 60);

  if (heuresRestantes > 24) return { montant_rembourse: montant,       pourcentage: 100, raison: 'Annulation plus de 24h avant le départ' };
  if (heuresRestantes > 2)  return { montant_rembourse: montant * 0.5, pourcentage: 50,  raison: 'Annulation entre 2h et 24h avant le départ' };
  return                           { montant_rembourse: 0,             pourcentage: 0,   raison: 'Annulation moins de 2h avant le départ' };
}

// ─── POST /api/paiements/initier ─────────────────────────────────────────────
router.post('/initier', async (req, res) => {
  const { reservation_id, passager_id, conducteur_id, montant, methode, telephone } = req.body;

  if (!['d_money', 'waafi'].includes(methode)) {
    return res.status(400).json({ message: 'Méthode de paiement invalide.' });
  }

  const paiementId = uuidv4();

  try {
    // 1. Récupérer infos passager, conducteur et trajet
    const [[passager]] = await db.query(
      `SELECT u.email, u.prenom FROM utilisateur u WHERE u.id = ?`, [passager_id]
    );
    const [[conducteur]] = await db.query(
      `SELECT u.email, u.prenom, u.telephone FROM utilisateur u WHERE u.id = ?`, [conducteur_id]
    );
    const [[trajet]] = await db.query(
      `SELECT depart, destination, date_trajet, heure_depart FROM trajet 
       WHERE id = (SELECT trajet_id FROM reservation WHERE id = ?)`, [reservation_id]
    );

    // 2. Créer le paiement en base
    await db.query(
      `INSERT INTO paiement 
        (id, reservation_id, passager_id, conducteur_id, montant, methode, statut, telephone_payeur)
       VALUES (?, ?, ?, ?, ?, ?, 'en_attente', ?)`,
      [paiementId, reservation_id, passager_id, conducteur_id, montant, methode, telephone]
    );

    // 3. Simuler appel D-Money / Waafi
    const refExterne = `${methode.toUpperCase()}-${Date.now()}`;
    await new Promise(r => setTimeout(r, 800));

    // 4. Marquer comme bloqué (escrow)
    await db.query(
      `UPDATE paiement SET statut = 'bloque', reference_externe = ? WHERE id = ?`,
      [refExterne, paiementId]
    );

    // 5. Mettre la réservation en accepté
    await db.query(
      `UPDATE reservation SET statut = 'accepte' WHERE id = ?`,
      [reservation_id]
    );

    // 6. Envoyer les emails
    await envoyerEmailPaiementBloque(passager.email, passager.prenom, {
      depart:       trajet.depart,
      destination:  trajet.destination,
      date_trajet:  trajet.date_trajet,
      heure_depart: trajet.heure_depart,
      methode,
      montant,
    });

    await envoyerEmailPaiementConducteurEnAttente(conducteur.email, conducteur.prenom, {
      depart:          trajet.depart,
      destination:     trajet.destination,
      date_trajet:     trajet.date_trajet,
      heure_depart:    trajet.heure_depart,
      prenom_passager: passager.prenom,
      montant,
    });

    return res.status(200).json({
      success: true,
      paiement_id: paiementId,
      reference: refExterne,
      message: 'Paiement bloqué avec succès.',
    });

  } catch (err) {
    console.error(err);
    await db.query(`UPDATE paiement SET statut = 'echoue' WHERE id = ?`, [paiementId]);
    return res.status(500).json({ message: 'Erreur lors du paiement.' });
  }
});


// ─── POST /api/paiements/liberer ─────────────────────────────────────────────
router.post('/liberer', async (req, res) => {
  const { reservation_id } = req.body;

  try {
    // 1. Récupérer le paiement
    const [[paiement]] = await db.query(
      `SELECT p.*, u.email, u.prenom, u.telephone 
       FROM paiement p
       JOIN utilisateur u ON u.id = p.conducteur_id
       WHERE p.reservation_id = ? AND p.statut = 'bloque'`,
      [reservation_id]
    );

    if (!paiement) {
      return res.status(404).json({ message: 'Aucun paiement bloqué trouvé.' });
    }

    // 2. Récupérer infos trajet
    const [[trajet]] = await db.query(
      `SELECT depart, destination FROM trajet 
       WHERE id = (SELECT trajet_id FROM reservation WHERE id = ?)`,
      [reservation_id]
    );

    // 3. Libérer les fonds
    await db.query(
      `UPDATE paiement 
       SET statut = 'libere', date_liberation = NOW() 
       WHERE reservation_id = ? AND statut = 'bloque'`,
      [reservation_id]
    );

    // 4. Email au conducteur
    await envoyerEmailFondsLiberes(paiement.email, paiement.prenom, {
      depart:               trajet.depart,
      destination:          trajet.destination,
      methode:              paiement.methode,
      telephone_conducteur: paiement.telephone,
      montant:              paiement.montant,
    });

    return res.json({ success: true, message: 'Fonds libérés au conducteur.' });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Erreur libération.' });
  }
});


// ─── POST /api/paiements/rembourser ──────────────────────────────────────────
router.post('/rembourser', async (req, res) => {
  const { reservation_id } = req.body;

  try {
    // 1. Récupérer le paiement + passager
    const [[paiement]] = await db.query(
      `SELECT p.*, u.email, u.prenom 
       FROM paiement p
       JOIN utilisateur u ON u.id = p.passager_id
       WHERE p.reservation_id = ? AND p.statut = 'bloque'`,
      [reservation_id]
    );

    if (!paiement) {
      return res.status(404).json({ message: 'Aucun paiement bloqué trouvé pour cette réservation.' });
    }

    // 2. Récupérer infos trajet
    const [[trajet]] = await db.query(
      `SELECT t.depart, t.destination, t.date_trajet, t.heure_depart
       FROM trajet t
       JOIN reservation r ON r.trajet_id = t.id
       WHERE r.id = ?`,
      [reservation_id]
    );

    // 3. Calculer le remboursement selon politique d'annulation
    const { montant_rembourse, pourcentage, raison } = calculerRemboursement(
      paiement.montant,
      trajet.date_trajet,
      trajet.heure_depart
    );

    const montant_penalite = paiement.montant - montant_rembourse;

    // 4. Mettre à jour le paiement
    await db.query(
      `UPDATE paiement 
       SET statut = 'rembourse' 
       WHERE reservation_id = ? AND statut = 'bloque'`,
      [reservation_id]
    );

    // 5. Annuler la réservation
    await db.query(
      `UPDATE reservation SET statut = 'annule' WHERE id = ?`,
      [reservation_id]
    );

    // 6. Email au passager avec détails remboursement
    await envoyerEmailRemboursement(paiement.email, paiement.prenom, {
      depart:            trajet.depart,
      destination:       trajet.destination,
      methode:           paiement.methode,
      montant_total:     paiement.montant,
      montant_rembourse,
    });

    return res.json({
      success: true,
      montant_total:     paiement.montant,
      montant_rembourse,
      montant_penalite,
      pourcentage,
      raison,
      message: `Remboursement de ${montant_rembourse} FDJ effectué (${pourcentage}%).`,
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Erreur lors du remboursement.' });
  }
});

module.exports = router;