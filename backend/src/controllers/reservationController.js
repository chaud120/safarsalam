const db = require('../db');
const crypto = require('crypto');
const emailService = require('../services/emailService');
const { rembourserAutomatique } = require('./paiementController');

const formatDateFr = (date) => {
    return new Date(date).toLocaleDateString('fr-FR', {
        day: 'numeric', month: 'long', year: 'numeric'
    });
};

exports.creerReservation = async (req, res) => {
    const { trajet_id, passager_id, message_passager, places_reservees } = req.body;
    const nbPlaces = parseInt(places_reservees) || 1;

    try {
        const [rows] = await db.promise().execute(`
            SELECT t.depart, t.destination, t.date_trajet, t.places as places_disponibles,
                   u.email as cond_email, u.prenom as cond_prenom, t.conducteur_id,
                   p.prenom as pass_prenom
            FROM trajet t
            JOIN utilisateur u ON t.conducteur_id = u.id
            JOIN utilisateur p ON p.id = ?
            WHERE t.id = ?`, [passager_id, trajet_id]);

        if (rows.length === 0) return res.status(404).json({ error: "Trajet introuvable" });
        const data = rows[0];

        if (data.places_disponibles < nbPlaces) {
            return res.status(400).json({ error: `Il ne reste que ${data.places_disponibles} places.` });
        }

        const reservationId = crypto.randomUUID();
        const dateFormatee = formatDateFr(data.date_trajet);

        await db.promise().execute(
            `INSERT INTO reservation (id, trajet_id, passager_id, message_passager, nombre_places, statut) 
             VALUES (?, ?, ?, ?, ?, 'en_attente')`,
            [reservationId, trajet_id, passager_id, message_passager, nbPlaces]
        );

        // 📧 NOUVEAU: Créer notification pour le conducteur
        const notificationId = crypto.randomUUID();
        const notifTitre = 'Nouvelle demande';
        const notifMessage = `${data.pass_prenom} souhaite réserver ${nbPlaces} place(s) pour ${data.depart} → ${data.destination} le ${dateFormatee}.`;
        const notifLien = '/reservations';

        try {
            await db.promise().execute(
                `INSERT INTO notification (id, utilisateur_id, type, titre, message, lu, lien, date_creation)
                 VALUES (?, ?, 'reservation', ?, ?, 0, ?, NOW())`,
                [notificationId, data.conducteur_id, notifTitre, notifMessage, notifLien]
            );
        } catch (notifError) {
            console.error('[NOTIFICATION] Erreur création notification:', notifError);
        }

        res.status(201).json({
            success: true,
            id: reservationId,
            message: "Demande créée. En attente de paiement."
        });

    } catch (error) {
        console.error("Erreur creation reservation:", error);
        res.status(500).json({ error: "Erreur lors de la réservation." });
    }
};

exports.modifierStatutReservation = async (req, res) => {
    const { reservation_id } = req.params;
    const { nouveau_statut, motif } = req.body;
    const connection = await db.promise().getConnection();

    try {
        await connection.beginTransaction();

        // 1. Vérifier réservation ET existence d'un paiement bloqué
        const [rows] = await connection.execute(`
            SELECT r.*, t.depart, t.destination, t.date_trajet, t.places as places_disponibles,
                   u.prenom as cond_prenom, p.email as passager_email, p.prenom as passager_prenom,
                   pay.id as paiement_id, pay.statut as statut_paiement
            FROM reservation r
            JOIN trajet t ON r.trajet_id = t.id
            JOIN utilisateur u ON t.conducteur_id = u.id
            JOIN utilisateur p ON r.passager_id = p.id
            LEFT JOIN paiement pay ON pay.reservation_id = r.id
            WHERE r.id = ? FOR UPDATE`, [reservation_id]
        );

        if (rows.length === 0) {
            await connection.rollback();
            return res.status(404).json({ error: "Réservation introuvable" });
        }

        const data = rows[0];

        // SÉCURITÉ : On ne peut accepter que si le paiement est bloqué
        if (nouveau_statut === 'accepte' && data.statut_paiement !== 'bloque') {
            await connection.rollback();
            return res.status(400).json({ error: "Le passager n'a pas encore payé." });
        }

        if (data.statut !== 'en_attente') {
            await connection.rollback();
            return res.status(400).json({ error: "Déjà traitée." });
        }

        // 2. Si accepté -> déduire places
        if (nouveau_statut === 'accepte') {
            if (data.places_disponibles < data.nombre_places) {
                await connection.rollback();
                return res.status(400).json({ error: "Places insuffisantes." });
            }
            await connection.execute(`UPDATE trajet SET places = places - ? WHERE id = ?`, [data.nombre_places, data.trajet_id]);
        }

        // 3. Mise à jour statut
        await connection.execute(`UPDATE reservation SET statut = ? WHERE id = ?`, [nouveau_statut, reservation_id]);

        // 4. Notification
        const dateF = formatDateFr(data.date_trajet);
        const msg = nouveau_statut === 'accepte' 
            ? `${data.cond_prenom} a accepté votre trajet ${data.depart} → ${data.destination}.`
            : `${data.cond_prenom} a refusé votre demande. ${motif || ''}`;

        await connection.execute(
            `INSERT INTO notification (id, utilisateur_id, type, titre, message, lu, lien, date_creation) VALUES (?, ?, 'reservation', ?, ?, 0, '/my-trips', NOW())`,
            [crypto.randomUUID(), data.passager_id, nouveau_statut === 'accepte' ? 'Acceptée' : 'Refusée', msg]
        );

        await connection.commit();

        // 5. Actions post-commit
        if (nouveau_statut === 'refuse') {
            await rembourserAutomatique(reservation_id);
        }

        await emailService.envoyerEmailStatutReservation(data.passager_email, data.passager_prenom, nouveau_statut, { ...data, date_trajet: dateF, motif });

        res.status(200).json({ success: true, message: `Statut mis à jour : ${nouveau_statut}` });

    } catch (error) {
        await connection.rollback();
        res.status(500).json({ error: "Erreur serveur." });
    } finally {
        connection.release();
    }
};

exports.getReservationsPourConducteur = async (req, res) => {
    const { conducteur_id } = req.params;
    try {
        const [rows] = await db.promise().execute(`
            SELECT r.*, t.depart, t.destination, t.date_trajet, t.heure_depart, t.prix,
                   u.prenom as passager_prenom, u.nom as passager_nom, u.avatar as passager_avatar
            FROM reservation r
            JOIN trajet t ON r.trajet_id = t.id
            JOIN utilisateur u ON r.passager_id = u.id
            WHERE t.conducteur_id = ? ORDER BY r.date_creation DESC`, [conducteur_id]);
        res.status(200).json(rows);
    } catch (error) { res.status(500).json({ error: "Erreur de chargement" }); }
};

exports.getReservationsPourPassager = async (req, res) => {
    const { passager_id } = req.params;
    try {
        const [rows] = await db.promise().execute(`
            SELECT r.*, t.depart, t.destination, t.date_trajet, t.heure_depart, t.prix,
                   u.prenom AS conducteur_prenom, u.nom AS conducteur_nom, u.avatar AS conducteur_avatar
            FROM reservation r
            JOIN trajet t ON r.trajet_id = t.id
            JOIN utilisateur u ON t.conducteur_id = u.id
            WHERE r.passager_id = ? ORDER BY t.date_trajet DESC`, [passager_id]);
        res.status(200).json(rows);
    } catch (error) { res.status(500).json({ error: "Erreur de chargement" }); }
};