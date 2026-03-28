const messageService = require("../services/messageService");

// 1. Envoyer un message
exports.sendMessage = async (req, res) => {
    try {
        const { trajet_id, destinataire_id, contenu, expediteur_id, image } = req.body;

        // Validation stricte des paramètres
        if (!trajet_id || !expediteur_id || !destinataire_id) {
            return res.status(400).json({ error: "Paramètres manquants (trajet_id, expediteur_id, destinataire_id)" });
        }

        if (!contenu && !image) {
            return res.status(400).json({ error: "Message vide (contenu ou image requis)" });
        }

        const messageId = await messageService.envoyerMessage(
            trajet_id,
            expediteur_id,
            destinataire_id,
            contenu || null,
            image || null
        );

        const messageData = {
            id: messageId,
            trajet_id,
            expediteur_id,
            destinataire_id,
            contenu: contenu || null,
            image: image || null,
            date_envoi: new Date(),
            lu: 0
        };

        const io = req.app.get("io");
        if (io) {
            io.to(trajet_id).emit("receive_message", messageData);
        }

        res.status(201).json({
            success: true,
            data: messageData
        });

    } catch (error) {
        console.error("Erreur sendMessage:", error);
        res.status(500).json({ error: "Erreur lors de l'envoi" });
    }
};

// 2. Upload d'une image de chat
exports.uploadChatImage = async (req, res) => {
    try {
        const { chatImageService } = require("../services/chatImageService");

        if (!req.file) {
            return res.status(400).json({ error: "Aucune image fournie" });
        }

        const result = await chatImageService.uploadChatImage(req.file);

        if (result.success) {
            res.status(200).json({
                success: true,
                imageUrl: result.imageUrl
            });
        } else {
            res.status(500).json({ error: result.error });
        }

    } catch (error) {
        console.error("Erreur uploadChatImage:", error);
        res.status(500).json({ error: "Erreur lors de l'upload de l'image" });
    }
};

// 2. Récupérer les messages d'une conversation spécifique
exports.getMessages = async (req, res) => {
    try {
        const { trajet_id, interlocuteur_id } = req.params;
        const mon_id = req.query.mon_id; 

        if (!mon_id) {
            return res.status(400).json({ error: "ID utilisateur (mon_id) manquant" });
        }

        const messages = await messageService.getConversation(trajet_id, mon_id, interlocuteur_id);
        await messageService.marquerCommeLu(trajet_id, mon_id, interlocuteur_id);

        res.json(messages);
    } catch (error) {
        console.error("Erreur getMessages:", error);
        res.status(500).json({ error: "Erreur de chargement" });
    }
};

// 3. Récupérer l'Inbox (Liste des discussions)
exports.getConversationsList = async (req, res) => {
    try {
        const userId = req.query.mon_id; 

        if (!userId) {
            return res.status(400).json({ error: "ID utilisateur (mon_id) manquant" });
        }

        const conversations = await messageService.getListeDiscussions(userId);
        
        res.json(conversations);
    } catch (error) {
        console.error("Erreur liste discussions:", error);
        res.status(500).json({ error: "Impossible de récupérer vos discussions" });
    }
};

// 4. Compter les messages non-lus d'un utilisateur
exports.getUnreadMessagesCount = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!userId) {
            return res.status(400).json({ error: "UserID manquant" });
        }

        const db = require("../db");
        const [rows] = await db.promise().execute(
            `SELECT COUNT(*) as count FROM message WHERE destinataire_id = ? AND lu = 0`,
            [userId]
        );

        res.json({ count: rows[0]?.count || 0 });
    } catch (error) {
        console.error("Erreur comptage messages non-lus:", error);
        res.status(500).json({ error: "Erreur lors du comptage" });
    }
};