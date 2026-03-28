// controllers/userController.js
const db = require("../config/db"); // Ton fichier de connexion à MySQL

const getDriverProfile = async (req, res) => {
    const { id } = req.params;

    try {
        // 1. Récupérer les informations de l'utilisateur
        // On sélectionne les champs correspondants à ta table 'utilisateur'
        const [userRows] = await db.query(
            `SELECT id, nom, prenom, avatar, verifie, super_conducteur, date_inscription 
             FROM utilisateur WHERE id = ?`, 
            [id]
        );

        if (userRows.length === 0) {
            return res.status(404).json({ message: "Conducteur non trouvé" });
        }

        // 2. Récupérer les avis (table 'evaluation')
        // On joint avec 'utilisateur' pour avoir le nom de la personne qui a laissé l'avis
        const [reviewRows] = await db.query(
            `SELECT e.id, e.note, e.commentaire, e.date_creation, u.prenom, u.nom
             FROM evaluation e
             JOIN utilisateur u ON e.de_utilisateur_id = u.id
             WHERE e.a_utilisateur_id = ? AND e.type = 'passager_vers_conducteur'
             ORDER BY e.date_creation DESC`,
            [id]
        );

        // 3. (Optionnel) Compter le nombre de trajets effectués
        const [tripCount] = await db.query(
            `SELECT COUNT(*) as total FROM trajet WHERE conducteur_id = ? AND statut = 'termine'`,
            [id]
        );

        res.json({
            user: userRows[0],
            reviews: reviewRows,
            tripsCount: tripCount[0].total
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Erreur serveur lors de la récupération du profil" });
    }
};

module.exports = { getDriverProfile };