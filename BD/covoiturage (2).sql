-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Hôte : 127.0.0.1:3306
-- Généré le : sam. 28 mars 2026 à 14:38
-- Version du serveur : 8.4.7
-- Version de PHP : 8.3.28

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de données : `covoiturage`
--

-- --------------------------------------------------------

--
-- Structure de la table `evaluation`
--

DROP TABLE IF EXISTS `evaluation`;
CREATE TABLE IF NOT EXISTS `evaluation` (
  `id` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `trajet_id` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `de_utilisateur_id` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `a_utilisateur_id` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `note` double NOT NULL,
  `commentaire` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `type` enum('passager_vers_conducteur','conducteur_vers_passager') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `date_creation` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `masque` tinyint(1) NOT NULL DEFAULT '0',
  `approuve` tinyint(1) NOT NULL DEFAULT '1',
  `raison_masquage` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `Evaluation_trajet_id_fkey` (`trajet_id`),
  KEY `Evaluation_de_utilisateur_id_fkey` (`de_utilisateur_id`),
  KEY `Evaluation_a_utilisateur_id_fkey` (`a_utilisateur_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structure de la table `message`
--

DROP TABLE IF EXISTS `message`;
CREATE TABLE IF NOT EXISTS `message` (
  `id` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `trajet_id` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `expediteur_id` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `destinataire_id` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `contenu` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `image` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `lu` tinyint(1) NOT NULL DEFAULT '0',
  `date_envoi` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `Message_trajet_id_fkey` (`trajet_id`),
  KEY `Message_expediteur_id_fkey` (`expediteur_id`),
  KEY `Message_destinataire_id_fkey` (`destinataire_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `message`
--

INSERT INTO `message` (`id`, `trajet_id`, `expediteur_id`, `destinataire_id`, `contenu`, `image`, `lu`, `date_envoi`) VALUES
('936c2b3e-b0dd-4268-b5dc-9a1ee830dbbb', '864a808d-a17e-463d-b018-fc3a80fb882a', 'c45e69b4-b943-48ea-ab3c-56a625bc18c1', '27a93faf-400f-4cc5-835b-307f76a8d2ba', 'bonjour', NULL, 0, '2026-03-28 16:36:43.000'),
('d9957862-8fb4-42c3-a699-ff40ff8adc39', '864a808d-a17e-463d-b018-fc3a80fb882a', '27a93faf-400f-4cc5-835b-307f76a8d2ba', 'c45e69b4-b943-48ea-ab3c-56a625bc18c1', '[Image]', '/uploads/chat/chat_1774646739060_ri42ylzlwfh.jpg', 1, '2026-03-28 00:25:39.000'),
('4cda0f23-91b0-42e5-8d6c-9b39950f9359', '864a808d-a17e-463d-b018-fc3a80fb882a', '27a93faf-400f-4cc5-835b-307f76a8d2ba', 'c45e69b4-b943-48ea-ab3c-56a625bc18c1', '[Image]', '/uploads/chat/chat_1774646724030_8dd5nu5l2fl.jpg', 1, '2026-03-28 00:25:24.000'),
('f81ad638-133d-49f6-90ba-d1268c93eac9', '864a808d-a17e-463d-b018-fc3a80fb882a', '27a93faf-400f-4cc5-835b-307f76a8d2ba', 'c45e69b4-b943-48ea-ab3c-56a625bc18c1', 'ok', NULL, 1, '2026-03-28 00:24:20.000'),
('41666147-fcf7-4ae3-b56e-cfca2c445d12', '864a808d-a17e-463d-b018-fc3a80fb882a', 'c45e69b4-b943-48ea-ab3c-56a625bc18c1', '27a93faf-400f-4cc5-835b-307f76a8d2ba', '[Image]', '/uploads/chat/chat_1774646515753_kty2da0byll.jpg', 1, '2026-03-28 00:21:55.000'),
('1629e14c-5c45-41c6-a1ad-bf114ae96677', '864a808d-a17e-463d-b018-fc3a80fb882a', '27a93faf-400f-4cc5-835b-307f76a8d2ba', 'c45e69b4-b943-48ea-ab3c-56a625bc18c1', 'bonjour', NULL, 1, '2026-03-28 00:09:48.000'),
('ba35662e-0db9-463d-b6dc-41a0342c8721', '864a808d-a17e-463d-b018-fc3a80fb882a', 'c45e69b4-b943-48ea-ab3c-56a625bc18c1', '27a93faf-400f-4cc5-835b-307f76a8d2ba', '[Image]', '/uploads/chat/chat_1774646477993_2mcj5mn5wia.jpg', 1, '2026-03-28 00:21:18.000');

-- --------------------------------------------------------

--
-- Structure de la table `notification`
--

DROP TABLE IF EXISTS `notification`;
CREATE TABLE IF NOT EXISTS `notification` (
  `id` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `utilisateur_id` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `type` enum('reservation','trajet','systeme','message') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `titre` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `message` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `lu` tinyint(1) NOT NULL DEFAULT '0',
  `lien` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `date_creation` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `Notification_utilisateur_id_fkey` (`utilisateur_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structure de la table `paiement`
--

DROP TABLE IF EXISTS `paiement`;
CREATE TABLE IF NOT EXISTS `paiement` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `reservation_id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `passager_id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `conducteur_id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `montant` double NOT NULL,
  `methode` enum('d_money','waafi') COLLATE utf8mb4_unicode_ci NOT NULL,
  `statut` enum('en_attente','bloque','libere','rembourse','echoue') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'en_attente',
  `telephone_payeur` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `reference_externe` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `date_creation` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `date_liberation` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `Paiement_reservation_id_fkey` (`reservation_id`),
  KEY `Paiement_passager_id_fkey` (`passager_id`),
  KEY `Paiement_conducteur_id_fkey` (`conducteur_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `paiement`
--

INSERT INTO `paiement` (`id`, `reservation_id`, `passager_id`, `conducteur_id`, `montant`, `methode`, `statut`, `telephone_payeur`, `reference_externe`, `date_creation`, `date_liberation`) VALUES
('e580d941-f26c-4dfd-b714-8e5077f8ad4c', '28bd85b4-837d-4453-afd9-87b9386ce5dc', '27a93faf-400f-4cc5-835b-307f76a8d2ba', 'c45e69b4-b943-48ea-ab3c-56a625bc18c1', 1500, 'd_money', 'rembourse', '77067324', 'D_MONEY-1774643430578', '2026-03-27 23:30:30.578', NULL),
('31c8f69f-ee00-4866-bff9-2aa86fb06461', '3f3c6e61-f07a-4686-8642-04c6915bc944', '27a93faf-400f-4cc5-835b-307f76a8d2ba', 'c45e69b4-b943-48ea-ab3c-56a625bc18c1', 1500, 'waafi', 'rembourse', '77067324', 'WAAFI-1774642837919', '2026-03-27 23:20:37.915', NULL),
('1bdd8b80-25e5-4505-bebf-67b1baceaa90', '48c28ebb-d7b0-4c38-a5cc-8c03662c664d', '27a93faf-400f-4cc5-835b-307f76a8d2ba', 'c45e69b4-b943-48ea-ab3c-56a625bc18c1', 1500, 'd_money', 'rembourse', '77067324', 'D_MONEY-1774644185099', '2026-03-27 23:43:05.108', NULL),
('1cbcea41-f601-48f8-89b6-17ac262c0c3c', 'ffb6f995-4f81-4e3c-be8a-b075fa58d59c', '27a93faf-400f-4cc5-835b-307f76a8d2ba', 'c45e69b4-b943-48ea-ab3c-56a625bc18c1', 1500, 'd_money', 'rembourse', '77067324', 'D_MONEY-1774644791606', '2026-03-27 23:53:11.606', NULL);

-- --------------------------------------------------------

--
-- Structure de la table `reservation`
--

DROP TABLE IF EXISTS `reservation`;
CREATE TABLE IF NOT EXISTS `reservation` (
  `id` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `trajet_id` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `passager_id` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `message_passager` text COLLATE utf8mb4_unicode_ci,
  `nombre_places` int NOT NULL,
  `statut` enum('en_attente','accepte','refuse','annule') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'en_attente',
  `date_creation` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `Reservation_trajet_id_fkey` (`trajet_id`),
  KEY `Reservation_passager_id_fkey` (`passager_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `reservation`
--

INSERT INTO `reservation` (`id`, `trajet_id`, `passager_id`, `message_passager`, `nombre_places`, `statut`, `date_creation`) VALUES
('ffb6f995-4f81-4e3c-be8a-b075fa58d59c', '864a808d-a17e-463d-b018-fc3a80fb882a', '27a93faf-400f-4cc5-835b-307f76a8d2ba', '', 1, 'annule', '2026-03-27 23:53:11.588'),
('48c28ebb-d7b0-4c38-a5cc-8c03662c664d', '864a808d-a17e-463d-b018-fc3a80fb882a', '27a93faf-400f-4cc5-835b-307f76a8d2ba', '', 1, 'annule', '2026-03-27 23:43:05.093'),
('28bd85b4-837d-4453-afd9-87b9386ce5dc', '864a808d-a17e-463d-b018-fc3a80fb882a', '27a93faf-400f-4cc5-835b-307f76a8d2ba', '', 1, 'annule', '2026-03-27 23:30:30.555'),
('3f3c6e61-f07a-4686-8642-04c6915bc944', '864a808d-a17e-463d-b018-fc3a80fb882a', '27a93faf-400f-4cc5-835b-307f76a8d2ba', '', 1, 'annule', '2026-03-27 23:20:37.882');

-- --------------------------------------------------------

--
-- Structure de la table `signalement`
--

DROP TABLE IF EXISTS `signalement`;
CREATE TABLE IF NOT EXISTS `signalement` (
  `id` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `trajet_id` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `de_utilisateur_id` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `a_utilisateur_id` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `type` enum('trajet','conducteur','passager') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `raison` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `statut` enum('en_attente','revise','resolu') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'en_attente',
  `date_creation` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `Signalement_trajet_id_fkey` (`trajet_id`),
  KEY `Signalement_de_utilisateur_id_fkey` (`de_utilisateur_id`),
  KEY `Signalement_a_utilisateur_id_fkey` (`a_utilisateur_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structure de la table `trajet`
--

DROP TABLE IF EXISTS `trajet`;
CREATE TABLE IF NOT EXISTS `trajet` (
  `id` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `conducteur_id` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `depart` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `destination` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `date_trajet` date NOT NULL,
  `heure_depart` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `prix` double NOT NULL,
  `places` int NOT NULL,
  `statut` enum('active','termine','annule','complet') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `description` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `preferences` json DEFAULT NULL,
  `motif_annulation` text COLLATE utf8mb4_unicode_ci,
  `suspendu` tinyint(1) NOT NULL DEFAULT '0',
  `raison_suspension` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `date_suspension` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `Trajet_conducteur_id_fkey` (`conducteur_id`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `trajet`
--

INSERT INTO `trajet` (`id`, `conducteur_id`, `depart`, `destination`, `date_trajet`, `heure_depart`, `prix`, `places`, `statut`, `description`, `preferences`, `motif_annulation`, `suspendu`, `raison_suspension`, `date_suspension`) VALUES
('864a808d-a17e-463d-b018-fc3a80fb882a', 'c45e69b4-b943-48ea-ab3c-56a625bc18c1', 'Djibouti-ville', 'Dikhil', '2026-04-01', '08:00', 1500, 4, 'active', NULL, '{\"pets\": true, \"music\": true, \"maxBack\": false, \"smoking\": true}', NULL, 0, NULL, NULL);

-- --------------------------------------------------------

--
-- Structure de la table `utilisateur`
--

DROP TABLE IF EXISTS `utilisateur`;
CREATE TABLE IF NOT EXISTS `utilisateur` (
  `id` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `nom` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `prenom` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `mot_de_passe` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `telephone` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `avatar` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `date_naissance` datetime(3) NOT NULL,
  `verifie` tinyint(1) NOT NULL DEFAULT '0',
  `super_conducteur` tinyint(1) NOT NULL DEFAULT '0',
  `date_inscription` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `genre` enum('femme','homme') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `role` enum('user','admin','','') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'user',
  `suspendu` tinyint(1) NOT NULL DEFAULT '0',
  `raison_suspendu` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `date_suspension` datetime(3) DEFAULT NULL,
  `opt_out_email` tinyint(1) NOT NULL DEFAULT '0',
  `opt_out_phone` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `Utilisateur_email_key` (`email`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `utilisateur`
--

INSERT INTO `utilisateur` (`id`, `nom`, `prenom`, `email`, `mot_de_passe`, `telephone`, `avatar`, `date_naissance`, `verifie`, `super_conducteur`, `date_inscription`, `genre`, `role`, `suspendu`, `raison_suspendu`, `date_suspension`, `opt_out_email`, `opt_out_phone`) VALUES
('27a93faf-400f-4cc5-835b-307f76a8d2ba', 'gadito', 'med', 'hassangaditomahamad@gmail.com', '$2b$10$rz3V/mfymo42dpe0y.QnWeVhKeI.X0PTHVUoBYhKxdyoLsMccFgUy', '77105316', 'http://localhost:5000/uploads/avatars/avatar-1774644755556-80162816.jpg', '2004-12-12 00:00:00.000', 1, 0, '2026-03-27 14:54:45.965', 'homme', 'user', 0, NULL, NULL, 0, 0),
('c45e69b4-b943-48ea-ab3c-56a625bc18c1', 'chaud', 'chaud ', 'chaudhassab@gmail.com', '$2b$10$3iovExRm0JbI4vlhQ8N.xeAIMTAtKs9MjrTrrSo.JyPm9MUeaBk9q', '77067324', 'http://localhost:5000/uploads/avatars/avatar-1774636269386-807245291.jpg', '2004-12-12 00:00:00.000', 1, 0, '2026-03-27 14:25:08.968', 'homme', 'user', 1, '', '2026-03-28 16:39:18.806', 0, 0),
('ba8b623e-2a39-11f1-80ee-0a002700000b', 'AdminCovoi', 'Admin', 'admin@covoi.com', '$2b$10$Y0v..URcOHqRY/W0fch0e.yy.PaJQ7/I8alZt.PfbNUrHxj4gch86', '+212612345678', NULL, '2000-01-01 00:00:00.000', 1, 0, '2026-03-28 03:04:45.000', 'homme', 'admin', 0, NULL, '2026-03-28 04:15:53.076', 0, 0);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
