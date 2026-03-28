const transporter = require("../config/mailer");

// Template de base réutilisable avec un design propre
const emailTemplate = (content) => `
  <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; border: 1px solid #f0f0f0; padding: 40px; border-radius: 12px; color: #333;">
    <div style="text-align: center; margin-bottom: 30px;">
      <h1 style="color: #007bff; margin: 0; font-size: 28px;">SafarSalam</h1>
      <p style="font-size: 14px; color: #666; margin-top: 5px;">Le covoiturage en toute confiance à Djibouti</p>
    </div>
    <div style="line-height: 1.6;">
      ${content}
    </div>
    <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
    <div style="text-align: center; font-size: 12px; color: #999;">
      <p>Cet email a été envoyé automatiquement par SafarSalam.</p>
      <p>&copy; 2026 SafarSalam Djibouti. Tous droits réservés.</p>
    </div>
  </div>
`;

// Helper pour formater les URLs
const getBaseURL = () => `http://${process.env.FRONTEND_IP || "localhost"}:${process.env.FRONTEND_PORT || "8080"}`;

// --- AUTHENTIFICATION ---

exports.envoyerEmailValidation = async (email, prenom, token) => {
  const urlValidation = `${getBaseURL()}/valider-email?token=${token}`;
  const content = `
    <h2>Bienvenue ${prenom} !</h2>
    <p>Merci de vous être inscrit sur SafarSalam. Pour activer votre compte et commencer à voyager, cliquez sur le bouton ci-dessous :</p>
    <div style="text-align: center; margin: 35px 0;">
      <a href="${urlValidation}" style="background-color: #007bff; color: white; padding: 14px 30px; text-decoration: none; border-radius: 50px; font-weight: bold; display: inline-block; box-shadow: 0 4px 6px rgba(0,123,255,0.2);">
        Activer mon compte
      </a>
    </div>
    <p style="font-size: 12px; color: #777;">Si le bouton ne fonctionne pas, copiez ce lien : <br>${urlValidation}</p>
  `;

  return transporter.sendMail({
    from: '"SafarSalam" <hackersbro2004@gmail.com>',
    to: email,
    subject: "✨ Activez votre compte SafarSalam",
    html: emailTemplate(content),
  });
};

exports.envoyerEmailMdpOublie = async (email, prenom, lien) => {
  const content = `
    <h2>Réinitialisation de mot de passe</h2>
    <p>Bonjour ${prenom},</p>
    <p>Une demande de modification de mot de passe a été effectuée pour votre compte. Cliquez sur le bouton ci-dessous pour le réinitialiser (ce lien expire dans 30 minutes) :</p>
    <div style="text-align: center; margin: 35px 0;">
      <a href="${lien}" style="background-color: #333; color: white; padding: 14px 30px; text-decoration: none; border-radius: 50px; font-weight: bold; display: inline-block;">
        Nouveau mot de passe
      </a>
    </div>
    <p style="font-size: 12px; color: #777;">Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer cet email en toute sécurité.</p>
  `;

  return transporter.sendMail({
    from: '"SafarSalam" <hackersbro2004@gmail.com>',
    to: email,
    subject: "🔑 Réinitialisation de votre mot de passe",
    html: emailTemplate(content),
  });
};

// --- RESERVATIONS ---

exports.envoyerEmailDemandeReservation = async (emailConducteur, prenomConducteur, infosTrajet, prenomPassager) => {
  const content = `
    <h2 style="color: #007bff;">Nouvelle demande ! 🚗</h2>
    <p>Bonjour ${prenomConducteur}, <strong>${prenomPassager}</strong> souhaite réserver sur votre trajet :</p>
    
    <div style="background-color: #f8f9fa; padding: 20px; border-radius: 12px; border-left: 5px solid #007bff; margin: 20px 0;">
      <p style="margin: 5px 0;"><strong>📍 Itinéraire :</strong> ${infosTrajet.depart} → ${infosTrajet.destination}</p>
      <p style="margin: 5px 0;"><strong>📅 Date :</strong> ${infosTrajet.date_trajet}</p>
      <p style="margin: 5px 0;"><strong>⏰ Heure :</strong> ${infosTrajet.heure_depart}</p>
      <p style="margin: 10px 0; font-size: 18px; color: #007bff;"><strong>👥 Places : ${infosTrajet.nombre_places}</strong></p>
    </div>

    ${infosTrajet.message_passager ? `
      <p style="background-color: #fff; border: 1px dashed #ccc; padding: 10px; border-radius: 8px; font-style: italic;">
        "${infosTrajet.message_passager}"
      </p>
    ` : ''}

    <p>Rendez-vous sur votre espace pour accepter ou refuser cette demande.</p>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${getBaseURL()}/reservations" style="background-color: #007bff; color: white; padding: 14px 30px; text-decoration: none; border-radius: 50px; font-weight: bold; display: inline-block;">
        Gérer la demande
      </a>
    </div>
  `;

  return transporter.sendMail({
    from: '"SafarSalam" <hackersbro2004@gmail.com>',
    to: emailConducteur,
    subject: `🚗 Demande de ${prenomPassager} : ${infosTrajet.depart} → ${infosTrajet.destination}`,
    html: emailTemplate(content),
  });
};

exports.envoyerEmailStatutReservation = async (emailPassager, prenomPassager, statut, details) => {
  const estAccepte = statut === 'accepte';
  
  const content = `
    <div style="text-align: center;">
      <h2 style="color: ${estAccepte ? '#28a745' : '#dc3545'};">
        ${estAccepte ? 'Réservation Confirmée ! ✅' : 'Demande Refusée ❌'}
      </h2>
    <p>Bonjour ${prenomPassager},</p>
    <p>Le conducteur <strong>${details.cond_prenom}</strong> a ${estAccepte ? 'accepté' : 'refusé'} votre trajet :</p>
    
    <div style="background-color: #f8f9fa; padding: 20px; border-radius: 12px; border-left: 5px solid ${estAccepte ? '#28a745' : '#dc3545'}; margin: 20px 0;">
      <p><strong>📍 Trajet :</strong> ${details.depart} → ${details.destination}</p>
      <p><strong>📅 Date :</strong> ${details.date_trajet}</p>
      ${!estAccepte && details.motif ? `<p style="color: #dc3545; font-weight: bold;">⚠️ Motif : ${details.motif}</p>` : ''}
    </div>

    ${estAccepte 
      ? `<p>Les coordonnées du conducteur sont maintenant disponibles dans votre historique de trajet.</p>` 
      : `<p>Votre paiement a été intégralement remboursé sur votre compte.</p>`
    }
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${getBaseURL()}/my-trips" style="background-color: #007bff; color: white; padding: 14px 30px; text-decoration: none; border-radius: 50px; font-weight: bold; display: inline-block;">
        Mes réservations
      </a>
    </div>
  `;

  return transporter.sendMail({
    from: '"SafarSalam" <hackersbro2004@gmail.com>',
    to: emailPassager,
    subject: estAccepte ? "✅ Réservation confirmée - SafarSalam" : "❌ Mise à jour de votre demande - SafarSalam",
    html: emailTemplate(content),
  });
};

// --- PAIEMENT & FONDS ---

exports.envoyerEmailPaiementBloque = async (email, prenom, details) => {
  const content = `
    <h2 style="color: #28a745; text-align: center;">Paiement Sécurisé ! 🛡️</h2>
    <p>Bonjour ${prenom},</p>
    <p>Nous avons bien reçu votre paiement de <strong>${details.montant} FDJ</strong> via <strong>${details.methode.toUpperCase()}</strong>.</p>
    
    <div style="background-color: #e9ecef; padding: 20px; border-radius: 12px; margin: 20px 0; border: 1px solid #ced4da;">
      <p><strong>Statut :</strong> Fonds sécurisés par SafarSalam (Escrow)</p>
      <p><strong>Trajet :</strong> ${details.depart} → ${details.destination}</p>
    </div>

    <p style="font-size: 14px; color: #666; background: #fff8e1; padding: 10px; border-radius: 8px;">
      💡 <strong>Comment ça marche ?</strong> L'argent est conservé en sécurité. Il ne sera versé au conducteur qu'une fois le trajet réellement démarré.
    </p>
  `;

  return transporter.sendMail({
    from: '"SafarSalam" <hackersbro2004@gmail.com>',
    to: email,
    subject: "🛡️ Paiement sécurisé (Escrow) - SafarSalam",
    html: emailTemplate(content),
  });
};

exports.envoyerEmailFondsLiberes = async (email, prenom, details) => {
  const content = `
    <h2 style="color: #28a745; text-align: center;">Fonds Transférés ! 💸</h2>
    <p>Bonjour ${prenom},</p>
    <p>Le trajet a commencé ! La somme de <strong>${details.montant} FDJ</strong> a été transférée sur votre compte.</p>
    
    <div style="background-color: #d4edda; padding: 20px; border-radius: 12px; margin: 20px 0;">
      <p><strong>📍 Trajet :</strong> ${details.depart} → ${details.destination}</p>
      <p><strong>📱 Mobile Money :</strong> ${details.telephone_conducteur} (${details.methode.toUpperCase()})</p>
    </div>

    <p>Merci d'avoir choisi SafarSalam !</p>
  `;

  return transporter.sendMail({
    from: '"SafarSalam" <hackersbro2004@gmail.com>',
    to: email,
    subject: "💸 Vos fonds ont été libérés - SafarSalam",
    html: emailTemplate(content),
  });
};

exports.envoyerEmailRemboursement = async (email, prenom, details) => {
  const content = `
    <h2 style="color: #dc3545; text-align: center;">Remboursement effectué 🔄</h2>
    <p>Bonjour ${prenom},</p>
    <p>Votre remboursement pour le trajet <strong>${details.depart} → ${details.destination}</strong> a été traité.</p>
    
    <div style="background-color: #f8d7da; padding: 20px; border-radius: 12px; margin: 20px 0; border: 1px solid #f5c6cb;">
      <p><strong>💰 Montant :</strong> ${details.montant_rembourse} FDJ</p>
      <p><strong>🔄 Méthode :</strong> ${details.methode.toUpperCase()}</p>
      ${details.raison ? `<p><strong>📝 Raison :</strong> ${details.raison}</p>` : ''}
    </div>
  `;

  return transporter.sendMail({
    from: '"SafarSalam" <hackersbro2004@gmail.com>',
    to: email,
    subject: "🔄 Remboursement effectué - SafarSalam",
    html: emailTemplate(content),
  });
};

// --- ANNULATION DU CONDUCTEUR ---

exports.envoyerEmailAnnulationConducteur = async (emailPassager, prenomPassager, details) => {
  const content = `
    <h2 style="color: #dc3545; text-align: center;">Trajet Annulé ⚠️</h2>
    <p>Bonjour ${prenomPassager},</p>
    <p>Nous regrettons de vous informer que le conducteur <strong>${details.conducteur_prenom}</strong> a annulé le trajet attendu :</p>
    
    <div style="background-color: #f8d7da; padding: 20px; border-radius: 12px; border-left: 5px solid #dc3545; margin: 20px 0; border: 1px solid #f5c6cb;">
      <p style="margin: 5px 0;"><strong>📍 Trajet :</strong> ${details.depart} → ${details.destination}</p>
      <p style="margin: 5px 0;"><strong>📅 Date :</strong> ${details.date_trajet}</p>
      <p style="margin: 5px 0;"><strong>⏰ Heure :</strong> ${details.heure_depart}</p>
      ${details.raison ? `<p style="margin: 10px 0;"><strong>📝 Raison :</strong> ${details.raison}</p>` : ''}
      <p style="margin: 10px 0; font-size: 18px; color: #dc3545;"><strong>💰 Remboursement : ${details.montant_rembourse} FDJ</strong></p>
      <p style="margin: 5px 0; font-size: 14px;">Paiement via ${details.methode}</p>
    </div>

    <div style="background-color: #e9ecef; padding: 15px; border-radius: 8px; margin: 20px 0;">
      <p style="margin: 0; font-size: 14px; color: #666;">
        <strong>✅ Remboursement automatique :</strong> Le montant a été immédiatement remboursé à votre compte Safe Parenting.
      </p>
    </div>

    <p>Nous comprenons que cette annulation peut être décevante. Pour nous aider à améliorer notre service, nous vous invitons à évaluer votre expérience avec ce conducteur :</p>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${getBaseURL()}/review/${details.trajet_id}/${details.conducteur_id}" style="background-color: #28a745; color: white; padding: 14px 30px; text-decoration: none; border-radius: 50px; font-weight: bold; display: inline-block; margin: 10px;">
        Évaluer le conducteur ⭐
      </a>
      <br>
      <a href="${getBaseURL()}/search" style="background-color: #007bff; color: white; padding: 14px 30px; text-decoration: none; border-radius: 50px; font-weight: bold; display: inline-block; margin: 10px;">
        Chercher un trajet
      </a>
    </div>

    <p style="font-size: 12px; color: #999;">Si vous avez des questions, veuillez contacter notre équipe d'assistance.</p>
  `;

  return transporter.sendMail({
    from: '"SafarSalam" <hackersbro2004@gmail.com>',
    to: emailPassager,
    subject: `⚠️ Annulation du trajet ${details.depart} → ${details.destination}`,
    html: emailTemplate(content),
  });
};

// --- SUSPENSIONS ADMINISTRATIVES ---

exports.envoyerEmailSuspensionUtilisateur = async (email, prenom, raison) => {
  const content = `
    <h2 style="color: #dc3545; text-align: center;">⚠️ Suspension de Compte</h2>
    <p>Bonjour ${prenom},</p>
    <p>Votre compte SafarSalam a été <strong>suspendu</strong> par nos services administratifs.</p>
    
    <div style="background-color: #f8d7da; padding: 20px; border-radius: 12px; border-left: 5px solid #dc3545; margin: 20px 0; border: 1px solid #f5c6cb;">
      <p style="margin: 0;"><strong>📋 Raison de la suspension :</strong></p>
      <p style="margin: 10px 0; font-size: 15px; color: #721c24;">${raison || "Violation des conditions d'utilisation"}</p>
    </div>

    <h3>Impacts :</h3>
    <ul style="font-size: 14px; color: #666; line-height: 1.8;">
      <li>❌ Vous ne pouvez plus vous connecter à votre compte</li>
      <li>❌ Vous ne pouvez plus créer de trajets</li>
      <li>❌ Vous ne pouvez plus faire de réservations</li>
      <li>❌ Vos trajets actuels sont annulés</li>
    </ul>

    <div style="background-color: #e9ecef; padding: 15px; border-radius: 8px; margin: 20px 0;">
      <p style="margin: 0; font-size: 14px; color: #666;">
        <strong>📞 Pour contester :</strong> Veuillez contacter notre équipe de support à support@safarsalam.dj ou appeler le +253 21 35 93 60
      </p>
    </div>

    <p style="color: #999; font-size: 12px; margin-top: 30px;">
      Cet email a été généré automatiquement. Veuillez ne pas y répondre.
    </p>
  `;

  return transporter.sendMail({
    from: '"SafarSalam" <hackersbro2004@gmail.com>',
    to: email,
    subject: "⚠️ Suspension de votre compte SafarSalam",
    html: emailTemplate(content),
  });
};

// --- ÉVALUATIONS ---

exports.envoyerEmailEvaluation = async (email, prenom, details) => {
  const content = `
    <h2 style="text-align: center;">⭐ Vous avez reçu une évaluation</h2>
    <p>Bonjour ${prenom},</p>
    <p><strong>${details.auteur_prenom}</strong> vous a évalué pour le trajet du <strong>${details.trajet_date}</strong> :</p>
    
    <div style="background-color: #f0f8ff; padding: 20px; border-radius: 12px; border-left: 5px solid #007bff; margin: 20px 0; border: 1px solid #d0e8ff;">
      <p style="margin: 5px 0;"><strong>📍 Trajet :</strong> ${details.trajet_depart} → ${details.trajet_destination}</p>
      <p style="margin: 10px 0;"><strong>⭐ Note :</strong> ${'⭐'.repeat(details.note)} (${details.note}/5)</p>
      ${details.commentaire ? `<p style="margin: 10px 0; font-style: italic; color: #555;"><strong>💬 Commentaire :</strong> "${details.commentaire}"</p>` : ''}
    </div>

    <p>Cette évaluation contribue à améliorer votre profil et aide d'autres utilisateurs à vous connaître.</p>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${getBaseURL()}/driver/profile" style="background-color: #007bff; color: white; padding: 14px 30px; text-decoration: none; border-radius: 50px; font-weight: bold; display: inline-block;">
        Voir mon profil
      </a>
    </div>

    <p style="font-size: 12px; color: #999;">Si vous pensez que cette évaluation est inappropriée, veuillez contacter notre équipe de support.</p>
  `;

  return transporter.sendMail({
    from: '"SafarSalam" <hackersbro2004@gmail.com>',
    to: email,
    subject: `⭐ ${details.auteur_prenom} vous a évalué`,
    html: emailTemplate(content),
  });
};

exports.envoyerEmailSuspensionTrajet = async (emailConducteur, prenomConducteur, details, raison) => {
  const content = `
    <h2 style="color: #dc3545; text-align: center;">⚠️ Trajet Suspendu</h2>
    <p>Bonjour ${prenomConducteur},</p>
    <p>Un de vos trajets a été <strong>suspendu</strong> par nos services administratifs.</p>
    
    <div style="background-color: #f8f9fa; padding: 20px; border-radius: 12px; border-left: 5px solid #ffc107; margin: 20px 0;">
      <p style="margin: 5px 0;"><strong>📍 Trajet :</strong> ${details.depart} → ${details.destination}</p>
      <p style="margin: 5px 0;"><strong>📅 Date :</strong> ${details.date_trajet}</p>
      <p style="margin: 5px 0;"><strong>⏰ Heure :</strong> ${details.heure_depart}</p>
    </div>

    <div style="background-color: #f8d7da; padding: 20px; border-radius: 12px; border-left: 5px solid #dc3545; margin: 20px 0; border: 1px solid #f5c6cb;">
      <p style="margin: 0;"><strong>📋 Raison de la suspension :</strong></p>
      <p style="margin: 10px 0; font-size: 15px; color: #721c24;">${raison || "Violation des conditions d'utilisation"}</p>
    </div>

    <h3>Actions automatiques :</h3>
    <ul style="font-size: 14px; color: #666; line-height: 1.8;">
      <li>✋ Le trajet n'apparaît plus dans les recherches</li>
      <li>✋ Les passagers ayant réservé reçoivent un remboursement automatique</li>
      <li>✋ Les notifications concernant ce trajet sont annulées</li>
    </ul>

    <div style="background-color: #e9ecef; padding: 15px; border-radius: 8px; margin: 20px 0;">
      <p style="margin: 0; font-size: 14px; color: #666;">
        <strong>📞 Pour contester :</strong> Contactez notre équipe de support
      </p>
    </div>
  `;

  return transporter.sendMail({
    from: '"SafarSalam" <hackersbro2004@gmail.com>',
    to: emailConducteur,
    subject: `⚠️ Suspension du trajet ${details.depart} → ${details.destination}`,
    html: emailTemplate(content),
  });
};