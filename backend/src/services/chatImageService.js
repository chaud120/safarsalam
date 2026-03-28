const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configuration de multer pour les images de chat
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = path.join(__dirname, '../../uploads/chat');
        // Créer le dossier s'il n'existe pas
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        // Générer un nom unique pour l'image
        const uniqueName = `chat_${Date.now()}_${Math.random().toString(36).substring(2, 15)}${path.extname(file.originalname)}`;
        cb(null, uniqueName);
    }
});

// Filtre pour n'accepter que les images
const fileFilter = (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
        cb(null, true);
    } else {
        cb(new Error('Seules les images sont autorisées'), false);
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB max
    }
});

const chatImageService = {
    // Upload d'une image de chat
    uploadChatImage: async (file) => {
        try {
            if (!file) {
                throw new Error('Aucun fichier fourni');
            }

            // Retourner l'URL relative de l'image
            const imageUrl = `/uploads/chat/${file.filename}`;
            return {
                success: true,
                imageUrl: imageUrl,
                filename: file.filename
            };
        } catch (error) {
            console.error('Erreur upload image chat:', error);
            return {
                success: false,
                error: error.message
            };
        }
    },

    // Supprimer une image de chat
    deleteChatImage: async (filename) => {
        try {
            const filePath = path.join(__dirname, '../../uploads/chat', filename);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
                return { success: true };
            }
            return { success: false, error: 'Fichier non trouvé' };
        } catch (error) {
            console.error('Erreur suppression image chat:', error);
            return { success: false, error: error.message };
        }
    }
};

module.exports = {
    upload,
    chatImageService
};