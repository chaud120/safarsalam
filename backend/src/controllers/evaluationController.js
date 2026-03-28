const db = require('../db');
const crypto = require('crypto');
const emailService = require('../services/emailService');

const formatDateFr = (date) => {
    return new Date(date).toLocaleDateString('fr-FR', {
        day: 'numeric', month: 'long', year: 'numeric'
    });
};

// Créer une évaluation
exports.createEvaluation = async (req, res) => {
    const { trajet_id, de_utilisateur_id, a_utilisateur_id, note, commentaire } = req.body;

    try {
        // Validation minimale
        if (!trajet_id || !de_utilisateur_id || !a_utilisateur_id || !note) {
            return res.status(400).json({
                success: false,
                message: "Les champs requis sont manquants (trajet_id, de_utilisateur_id, a_utilisateur_id, note)."
            });
        }

        if (note < 1 || note > 5) {
            return res.status(400).json({
                success: false,
                message: "La note doit être entre 1 et 5."
            });
        }

        // Vérifier que le trajet existe et est terminé
        const [[trajet]] = await db.promise().execute(
            `SELECT t.*, u.email as conducteur_email, u.prenom as conducteur_prenom
             FROM trajet t
             JOIN utilisateur u ON t.conducteur_id = u.id
             WHERE t.id = ?`,
            [trajet_id]
        );

        if (!trajet) {
            return res.status(404).json({
                success: false,
                message: "Trajet introuvable."
            });
        }

        // Vérifier que l'évaluateur et l'évalué font partie du trajet
        const [[userEstPassager]] = await db.promise().execute(
            `SELECT id FROM reservation 
             WHERE trajet_id = ? AND passager_id = ? AND statut IN ('accepte', 'annule')`,
            [trajet_id, de_utilisateur_id]
        );

        const estConducteur = trajet.conducteur_id === de_utilisateur_id;

        if (!userEstPassager && !estConducteur) {
            return res.status(403).json({
                success: false,
                message: "Vous ne pouvez évaluer que les trajets auxquels vous avez participé."
            });
        }

        // Vérifier qu'il n'y a pas déjà une évaluation de cette personne pour ce trajet
        const [[evaluationExistante]] = await db.promise().execute(
            `SELECT id FROM evaluation 
             WHERE trajet_id = ? AND de_utilisateur_id = ? AND a_utilisateur_id = ?`,
            [trajet_id, de_utilisateur_id, a_utilisateur_id]
        );

        if (evaluationExistante) {
            return res.status(409).json({
                success: false,
                message: "Vous avez déjà évalué cette personne pour ce trajet."
            });
        }

        // Créer l'évaluation
        const evaluationId = crypto.randomUUID();
        const dateNow = new Date();

        await db.promise().execute(
            `INSERT INTO evaluation 
             (id, trajet_id, de_utilisateur_id, a_utilisateur_id, note, commentaire, type, date_creation, approuve, masque) 
             VALUES (?, ?, ?, ?, ?, ?, 'passager_vers_conducteur', ?, 1, 0)`,
            [evaluationId, trajet_id, de_utilisateur_id, a_utilisateur_id, note, commentaire || null, dateNow]
        );

        // Récupérer les infos de l'évaluateur et de l'évalué
        const [[auteur]] = await db.promise().execute(
            `SELECT prenom, email FROM utilisateur WHERE id = ?`,
            [de_utilisateur_id]
        );

        const [[destina]] = await db.promise().execute(
            `SELECT prenom, email FROM utilisateur WHERE id = ?`,
            [a_utilisateur_id]
        );

        // 📧 Envoyer email à l'utilisateur évalué
        if (destina && destina.email) {
            try {
                await emailService.envoyerEmailEvaluation(
                    destina.email,
                    destina.prenom,
                    {
                        auteur_prenom: auteur?.prenom || "Un utilisateur",
                        note: note,
                        commentaire: commentaire || "",
                        trajet_depart: trajet.depart,
                        trajet_destination: trajet.destination,
                        trajet_date: formatDateFr(trajet.date_trajet)
                    }
                );
            } catch (emailErr) {
                console.error('[EMAIL] Erreur envoi email évaluation:', emailErr);
                // Ne pas bloquer si l'email échoue
            }
        }

        res.status(201).json({
            success: true,
            message: "Évaluation enregistrée avec succès",
            id: evaluationId
        });

    } catch (error) {
        console.error("Erreur dans createEvaluation:", error);
        res.status(500).json({
            success: false,
            message: "Erreur serveur lors de la création de l'évaluation.",
            error: error.message
        });
    }
};

// Récupérer les évaluations reçues par un utilisateur
exports.getEvaluationsForUser = async (req, res) => {
    const { userId } = req.params;

    try {
        const [[rows]] = await db.promise().execute(
            `SELECT e.*, u.prenom as auteur_prenom, u.nom as auteur_nom, u.avatar as auteur_avatar,
                    t.depart, t.destination, t.date_trajet
             FROM evaluation e
             JOIN utilisateur u ON e.de_utilisateur_id = u.id
             JOIN trajet t ON e.trajet_id = t.id
             WHERE e.a_utilisateur_id = ? AND e.approuve = 1 AND e.masque = 0
             ORDER BY e.date_creation DESC`,
            [userId]
        );

        res.status(200).json({
            success: true,
            data: rows || []
        });

    } catch (error) {
        console.error("Erreur dans getEvaluationsForUser:", error);
        res.status(500).json({
            success: false,
            message: "Erreur serveur lors de la récupération des évaluations."
        });
    }
};

// Récupérer les évaluations laissées par un utilisateur
exports.getEvaluationsFromUser = async (req, res) => {
    const { userId } = req.params;

    try {
        const [[rows]] = await db.promise().execute(
            `SELECT e.*, u.prenom as destina_prenom, u.nom as destina_nom, u.avatar as destina_avatar,
                    t.depart, t.destination, t.date_trajet
             FROM evaluation e
             JOIN utilisateur u ON e.a_utilisateur_id = u.id
             JOIN trajet t ON e.trajet_id = t.id
             WHERE e.de_utilisateur_id = ?
             ORDER BY e.date_creation DESC`,
            [userId]
        );

        res.status(200).json({
            success: true,
            data: rows || []
        });

    } catch (error) {
        console.error("Erreur dans getEvaluationsFromUser:", error);
        res.status(500).json({
            success: false,
            message: "Erreur serveur lors de la récupération des évaluations."
        });
    }
};

// Récupérer les évaluations d'un trajet
exports.getEvaluationsForTrip = async (req, res) => {
    const { tripId } = req.params;

    try {
        const [[rows]] = await db.promise().execute(
            `SELECT e.*, u.prenom as auteur_prenom, u.nom as auteur_nom, u.avatar as auteur_avatar,
                    t.depart, t.destination, t.date_trajet
             FROM evaluation e
             JOIN utilisateur u ON e.de_utilisateur_id = u.id
             JOIN trajet t ON e.trajet_id = t.id
             WHERE e.trajet_id = ? AND e.approuve = 1 AND e.masque = 0
             ORDER BY e.date_creation DESC`,
            [tripId]
        );

        res.status(200).json({
            success: true,
            data: rows || []
        });

    } catch (error) {
        console.error("Erreur dans getEvaluationsForTrip:", error);
        res.status(500).json({
            success: false,
            message: "Erreur serveur lors de la récupération des évaluations."
        });
    }
};
