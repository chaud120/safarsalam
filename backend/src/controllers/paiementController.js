const crypto = require('crypto');
const db = require('../db');
const emailService = require('../services/emailService');

exports.initierPaiement = async (req, res) => {
    const { reservation_id, passager_id, conducteur_id, montant, methode, telephone } = req.body;

    try {
        const [[reservation]] = await db.promise().execute(
            `SELECT r.*, t.depart, t.destination, t.date_trajet, t.heure_depart, t.prix,
                    u_passager.email as passager_email, u_passager.prenom as passager_prenom,
                    u_conducteur.email as conducteur_email, u_conducteur.prenom as conducteur_prenom
             FROM reservation r
             JOIN trajet t ON r.trajet_id = t.id
             JOIN utilisateur u_passager ON r.passager_id = u_passager.id
             JOIN utilisateur u_conducteur ON t.conducteur_id = u_conducteur.id
             WHERE r.id = ? AND r.statut = 'en_attente'`, [reservation_id]
        );
        if (!reservation) return res.status(404).json({ message: 'Réservation introuvable.' });

        const [[dejaPaye]] = await db.promise().execute(
            `SELECT id FROM paiement WHERE reservation_id = ? AND statut IN ('bloque', 'libere')`, [reservation_id]
        );
        if (dejaPaye) return res.status(409).json({ message: 'Déjà payé.' });

        const paiementId = crypto.randomUUID();
        await db.promise().execute(
            `INSERT INTO paiement (id, reservation_id, passager_id, conducteur_id, montant, methode, statut, telephone_payeur)
             VALUES (?, ?, ?, ?, ?, ?, 'en_attente', ?)`,
            [paiementId, reservation_id, passager_id, conducteur_id, montant, methode, telephone]
        );

        // Simulation API
        const refExterne = `${methode.toUpperCase()}-${Date.now()}`;
        await new Promise(r => setTimeout(r, 800));

        await db.promise().execute(
            `UPDATE paiement SET statut = 'bloque', reference_externe = ? WHERE id = ?`,
            [refExterne, paiementId]
        );

        // 📧 Envoyer les emails après paiement bloqué
        const detailsTrajet = {
            depart: reservation.depart,
            destination: reservation.destination,
            date_trajet: new Date(reservation.date_trajet).toLocaleDateString('fr-FR'),
            heure_depart: reservation.heure_depart,
            nombre_places: reservation.nombre_places,
            montant: montant,
            methode: methode
        };

        // Email au PASSAGER - confirmation paiement bloqué
        try {
            await emailService.envoyerEmailPaiementBloque(
                reservation.passager_email,
                reservation.passager_prenom,
                { ...detailsTrajet, montant }
            );
        } catch (emailErr) {
            console.error('[EMAIL] Erreur envoi email paiement passager:', emailErr);
        }

        // Email au CONDUCTEUR - nouvelle demande reçue
        try {
            await emailService.envoyerEmailDemandeReservation(
                reservation.conducteur_email,
                reservation.conducteur_prenom,
                { ...detailsTrajet, message_passager: reservation.message_passager },
                reservation.passager_prenom
            );
        } catch (emailErr) {
            console.error('[EMAIL] Erreur envoi email demande conducteur:', emailErr);
        }

        return res.status(200).json({ success: true, reference: refExterne });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Erreur paiement.' });
    }
};

exports.rembourserAutomatique = async (reservation_id) => {
    try {
        const [[paiement]] = await db.promise().execute(
            `SELECT p.*, u.email, u.prenom, t.depart, t.destination
             FROM paiement p 
             JOIN utilisateur u ON u.id = p.passager_id 
             JOIN reservation r ON p.reservation_id = r.id
             JOIN trajet t ON r.trajet_id = t.id
             WHERE p.reservation_id = ? AND p.statut = 'bloque'`, [reservation_id]
        );

        if (!paiement) return;

        await db.promise().execute(`UPDATE paiement SET statut = 'rembourse' WHERE id = ?`, [paiement.id]);
        
        // 📧 Envoyer email de remboursement 100% au passager
        try {
            await emailService.envoyerEmailRemboursement(
                paiement.email,
                paiement.prenom,
                {
                    montant_rembourse: paiement.montant,
                    montant: paiement.montant,
                    methode: paiement.methode,
                    depart: paiement.depart,
                    destination: paiement.destination,
                    raison: 'Le conducteur a refusé votre demande de réservation.'
                }
            );
        } catch (emailErr) {
            console.error('[EMAIL] Erreur envoi email remboursement:', emailErr);
        }

    } catch (err) { console.error(err); }
};

exports.rembourserPaiement = async (req, res) => {
    const { reservation_id } = req.body;
    const connection = await db.promise().getConnection();

    try {
        await connection.beginTransaction();

        const [[paiement]] = await connection.execute(
            `SELECT p.*, r.nombre_places, r.trajet_id, r.statut as res_statut, t.date_trajet, t.heure_depart, t.depart, t.destination, u.email, u.prenom
             FROM paiement p
             JOIN reservation r ON p.reservation_id = r.id
             JOIN trajet t ON r.trajet_id = t.id
             JOIN utilisateur u ON u.id = p.passager_id
             WHERE p.reservation_id = ? AND p.statut = 'bloque' FOR UPDATE`, [reservation_id]
        );

        if (!paiement) {
            await connection.rollback();
            return res.status(404).json({ message: 'Paiement bloqué non trouvé.' });
        }

        // Calcul remboursement
        const maintenant = new Date();
        
        // ✅ Convertir date_trajet en string YYYY-MM-DD
        const dateStr = paiement.date_trajet instanceof Date 
          ? paiement.date_trajet.toISOString().split('T')[0]
          : paiement.date_trajet;
        
        const depart = new Date(`${dateStr}T${paiement.heure_depart}:00`);
        const heuresRestantes = (depart - maintenant) / (1000 * 60 * 60);

        let montant_rembourse = heuresRestantes > 2 ? paiement.montant : (heuresRestantes > 0 ? paiement.montant * 0.5 : 0);
        let raison = heuresRestantes > 2 ? 'Annulation plus de 2h avant le départ' : (heuresRestantes > 0 ? 'Annulation moins de 2h avant le départ (50%)' : 'Annulation après le départ');

        // 1. Update paiement et réservation
        await connection.execute(`UPDATE paiement SET statut = 'rembourse' WHERE id = ?`, [paiement.id]);
        await connection.execute(`UPDATE reservation SET statut = 'annule' WHERE id = ?`, [reservation_id]);

        // 2. CRUCIAL : Si la réservation était acceptée, on REND les places au trajet
        if (paiement.res_statut === 'accepte') {
            await connection.execute(
                `UPDATE trajet SET places = places + ? WHERE id = ?`,
                [paiement.nombre_places, paiement.trajet_id]
            );
        }

        await connection.commit();

        // ✅ S'assurer que montant_rembourse est un nombre valide
        const montantFinal = isNaN(montant_rembourse) ? 0 : Math.round(montant_rembourse * 100) / 100;

        // 📧 Envoyer email de remboursement avec détails
        try {
            await emailService.envoyerEmailRemboursement(
                paiement.email,
                paiement.prenom,
                {
                    montant_rembourse: montantFinal,
                    montant: paiement.montant,
                    methode: paiement.methode,
                    depart: paiement.depart,
                    destination: paiement.destination,
                    raison: raison
                }
            );
        } catch (emailErr) {
            console.error('[EMAIL] Erreur envoi email remboursement:', emailErr);
        }

        res.json({ success: true, rembourse: montantFinal });

    } catch (err) {
        await connection.rollback();
        res.status(500).json({ message: 'Erreur lors de l\'annulation.' });
    } finally {
        connection.release();
    }
};

exports.libererFonds = async (req, res) => {
    const { reservation_id } = req.body;
    try {
        const [[paiement]] = await db.promise().execute(
            `SELECT p.* FROM paiement p 
             JOIN reservation r ON p.reservation_id = r.id 
             WHERE p.reservation_id = ? AND p.statut = 'bloque' AND r.statut = 'accepte'`, [reservation_id]
        );

        if (!paiement) return res.status(400).json({ message: 'Libération impossible (pas de paiement bloqué ou non acceptée).' });

        await db.promise().execute(`UPDATE paiement SET statut = 'libere', date_liberation = NOW() WHERE reservation_id = ?`, [reservation_id]);
        await db.promise().execute(`UPDATE trajet t JOIN reservation r ON r.trajet_id = t.id SET t.statut = 'termine' WHERE r.id = ?`, [reservation_id]);

        res.json({ success: true, message: "Fonds libérés au conducteur." });
    } catch (err) { res.status(500).json({ message: 'Erreur libération.' }); }
};

exports.getStatutPaiement = async (req, res) => {
    const { reservation_id } = req.params;
    try {
        const [[p]] = await db.promise().execute(`SELECT * FROM paiement WHERE reservation_id = ?`, [reservation_id]);
        res.json({ success: true, paiement: p });
    } catch (err) { res.status(500).json({ message: 'Erreur serveur.' }); }
};