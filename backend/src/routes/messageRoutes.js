const express = require("express");
const router = express.Router();
const messageController = require("../controllers/messageController");
const { upload } = require("../services/chatImageService");

// 1. D'abord les routes fixes (statiques)
router.post("/", messageController.sendMessage);

// Route pour uploader une image de chat
router.post("/upload-image", upload.single('image'), messageController.uploadChatImage);

// IMPORTANT : Ces routes doivent être AVANT les routes avec les ":"
router.get("/me/list", messageController.getConversationsList);
router.get("/unread/:userId", messageController.getUnreadMessagesCount);

// 2. Ensuite les routes avec paramètres (dynamiques)
// Si on laisse celle-ci en premier, elle "attrape" l'URL /me/list
router.get("/:trajet_id/:interlocuteur_id", messageController.getMessages);

module.exports = router;