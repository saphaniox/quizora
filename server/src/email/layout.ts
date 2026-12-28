import type { EmailAction, EmailInfoRow, TemplateContent } from "./types.js";
import { isLanguage, type Language } from "../language.js";

const BRAND_TEAL = "#0f766e";
const BRAND_TEAL_LIGHT = "#ccfbf1";
const BRAND_NAVY = "#0f172a";
const BRAND_TEXT = "#334155";
const BRAND_MUTED = "#64748b";
const BRAND_BORDER = "#dbe4ea";
const BRAND_BG = "#eef5f5";
const BRAND_RED = "#dc2626";

type Copy = Partial<Record<Exclude<Language, "en">, string>>;

const localizedCopy: Record<string, Copy> = {
  "Learn, challenge & progress": {
    sw: "Jifunze, shindana na uendelee",
    fr: "Apprendre, relever des défis et progresser",
    es: "Aprende, supérate y progresa",
    pt: "Aprenda, desafie-se e progrida",
  },
  "Quitech official communication": {
    sw: "Ujumbe rasmi wa Quitech",
    fr: "Communication officielle de Quitech",
    es: "Comunicación oficial de Quitech",
    pt: "Comunicação oficial da Quitech",
  },
  "Need a hand?": {
    sw: "Unahitaji msaada?",
    fr: "Besoin d’aide ?",
    es: "¿Necesitas ayuda?",
    pt: "Precisa de ajuda?",
  },
  "Privacy Policy": {
    sw: "Sera ya Faragha",
    fr: "Politique de confidentialité",
    es: "Política de privacidad",
    pt: "Política de privacidade",
  },
  "Terms of Service": {
    sw: "Masharti ya Huduma",
    fr: "Conditions d’utilisation",
    es: "Términos del servicio",
    pt: "Termos de serviço",
  },
  "Manage email preferences": {
    sw: "Dhibiti mapendeleo ya barua pepe",
    fr: "Gérer les préférences e-mail",
    es: "Gestionar preferencias de correo",
    pt: "Gerir preferências de e-mail",
  },
  "Powered by": {
    sw: "Imewezeshwa na",
    fr: "Propulsé par",
    es: "Con tecnología de",
    pt: "Desenvolvido por",
  },
  "Write to": {
    sw: "Tuandikie",
    fr: "Écrivez à",
    es: "Escríbenos a",
    pt: "Escreva para",
  },
  "there": {
    sw: "hapo",
    fr: "vous",
    es: "ahí",
    pt: "aí",
  },
  "your quiz": {
    sw: "jaribio lako",
    fr: "votre quiz",
    es: "tu cuestionario",
    pt: "o seu questionário",
  },
  "Gold": { sw: "Dhahabu", fr: "Or", es: "Oro", pt: "Ouro" },
  "Platinum": { sw: "Platinamu", fr: "Platine", es: "Platino", pt: "Platina" },
  "Diamond": { sw: "Almasi", fr: "Diamant", es: "Diamante", pt: "Diamante" },
  "Hi {name},": {
    sw: "Habari {name},",
    fr: "Bonjour {name},",
    es: "Hola, {name}:",
    pt: "Olá, {name},",
  },
  "Hello Quitech team,": {
    sw: "Habari timu ya Quitech,",
    fr: "Bonjour à l’équipe Quitech,",
    es: "Hola, equipo de Quitech:",
    pt: "Olá, equipa Quitech,",
  },
  "You received this email because you have a Quitech account.": {
    sw: "Umepokea barua pepe hii kwa sababu una akaunti ya Quitech.",
    fr: "Vous recevez cet e-mail parce que vous avez un compte Quitech.",
    es: "Recibiste este correo porque tienes una cuenta de Quitech.",
    pt: "Recebeu este e-mail porque tem uma conta Quitech.",
  },
  "Welcome to Quitech, {name}!": {
    sw: "Karibu Quitech, {name}!",
    fr: "Bienvenue sur Quitech, {name} !",
    es: "¡Te damos la bienvenida a Quitech, {name}!",
    pt: "Boas-vindas à Quitech, {name}!",
  },
  "Your learning space is ready": {
    sw: "Nafasi yako ya kujifunzia iko tayari",
    fr: "Votre espace d’apprentissage est prêt",
    es: "Tu espacio de aprendizaje está listo",
    pt: "O seu espaço de aprendizagem está pronto",
  },
  "Choose a topic, take a focused round, and keep your progress moving.": {
    sw: "Chagua mada, fanya jaribio fupi na uendelee kupiga hatua.",
    fr: "Choisissez un sujet, faites une session ciblée et continuez à progresser.",
    es: "Elige un tema, completa una ronda y sigue avanzando.",
    pt: "Escolha um tema, faça uma ronda focada e continue a progredir.",
  },
  "Your Google account is now connected to Quitech. You can return to your quizzes and certificates from any supported device.": {
    sw: "Akaunti yako ya Google sasa imeunganishwa na Quitech. Unaweza kurejea kwenye maswali na vyeti vyako kutoka kwenye kifaa chochote kinachotumika.",
    fr: "Votre compte Google est maintenant associé à Quitech. Retrouvez vos quiz et certificats depuis tout appareil compatible.",
    es: "Tu cuenta de Google ya está conectada a Quitech. Puedes volver a tus cuestionarios y certificados desde cualquier dispositivo compatible.",
    pt: "A sua conta Google está agora ligada à Quitech. Pode voltar aos seus questionários e certificados em qualquer dispositivo compatível.",
  },
  "Thanks for creating your Quitech account. Your scores, progress, and certificates can now stay connected to you.": {
    sw: "Asante kwa kufungua akaunti ya Quitech. Alama, maendeleo na vyeti vyako sasa vitahifadhiwa kwenye akaunti yako.",
    fr: "Merci d’avoir créé votre compte Quitech. Vos scores, votre progression et vos certificats sont désormais associés à votre compte.",
    es: "Gracias por crear tu cuenta de Quitech. Tus puntuaciones, avances y certificados quedarán asociados a tu cuenta.",
    pt: "Obrigado por criar a sua conta Quitech. As suas pontuações, progresso e certificados ficam agora associados à sua conta.",
  },
  "Start with a short practice round, review what you missed, and build from there.": {
    sw: "Anza na jaribio fupi la mazoezi, kagua uliyokosea na uendelee kutoka hapo.",
    fr: "Commencez par une courte session d’entraînement, revoyez vos erreurs et poursuivez.",
    es: "Empieza con una ronda breve, revisa tus errores y continúa desde ahí.",
    pt: "Comece com uma ronda curta de prática, reveja os erros e continue a partir daí.",
  },
  "Choose from academic subjects, career skills, football, and other fan favourites": {
    sw: "Chagua masomo, ujuzi wa kazi, soka na mada nyingine zinazopendwa na mashabiki",
    fr: "Choisissez parmi les matières scolaires, les compétences professionnelles, le football et d’autres sujets favoris",
    es: "Elige entre asignaturas, habilidades profesionales, fútbol y otros temas favoritos",
    pt: "Escolha entre disciplinas, competências profissionais, futebol e outros temas favoritos",
  },
  "Save unfinished quizzes and continue later": {
    sw: "Hifadhi maswali ambayo hujamaliza na uendelee baadaye",
    fr: "Enregistrez les quiz inachevés et reprenez-les plus tard",
    es: "Guarda los cuestionarios sin terminar y continúa más tarde",
    pt: "Guarde os questionários inacabados e continue mais tarde",
  },
  "Earn verifiable certificates on full-section passes": {
    sw: "Pata vyeti vinavyoweza kuthibitishwa unapofaulu sehemu nzima",
    fr: "Obtenez des certificats vérifiables en réussissant une section complète",
    es: "Obtén certificados verificables al aprobar una sección completa",
    pt: "Obtenha certificados verificáveis ao concluir uma secção com aprovação",
  },
  "Your Google account is connected to Quitech.": {
    sw: "Akaunti yako ya Google imeunganishwa na Quitech.",
    fr: "Votre compte Google est associé à Quitech.",
    es: "Tu cuenta de Google está conectada a Quitech.",
    pt: "A sua conta Google está ligada à Quitech.",
  },
  "Your Quitech account is ready.": {
    sw: "Akaunti yako ya Quitech iko tayari.",
    fr: "Votre compte Quitech est prêt.",
    es: "Tu cuenta de Quitech está lista.",
    pt: "A sua conta Quitech está pronta.",
  },
  "Take focused quizzes, save progress, and earn verifiable certificates.": {
    sw: "Fanya maswali mafupi, hifadhi maendeleo na upate vyeti vinavyoweza kuthibitishwa.",
    fr: "Faites des quiz ciblés, enregistrez votre progression et obtenez des certificats vérifiables.",
    es: "Completa cuestionarios, guarda tu progreso y obtén certificados verificables.",
    pt: "Faça questionários focados, guarde o progresso e obtenha certificados verificáveis.",
  },
  "Choose a quiz": { sw: "Chagua jaribio", fr: "Choisir un quiz", es: "Elegir cuestionario", pt: "Escolher questionário" },
  "You received this email because you created a Quitech account.": {
    sw: "Umepokea barua pepe hii kwa sababu ulifungua akaunti ya Quitech.",
    fr: "Vous recevez cet e-mail parce que vous avez créé un compte Quitech.",
    es: "Recibiste este correo porque creaste una cuenta de Quitech.",
    pt: "Recebeu este e-mail porque criou uma conta Quitech.",
  },
  "Reset your Quitech password": {
    sw: "Weka upya nenosiri lako la Quitech",
    fr: "Réinitialiser votre mot de passe Quitech",
    es: "Restablece tu contraseña de Quitech",
    pt: "Redefina a sua palavra-passe Quitech",
  },
  "Choose a new password": { sw: "Chagua nenosiri jipya", fr: "Choisissez un nouveau mot de passe", es: "Elige una contraseña nueva", pt: "Escolha uma nova palavra-passe" },
  "Your secure password reset link is ready.": { sw: "Kiungo salama cha kuweka upya nenosiri kiko tayari.", fr: "Votre lien sécurisé de réinitialisation du mot de passe est prêt.", es: "Tu enlace seguro para restablecer la contraseña está listo.", pt: "A ligação segura para redefinir a palavra-passe está pronta." },
  "We received a request to reset the password for your Quitech account.": { sw: "Tumepokea ombi la kuweka upya nenosiri la akaunti yako ya Quitech.", fr: "Nous avons reçu une demande de réinitialisation du mot de passe de votre compte Quitech.", es: "Recibimos una solicitud para restablecer la contraseña de tu cuenta de Quitech.", pt: "Recebemos um pedido para redefinir a palavra-passe da sua conta Quitech." },
  "This link expires in one hour. If you did not request it, leave your password unchanged.": { sw: "Kiungo hiki kitaisha muda baada ya saa moja. Ikiwa hukuomba, usibadilishe nenosiri lako.", fr: "Ce lien expire dans une heure. Si vous n’avez pas fait cette demande, ne modifiez pas votre mot de passe.", es: "Este enlace caduca en una hora. Si no lo solicitaste, no cambies tu contraseña.", pt: "Esta ligação expira dentro de uma hora. Se não fez o pedido, não altere a sua palavra-passe." },
  "We received a request to reset your Quitech password.": { sw: "Tumepokea ombi la kuweka upya nenosiri lako la Quitech.", fr: "Nous avons reçu une demande de réinitialisation de votre mot de passe Quitech.", es: "Recibimos una solicitud para restablecer tu contraseña de Quitech.", pt: "Recebemos um pedido para redefinir a sua palavra-passe Quitech." },
  "The secure link expires in one hour.": { sw: "Kiungo salama kitaisha muda baada ya saa moja.", fr: "Le lien sécurisé expire dans une heure.", es: "El enlace seguro caduca en una hora.", pt: "A ligação segura expira dentro de uma hora." },
  "If you did not request it, you can ignore this email.": { sw: "Ikiwa hukuomba, unaweza kupuuza barua pepe hii.", fr: "Si vous n’êtes pas à l’origine de cette demande, vous pouvez ignorer cet e-mail.", es: "Si no lo solicitaste, puedes ignorar este correo.", pt: "Se não fez o pedido, pode ignorar este e-mail." },
  "Reset password": { sw: "Weka upya nenosiri", fr: "Réinitialiser le mot de passe", es: "Restablecer contraseña", pt: "Redefinir palavra-passe" },
  "You received this security email after a password reset request.": { sw: "Umepokea barua pepe hii ya usalama baada ya ombi la kuweka upya nenosiri.", fr: "Vous recevez cet e-mail de sécurité à la suite d’une demande de réinitialisation du mot de passe.", es: "Recibiste este correo de seguridad tras una solicitud para restablecer la contraseña.", pt: "Recebeu este e-mail de segurança após um pedido para redefinir a palavra-passe." },
  "Your Quitech password was changed": { sw: "Nenosiri lako la Quitech limebadilishwa", fr: "Votre mot de passe Quitech a été modifié", es: "Se cambió tu contraseña de Quitech", pt: "A sua palavra-passe Quitech foi alterada" },
  "Password changed successfully": { sw: "Nenosiri limebadilishwa", fr: "Mot de passe modifié", es: "Contraseña cambiada correctamente", pt: "Palavra-passe alterada com sucesso" },
  "Your account password has been updated.": { sw: "Nenosiri la akaunti yako limesasishwa.", fr: "Le mot de passe de votre compte a été mis à jour.", es: "Se actualizó la contraseña de tu cuenta.", pt: "A palavra-passe da sua conta foi atualizada." },
  "Your Quitech password was changed successfully.": { sw: "Nenosiri lako la Quitech limebadilishwa.", fr: "Votre mot de passe Quitech a été modifié.", es: "Se cambió tu contraseña de Quitech.", pt: "A sua palavra-passe Quitech foi alterada." },
  "If this was not you, reset your password immediately and contact Quitech support.": { sw: "Ikiwa hukuwa wewe, weka upya nenosiri mara moja na uwasiliane na usaidizi wa Quitech.", fr: "Si vous n’êtes pas à l’origine de ce changement, réinitialisez immédiatement votre mot de passe et contactez l’assistance Quitech.", es: "Si no fuiste tú, restablece la contraseña de inmediato y contacta con el soporte de Quitech.", pt: "Se não foi você, redefina imediatamente a palavra-passe e contacte o apoio da Quitech." },
  "Your Quitech password was changed.": { sw: "Nenosiri lako la Quitech limebadilishwa.", fr: "Votre mot de passe Quitech a été modifié.", es: "Se cambió tu contraseña de Quitech.", pt: "A sua palavra-passe Quitech foi alterada." },
  "If this was not you, reset it immediately and contact support.": { sw: "Ikiwa hukuwa wewe, liweke upya mara moja na uwasiliane na usaidizi.", fr: "Si vous n’êtes pas à l’origine de ce changement, réinitialisez-le immédiatement et contactez l’assistance.", es: "Si no fuiste tú, restablécela de inmediato y contacta con soporte.", pt: "Se não foi você, redefina-a imediatamente e contacte o apoio." },
  "Review my account": { sw: "Kagua akaunti yangu", fr: "Vérifier mon compte", es: "Revisar mi cuenta", pt: "Rever a minha conta" },
  "New sign-in to your Quitech account": { sw: "Kuingia kupya kwenye akaunti yako ya Quitech", fr: "Nouvelle connexion à votre compte Quitech", es: "Nuevo inicio de sesión en tu cuenta de Quitech", pt: "Novo início de sessão na sua conta Quitech" },
  "We noticed a new sign-in": { sw: "Tumegundua mtu ameingia", fr: "Nous avons détecté une nouvelle connexion", es: "Detectamos un nuevo inicio de sesión", pt: "Detetámos um novo início de sessão" },
  "Review this account activity if you do not recognize it.": { sw: "Kagua shughuli hii ya akaunti ikiwa huitambui.", fr: "Vérifiez cette activité si vous ne la reconnaissez pas.", es: "Revisa esta actividad si no la reconoces.", pt: "Reveja esta atividade se não a reconhecer." },
  "A device has just signed in to your Quitech account.": { sw: "Kifaa kimeingia kwenye akaunti yako ya Quitech hivi punde.", fr: "Un appareil vient de se connecter à votre compte Quitech.", es: "Se acaba de iniciar sesión en tu cuenta de Quitech desde un dispositivo.", pt: "Um dispositivo acabou de iniciar sessão na sua conta Quitech." },
  "No action is needed if this was you. Otherwise, change your password now.": { sw: "Huhitaji kufanya chochote ikiwa ni wewe. La sivyo, badilisha nenosiri sasa.", fr: "Aucune action n’est nécessaire si c’était vous. Sinon, modifiez votre mot de passe.", es: "No tienes que hacer nada si fuiste tú. De lo contrario, cambia la contraseña ahora.", pt: "Não precisa de fazer nada se foi você. Caso contrário, altere já a palavra-passe." },
  "A device signed in to your Quitech account.": { sw: "Kifaa kimeingia kwenye akaunti yako ya Quitech.", fr: "Un appareil s’est connecté à votre compte Quitech.", es: "Un dispositivo inició sesión en tu cuenta de Quitech.", pt: "Um dispositivo iniciou sessão na sua conta Quitech." },
  "Change your password if you do not recognize this activity.": { sw: "Badilisha nenosiri ikiwa huitambui shughuli hii.", fr: "Modifiez votre mot de passe si vous ne reconnaissez pas cette activité.", es: "Cambia la contraseña si no reconoces esta actividad.", pt: "Altere a palavra-passe se não reconhecer esta atividade." },
  "Device": { sw: "Kifaa", fr: "Appareil", es: "Dispositivo", pt: "Dispositivo" },
  "Location": { sw: "Mahali", fr: "Lieu", es: "Ubicación", pt: "Localização" },
  "Time": { sw: "Muda", fr: "Heure", es: "Hora", pt: "Hora" },
  "Unknown device": { sw: "Kifaa kisichojulikana", fr: "Appareil inconnu", es: "Dispositivo desconocido", pt: "Dispositivo desconhecido" },
  "Not available": { sw: "Haipatikani", fr: "Indisponible", es: "No disponible", pt: "Indisponível" },
  "Secure my account": { sw: "Linda akaunti yangu", fr: "Sécuriser mon compte", es: "Proteger mi cuenta", pt: "Proteger a minha conta" },
  "Your Quitech account was deleted": { sw: "Akaunti yako ya Quitech imefutwa", fr: "Votre compte Quitech a été supprimé", es: "Se eliminó tu cuenta de Quitech", pt: "A sua conta Quitech foi eliminada" },
  "Account deletion completed": { sw: "Ufutaji wa akaunti umekamilika", fr: "Suppression du compte terminée", es: "Se completó la eliminación de la cuenta", pt: "Eliminação da conta concluída" },
  "Your Quitech login account has been removed.": { sw: "Akaunti yako ya kuingia Quitech imeondolewa.", fr: "Votre compte de connexion Quitech a été supprimé.", es: "Se eliminó tu cuenta de acceso a Quitech.", pt: "A sua conta de acesso à Quitech foi removida." },
  "Your Quitech account and active sessions have been removed as requested.": { sw: "Akaunti yako ya Quitech na vipindi vyote vilivyo wazi vimeondolewa kama ulivyoomba.", fr: "Votre compte Quitech et vos sessions actives ont été supprimés comme demandé.", es: "Se eliminaron tu cuenta de Quitech y las sesiones activas, tal como solicitaste.", pt: "A sua conta Quitech e as sessões ativas foram removidas conforme solicitado." },
  "Thank you for the time you spent learning with us. You are welcome back whenever you are ready.": { sw: "Asante kwa muda uliotumia kujifunza nasi. Utakaribishwa tena ukiwa tayari.", fr: "Merci d’avoir appris avec nous. Vous serez toujours le bienvenu lorsque vous serez prêt.", es: "Gracias por el tiempo que aprendiste con nosotros. Puedes volver cuando quieras.", pt: "Obrigado pelo tempo que passou a aprender connosco. Será bem-vindo quando estiver pronto." },
  "Thank you for learning with us.": { sw: "Asante kwa kujifunza nasi.", fr: "Merci d’avoir appris avec nous.", es: "Gracias por aprender con nosotros.", pt: "Obrigado por aprender connosco." },
  "Visit Quitech": { sw: "Tembelea Quitech", fr: "Visiter Quitech", es: "Visitar Quitech", pt: "Visitar a Quitech" },
  "You received this final confirmation because your account was deleted.": { sw: "Umepokea uthibitisho huu wa mwisho kwa sababu akaunti yako imefutwa.", fr: "Vous recevez cette confirmation finale car votre compte a été supprimé.", es: "Recibiste esta confirmación final porque se eliminó tu cuenta.", pt: "Recebeu esta confirmação final porque a sua conta foi eliminada." },
  "Your Quitech profile was updated": { sw: "Wasifu wako wa Quitech umesasishwa", fr: "Votre profil Quitech a été mis à jour", es: "Se actualizó tu perfil de Quitech", pt: "O seu perfil Quitech foi atualizado" },
  "Profile details saved": { sw: "Maelezo ya wasifu yamehifadhiwa", fr: "Profil enregistré", es: "Datos del perfil guardados", pt: "Dados do perfil guardados" },
  "Your display name has been updated.": { sw: "Jina lako la kuonyesha limesasishwa.", fr: "Votre nom d’affichage a été mis à jour.", es: "Se actualizó tu nombre visible.", pt: "O seu nome de apresentação foi atualizado." },
  "Your Quitech profile details were updated successfully.": { sw: "Maelezo ya wasifu wako wa Quitech yamesasishwa.", fr: "Les informations de votre profil Quitech ont été mises à jour.", es: "Se actualizaron los datos de tu perfil de Quitech.", pt: "Os dados do seu perfil Quitech foram atualizados." },
  "Display name": { sw: "Jina la kuonyesha", fr: "Nom d’affichage", es: "Nombre visible", pt: "Nome de apresentação" },
  "Open account settings": { sw: "Fungua mipangilio ya akaunti", fr: "Ouvrir les paramètres du compte", es: "Abrir configuración de la cuenta", pt: "Abrir definições da conta" },
  "A temporary Quitech password was created": { sw: "Nenosiri la muda la Quitech limeundwa", fr: "Un mot de passe temporaire Quitech a été créé", es: "Se creó una contraseña temporal de Quitech", pt: "Foi criada uma palavra-passe temporária Quitech" },
  "Sign in with your temporary password": { sw: "Ingia kwa kutumia nenosiri lako la muda", fr: "Connectez-vous avec votre mot de passe temporaire", es: "Inicia sesión con tu contraseña temporal", pt: "Inicie sessão com a sua palavra-passe temporária" },
  "An administrator reset your Quitech password.": { sw: "Msimamizi ameweka upya nenosiri lako la Quitech.", fr: "Un administrateur a réinitialisé votre mot de passe Quitech.", es: "Un administrador restableció tu contraseña de Quitech.", pt: "Um administrador redefiniu a sua palavra-passe Quitech." },
  "A Quitech administrator created a temporary password for your account.": { sw: "Msimamizi wa Quitech ameunda nenosiri la muda la akaunti yako.", fr: "Un administrateur Quitech a créé un mot de passe temporaire pour votre compte.", es: "Un administrador de Quitech creó una contraseña temporal para tu cuenta.", pt: "Um administrador da Quitech criou uma palavra-passe temporária para a sua conta." },
  "Sign in and replace this temporary password immediately. Do not share it.": { sw: "Ingia na ubadilishe nenosiri hili la muda mara moja. Usilishiriki.", fr: "Connectez-vous et remplacez immédiatement ce mot de passe temporaire. Ne le partagez pas.", es: "Inicia sesión y cambia esta contraseña temporal de inmediato. No la compartas.", pt: "Inicie sessão e altere imediatamente esta palavra-passe temporária. Não a partilhe." },
  "A temporary password was created for your Quitech account.": { sw: "Nenosiri la muda limeundwa kwa akaunti yako ya Quitech.", fr: "Un mot de passe temporaire a été créé pour votre compte Quitech.", es: "Se creó una contraseña temporal para tu cuenta de Quitech.", pt: "Foi criada uma palavra-passe temporária para a sua conta Quitech." },
  "Temporary password: {value}": { sw: "Nenosiri la muda: {value}", fr: "Mot de passe temporaire : {value}", es: "Contraseña temporal: {value}", pt: "Palavra-passe temporária: {value}" },
  "Sign in and change it immediately.": { sw: "Ingia na ulibadilishe mara moja.", fr: "Connectez-vous et modifiez-la immédiatement.", es: "Inicia sesión y cámbiala de inmediato.", pt: "Inicie sessão e altere-a imediatamente." },
  "Temporary password": { sw: "Nenosiri la muda", fr: "Mot de passe temporaire", es: "Contraseña temporal", pt: "Palavra-passe temporária" },
  "Sign in securely": { sw: "Ingia kwa usalama", fr: "Se connecter en toute sécurité", es: "Iniciar sesión de forma segura", pt: "Iniciar sessão em segurança" },
  "Your Quitech account access changed": { sw: "Ufikiaji wa akaunti yako ya Quitech umebadilika", fr: "L’accès à votre compte Quitech a changé", es: "Cambió el acceso a tu cuenta de Quitech", pt: "O acesso à sua conta Quitech foi alterado" },
  "Account role updated": { sw: "Jukumu la akaunti limesasishwa", fr: "Rôle du compte mis à jour", es: "Rol de la cuenta actualizado", pt: "Função da conta atualizada" },
  "An administrator changed your Quitech account access.": { sw: "Msimamizi amebadilisha ufikiaji wa akaunti yako ya Quitech.", fr: "Un administrateur a modifié l’accès à votre compte Quitech.", es: "Un administrador cambió el acceso a tu cuenta de Quitech.", pt: "Um administrador alterou o acesso à sua conta Quitech." },
  "Your Quitech account role is now {role}.": { sw: "Jukumu la akaunti yako ya Quitech sasa ni {role}.", fr: "Le rôle de votre compte Quitech est désormais {role}.", es: "El rol de tu cuenta de Quitech ahora es {role}.", pt: "A função da sua conta Quitech é agora {role}." },
  "Current role": { sw: "Jukumu la sasa", fr: "Rôle actuel", es: "Rol actual", pt: "Função atual" },
  "A strong round completed": { sw: "Umemaliza jaribio vizuri", fr: "Une belle session terminée", es: "Una gran ronda completada", pt: "Uma boa ronda concluída" },
  "Keep building from this round": { sw: "Endelea kujenga kutoka kwenye jaribio hili", fr: "Continuez à progresser à partir de cette session", es: "Sigue avanzando desde esta ronda", pt: "Continue a progredir a partir desta ronda" },
  "Your {quizTitle} result is ready.": { sw: "Matokeo yako ya {quizTitle} yako tayari.", fr: "Votre résultat pour {quizTitle} est prêt.", es: "Tus resultados de {quizTitle} están listos.", pt: "O resultado de {quizTitle} está pronto." },
  "You completed {quizTitle} with {percentage}%. Take a moment to enjoy the progress you earned.": { sw: "Umemaliza {quizTitle} kwa {percentage}%. Furahia maendeleo uliyopata.", fr: "Vous avez terminé {quizTitle} avec {percentage} %. Prenez le temps d’apprécier vos progrès.", es: "Completaste {quizTitle} con un {percentage} %. Tómate un momento para valorar tu progreso.", pt: "Concluiu {quizTitle} com {percentage}%. Tire um momento para apreciar o progresso alcançado." },
  "You completed {quizTitle} with {percentage}%. Review the missed answers and try again when you feel ready.": { sw: "Umemaliza {quizTitle} kwa {percentage}%. Kagua majibu uliyokosa na ujaribu tena ukiwa tayari.", fr: "Vous avez terminé {quizTitle} avec {percentage} %. Revoyez les réponses manquées et réessayez lorsque vous vous sentirez prêt.", es: "Completaste {quizTitle} con un {percentage} %. Revisa las respuestas incorrectas y vuelve a intentarlo cuando quieras.", pt: "Concluiu {quizTitle} com {percentage}%. Reveja as respostas erradas e tente novamente quando estiver pronto." },
  "Progress is rarely one perfect leap. This result is another solid step.": { sw: "Maendeleo mara nyingi si hatua moja kamili. Matokeo haya ni hatua nyingine nzuri.", fr: "Les progrès ne se font presque jamais en un seul bond parfait. Ce résultat est une nouvelle étape solide.", es: "El progreso rara vez llega de un solo salto perfecto. Este resultado es otro paso firme.", pt: "O progresso raramente acontece num único salto perfeito. Este resultado é mais um passo firme." },
  "A lower score is useful information, not a finish line.": { sw: "Alama ya chini ni taarifa muhimu, si mwisho wa safari.", fr: "Un score plus faible est une information utile, pas une fin en soi.", es: "Una puntuación más baja aporta información útil; no es el final.", pt: "Uma pontuação mais baixa é informação útil, não um ponto final." },
  "Quiz: {quizTitle}": { sw: "Jaribio: {quizTitle}", fr: "Questionnaire : {quizTitle}", es: "Cuestionario: {quizTitle}", pt: "Questionário: {quizTitle}" },
  "Result: {score}/{maxScore} ({percentage}%)": { sw: "Matokeo: {score}/{maxScore} ({percentage}%)", fr: "Résultat : {score}/{maxScore} ({percentage} %)", es: "Resultado: {score}/{maxScore} ({percentage} %)", pt: "Resultado: {score}/{maxScore} ({percentage}%)" },
  "Well done on completing this round.": { sw: "Hongera kwa kumaliza jaribio hili.", fr: "Bravo d’avoir terminé cette session.", es: "Enhorabuena por completar esta ronda.", pt: "Parabéns por concluir esta ronda." },
  "Review and try again when ready.": { sw: "Kagua na ujaribu tena ukiwa tayari.", fr: "Revoyez vos réponses et réessayez lorsque vous serez prêt.", es: "Revisa tus respuestas y vuelve a intentarlo cuando quieras.", pt: "Reveja as respostas e tente novamente quando estiver pronto." },
  "Quiz": { sw: "Jaribio", fr: "Questionnaire", es: "Cuestionario", pt: "Questionário" },
  "Score": { sw: "Alama", fr: "Résultat", es: "Puntuación", pt: "Pontuação" },
  "Score: {score}/{maxScore}": { sw: "Alama: {score}/{maxScore}", fr: "Résultat : {score}/{maxScore}", es: "Puntuación: {score}/{maxScore}", pt: "Pontuação: {score}/{maxScore}" },
  "Percentage": { sw: "Asilimia", fr: "Pourcentage", es: "Porcentaje", pt: "Percentagem" },
  "See my result": { sw: "Ona matokeo yangu", fr: "Voir mon résultat", es: "Ver mi resultado", pt: "Ver o meu resultado" },
  "Practice again": { sw: "Fanya mazoezi tena", fr: "M’entraîner à nouveau", es: "Practicar de nuevo", pt: "Praticar novamente" },
  "You received this because learning-result emails are enabled.": { sw: "Umepokea barua pepe hii kwa sababu umewasha ujumbe wa matokeo ya kujifunza.", fr: "Vous recevez cet e-mail car les notifications de résultats d’apprentissage sont activées.", es: "Recibiste este correo porque están activados los correos de resultados de aprendizaje.", pt: "Recebeu este e-mail porque as notificações de resultados de aprendizagem estão ativadas." },
  "New personal best in {quizTitle}": { sw: "Rekodi yako binafsi mpya katika {quizTitle}", fr: "Nouveau record personnel dans {quizTitle}", es: "Nueva mejor marca personal en {quizTitle}", pt: "Novo recorde pessoal em {quizTitle}" },
  "You raised your best score": { sw: "Umeongeza alama yako bora", fr: "Vous avez amélioré votre meilleur score", es: "Mejoraste tu mejor puntuación", pt: "Melhorou a sua melhor pontuação" },
  "Your best {quizTitle} result is now {percentage}%.": { sw: "Matokeo yako bora ya {quizTitle} sasa ni {percentage}%.", fr: "Votre meilleur résultat à {quizTitle} est désormais de {percentage} %.", es: "Tu mejor resultado en {quizTitle} ahora es del {percentage} %.", pt: "O seu melhor resultado em {quizTitle} é agora de {percentage}%." },
  "You have set a new personal best of {percentage}% in {quizTitle}.": { sw: "Umeweka rekodi mpya binafsi ya {percentage}% katika {quizTitle}.", fr: "Vous avez établi un nouveau record personnel de {percentage} % dans {quizTitle}.", es: "Has establecido una nueva mejor marca personal del {percentage} % en {quizTitle}.", pt: "Alcançou um novo recorde pessoal de {percentage}% em {quizTitle}." },
  "That improvement belongs to you. Keep the momentum at a pace you can sustain.": { sw: "Maboresho hayo ni yako. Endelea kwa kasi unayoweza kudumisha.", fr: "Cette amélioration est la vôtre. Gardez votre élan à un rythme durable.", es: "Ese avance es tuyo. Mantén el ritmo que puedas sostener.", pt: "Esta melhoria é sua. Mantenha o ritmo que consegue sustentar." },
  "You set a new personal best in {quizTitle}.": { sw: "Umeweka rekodi mpya binafsi katika {quizTitle}.", fr: "Vous avez établi un nouveau record personnel dans {quizTitle}.", es: "Has establecido una nueva mejor marca personal en {quizTitle}.", pt: "Alcançou um novo recorde pessoal em {quizTitle}." },
  "New best: {percentage}%": { sw: "Rekodi mpya: {percentage}%", fr: "Nouveau record : {percentage} %", es: "Nueva marca: {percentage} %", pt: "Novo recorde: {percentage}%" },
  "Previous best": { sw: "Rekodi ya awali", fr: "Meilleur score précédent", es: "Mejor marca anterior", pt: "Recorde anterior" },
  "New best": { sw: "Rekodi mpya", fr: "Nouveau record", es: "Nueva marca", pt: "Novo recorde" },
  "View learning history": { sw: "Ona historia ya kujifunza", fr: "Voir mon historique d’apprentissage", es: "Ver historial de aprendizaje", pt: "Ver histórico de aprendizagem" },
  "You earned a {awardName} certificate in {quizTitle}": { sw: "Umepata cheti cha {awardName} katika {quizTitle}", fr: "Vous avez obtenu un certificat {awardName} dans {quizTitle}", es: "Obtuviste un certificado {awardName} en {quizTitle}", pt: "Obteve um certificado {awardName} em {quizTitle}" },
  "Your certificate is ready": { sw: "Cheti chako kiko tayari", fr: "Votre certificat est prêt", es: "Tu certificado está listo", pt: "O seu certificado está pronto" },
  "You completed {maxScore} questions in {quizTitle} with {percentage}% and earned a verifiable {awardName} certificate.": { sw: "Umemaliza maswali {maxScore} katika {quizTitle} kwa {percentage}% na kupata cheti cha {awardName} kinachoweza kuthibitishwa.", fr: "Vous avez répondu à {maxScore} questions dans {quizTitle} avec {percentage} % et obtenu un certificat {awardName} vérifiable.", es: "Completaste {maxScore} preguntas de {quizTitle} con un {percentage} % y obtuviste un certificado {awardName} verificable.", pt: "Concluiu {maxScore} perguntas em {quizTitle} com {percentage}% e obteve um certificado {awardName} verificável." },
  "You completed {maxScore} questions in {quizTitle} with {percentage}% and earned a {awardName} certificate.": { sw: "Umemaliza maswali {maxScore} katika {quizTitle} kwa {percentage}% na kupata cheti cha {awardName}.", fr: "Vous avez répondu à {maxScore} questions dans {quizTitle} avec {percentage} % et obtenu un certificat {awardName}.", es: "Completaste {maxScore} preguntas de {quizTitle} con un {percentage} % y obtuviste un certificado {awardName}.", pt: "Concluiu {maxScore} perguntas em {quizTitle} com {percentage}% e obteve um certificado {awardName}." },
  "You earned a verifiable {awardName} certificate for completing {maxScore} questions in {quizTitle}.": { sw: "Umepata cheti cha {awardName} kinachoweza kuthibitishwa baada ya kumaliza maswali {maxScore} katika {quizTitle}.", fr: "Vous avez obtenu un certificat {awardName} vérifiable après avoir répondu à {maxScore} questions dans {quizTitle}.", es: "Obtuviste un certificado {awardName} verificable al completar {maxScore} preguntas de {quizTitle}.", pt: "Obteve um certificado {awardName} verificável ao concluir {maxScore} perguntas em {quizTitle}." },
  "This document is evidence of the focused work you completed. Keep it, share it, and let it remind you what steady effort can produce.": { sw: "Hati hii inathibitisha kazi nzuri uliyokamilisha. Ihifadhi, ishiriki na ikukumbushe matokeo ya juhudi endelevu.", fr: "Ce document témoigne du travail concentré que vous avez accompli. Conservez-le, partagez-le et souvenez-vous de ce que la persévérance permet.", es: "Este documento demuestra el trabajo que completaste. Guárdalo, compártelo y recuerda lo que puedes lograr con constancia.", pt: "Este documento comprova o trabalho focado que concluiu. Guarde-o, partilhe-o e recorde o que o esforço consistente pode alcançar." },
  "You earned a {awardName} certificate in {quizTitle}.": { sw: "Umepata cheti cha {awardName} katika {quizTitle}.", fr: "Vous avez obtenu un certificat {awardName} dans {quizTitle}.", es: "Obtuviste un certificado {awardName} en {quizTitle}.", pt: "Obteve um certificado {awardName} em {quizTitle}." },
  "Questions completed: {maxScore}": { sw: "Maswali yaliyokamilishwa: {maxScore}", fr: "Questions terminées : {maxScore}", es: "Preguntas completadas: {maxScore}", pt: "Perguntas concluídas: {maxScore}" },
  "Score: {score}/{maxScore} ({percentage}%)": { sw: "Alama: {score}/{maxScore} ({percentage}%)", fr: "Score : {score}/{maxScore} ({percentage} %)", es: "Puntuación: {score}/{maxScore} ({percentage} %)", pt: "Pontuação: {score}/{maxScore} ({percentage}%)" },
  "Certificate code: {certificateCode}": { sw: "Nambari ya cheti: {certificateCode}", fr: "Code du certificat : {certificateCode}", es: "Código del certificado: {certificateCode}", pt: "Código do certificado: {certificateCode}" },
  "Achievement": { sw: "Mafanikio", fr: "Distinction", es: "Logro", pt: "Conquista" },
  "Certificate code": { sw: "Nambari ya cheti", fr: "Code du certificat", es: "Código del certificado", pt: "Código do certificado" },
  "View and download certificate": { sw: "Tazama na upakue cheti", fr: "Voir et télécharger le certificat", es: "Ver y descargar certificado", pt: "Ver e transferir certificado" },
  "You moved up the {quizTitle} leaderboard": { sw: "Umepanda kwenye orodha ya wanaoongoza ya {quizTitle}", fr: "Vous avez progressé au classement de {quizTitle}", es: "Subiste puestos en la clasificación de {quizTitle}", pt: "Subiu na tabela de classificação de {quizTitle}" },
  "Your ranking improved": { sw: "Nafasi yako imeimarika", fr: "Votre classement s’est amélioré", es: "Mejoró tu clasificación", pt: "A sua classificação melhorou" },
  "You are now ranked #{rank} for {quizTitle}.": { sw: "Sasa uko nafasi ya #{rank} katika {quizTitle}.", fr: "Vous êtes maintenant classé nº {rank} pour {quizTitle}.", es: "Ahora ocupas el puesto #{rank} en {quizTitle}.", pt: "Está agora na posição #{rank} em {quizTitle}." },
  "Your latest result moved you to position #{rank} on the {quizTitle} leaderboard.": { sw: "Matokeo yako ya hivi karibuni yamekupandisha hadi nafasi ya #{rank} kwenye orodha ya {quizTitle}.", fr: "Votre dernier résultat vous place à la position nº {rank} du classement de {quizTitle}.", es: "Tu último resultado te situó en el puesto #{rank} de la clasificación de {quizTitle}.", pt: "O seu resultado mais recente colocou-o na posição #{rank} da tabela de {quizTitle}." },
  "Position": { sw: "Nafasi", fr: "Rang", es: "Posición", pt: "Posição" },
  "Best score": { sw: "Alama bora", fr: "Meilleur score", es: "Mejor puntuación", pt: "Melhor pontuação" },
  "Open leaderboard": { sw: "Fungua orodha ya wanaoongoza", fr: "Ouvrir le classement", es: "Abrir clasificación", pt: "Abrir tabela de classificação" },
  "Continue {quizTitle} when you are ready": { sw: "Endelea na {quizTitle} ukiwa tayari", fr: "Reprenez {quizTitle} quand vous le souhaitez", es: "Continúa {quizTitle} cuando quieras", pt: "Continue {quizTitle} quando estiver pronto" },
  "Your quiz is waiting where you left it": { sw: "Jaribio lako linasubiri ulipoishia", fr: "Votre quiz vous attend là où vous l’avez laissé", es: "Tu cuestionario te espera donde lo dejaste", pt: "O questionário está à sua espera onde o deixou" },
  "Your progress in {quizTitle} is saved. You can return without starting over.": { sw: "Maendeleo yako katika {quizTitle} yamehifadhiwa. Unaweza kurejea bila kuanza upya.", fr: "Votre progression dans {quizTitle} est enregistrée. Vous pouvez reprendre sans recommencer.", es: "Tu progreso en {quizTitle} está guardado. Puedes volver sin empezar de nuevo.", pt: "O seu progresso em {quizTitle} está guardado. Pode continuar sem recomeçar." },
  "Continue quiz": { sw: "Endelea na jaribio", fr: "Continuer le quiz", es: "Continuar cuestionario", pt: "Continuar questionário" },
  "A short Quitech practice round is ready": { sw: "Jaribio fupi la mazoezi la Quitech liko tayari", fr: "Une courte session d’entraînement Quitech est prête", es: "Ya tienes lista una ronda breve de práctica en Quitech", pt: "Está pronta uma ronda curta de prática na Quitech" },
  "A little practice can move things forward": { sw: "Mazoezi kidogo yanaweza kukusogeza mbele", fr: "Un peu d’entraînement peut vous faire avancer", es: "Un poco de práctica puede ayudarte a avanzar", pt: "Um pouco de prática pode ajudar a progredir" },
  "You do not need a long session today. A focused ten-question round is enough to keep the idea fresh.": { sw: "Huhitaji kipindi kirefu leo. Jaribio fupi lenye maswali kumi linatosha kuweka maarifa mapya.", fr: "Pas besoin d’une longue session aujourd’hui. Dix questions ciblées suffisent à entretenir vos connaissances.", es: "Hoy no necesitas una sesión larga. Una ronda de diez preguntas basta para mantener frescos los conocimientos.", pt: "Hoje não precisa de uma sessão longa. Uma ronda focada de dez perguntas é suficiente para manter as ideias frescas." },
  "Choose a quick round": { sw: "Chagua jaribio la haraka", fr: "Choisir une courte session", es: "Elegir una ronda rápida", pt: "Escolher uma ronda rápida" },
  "Your Quitech progress is still here": { sw: "Maendeleo yako ya Quitech bado yapo", fr: "Votre progression Quitech est toujours là", es: "Tu progreso en Quitech sigue aquí", pt: "O seu progresso na Quitech continua aqui" },
  "Come back at your own pace": { sw: "Rudi kwa mwendo wako", fr: "Revenez à votre rythme", es: "Vuelve a tu ritmo", pt: "Regresse ao seu ritmo" },
  "It has been a while since your last completed quiz. Your history, progress, and certificates are still waiting for you.": { sw: "Imepita muda tangu umalize jaribio. Historia, maendeleo na vyeti vyako bado vinakusubiri.", fr: "Cela fait un moment que vous n’avez pas terminé de quiz. Votre historique, votre progression et vos certificats vous attendent.", es: "Hace tiempo que no completas un cuestionario. Tu historial, progreso y certificados siguen esperándote.", pt: "Já passou algum tempo desde que concluiu um questionário. O seu histórico, progresso e certificados continuam à sua espera." },
  "Return to Quitech": { sw: "Rudi Quitech", fr: "Revenir sur Quitech", es: "Volver a Quitech", pt: "Voltar à Quitech" },
  "Keep your learning rhythm going": { sw: "Dumisha mwendelezo wako wa kujifunza", fr: "Gardez votre rythme d’apprentissage", es: "Mantén tu ritmo de aprendizaje", pt: "Mantenha o seu ritmo de aprendizagem" },
  "One more round can keep the rhythm alive": { sw: "Jaribio moja zaidi linaweza kudumisha mwendelezo", fr: "Une session de plus peut entretenir votre élan", es: "Una ronda más puede mantener el ritmo", pt: "Mais uma ronda pode manter o ritmo" },
  "A short practice session today can help you keep the learning habit you have been building.": { sw: "Kipindi kifupi cha mazoezi leo kinaweza kukusaidia kudumisha mazoea yako ya kujifunza.", fr: "Une courte séance aujourd’hui peut vous aider à conserver l’habitude d’apprentissage que vous avez développée.", es: "Una sesión breve hoy puede ayudarte a mantener el hábito de aprendizaje que estás creando.", pt: "Uma sessão curta hoje pode ajudar a manter o hábito de aprendizagem que tem vindo a criar." },
  "Practice now": { sw: "Fanya mazoezi sasa", fr: "M’entraîner maintenant", es: "Practicar ahora", pt: "Praticar agora" },
  "No pressure and no rush. Continue when the moment feels right.": { sw: "Hakuna shinikizo wala haraka. Endelea wakati unaofaa.", fr: "Aucune pression ni précipitation. Reprenez quand le moment vous conviendra.", es: "Sin presión ni prisa. Continúa cuando te venga bien.", pt: "Sem pressão nem pressa. Continue quando lhe parecer oportuno." },
  "You received this because learning reminders are enabled.": { sw: "Umepokea barua pepe hii kwa sababu umewasha vikumbusho vya kujifunza.", fr: "Vous recevez cet e-mail car les rappels d’apprentissage sont activés.", es: "Recibiste este correo porque están activados los recordatorios de aprendizaje.", pt: "Recebeu este e-mail porque os lembretes de aprendizagem estão ativados." },
  "Your week of learning on Quitech": { sw: "Wiki yako ya kujifunza kwenye Quitech", fr: "Votre semaine d’apprentissage sur Quitech", es: "Tu semana de aprendizaje en Quitech", pt: "A sua semana de aprendizagem na Quitech" },
  "A look at the progress you made": { sw: "Muhtasari wa maendeleo uliyopiga", fr: "Retour sur vos progrès", es: "Un repaso a tus avances", pt: "Um olhar sobre o progresso alcançado" },
  "You completed {quizzes} quizzes this week.": { sw: "Umemaliza majaribio {quizzes} wiki hii.", fr: "Vous avez terminé {quizzes} quiz cette semaine.", es: "Completaste {quizzes} cuestionarios esta semana.", pt: "Concluiu {quizzes} questionários esta semana." },
  "Here is a quiet record of what you accomplished on Quitech this week.": { sw: "Huu hapa muhtasari wa yale uliyotimiza kwenye Quitech wiki hii.", fr: "Voici un aperçu de ce que vous avez accompli sur Quitech cette semaine.", es: "Este es un resumen de lo que lograste en Quitech esta semana.", pt: "Aqui está um resumo do que realizou na Quitech esta semana." },
  "Progress includes every honest attempt, not only perfect scores.": { sw: "Maendeleo yanajumuisha kila jaribio la dhati, si alama kamili pekee.", fr: "Le progrès comprend chaque tentative sincère, pas seulement les scores parfaits.", es: "El progreso incluye cada intento honesto, no solo las puntuaciones perfectas.", pt: "O progresso inclui todas as tentativas honestas, não apenas as pontuações perfeitas." },
  "Quizzes completed: {quizzes}": { sw: "Majaribio yaliyokamilishwa: {quizzes}", fr: "Quiz terminés : {quizzes}", es: "Cuestionarios completados: {quizzes}", pt: "Questionários concluídos: {quizzes}" },
  "Average score: {average}%": { sw: "Alama ya wastani: {average}%", fr: "Score moyen : {average} %", es: "Puntuación media: {average} %", pt: "Pontuação média: {average}%" },
  "Your Quitech account data is ready to download.": { sw: "Data ya akaunti yako ya Quitech iko tayari kupakuliwa.", fr: "Les données de votre compte Quitech sont prêtes à être téléchargées.", es: "Los datos de tu cuenta de Quitech están listos para descargar.", pt: "Os dados da sua conta Quitech estão prontos para transferência." },
  "{awardName} certificate - {quizTitle}": { sw: "Cheti cha {awardName} - {quizTitle}", fr: "Certificat {awardName} - {quizTitle}", es: "Certificado {awardName} - {quizTitle}", pt: "Certificado {awardName} - {quizTitle}" },
  "You completed {quizzes} quiz this week.": { sw: "Umemaliza jaribio {quizzes} wiki hii.", fr: "Vous avez terminé {quizzes} quiz cette semaine.", es: "Completaste {quizzes} cuestionario esta semana.", pt: "Concluiu {quizzes} questionário esta semana." },
  "Certificates earned: {certificates}": { sw: "Vyeti vilivyopatikana: {certificates}", fr: "Certificats obtenus : {certificates}", es: "Certificados obtenidos: {certificates}", pt: "Certificados obtidos: {certificates}" },
  "Quizzes completed": { sw: "Majaribio yaliyokamilishwa", fr: "Quiz terminés", es: "Cuestionarios completados", pt: "Questionários concluídos" },
  "Average score": { sw: "Alama ya wastani", fr: "Score moyen", es: "Puntuación media", pt: "Pontuação média" },
  "Certificates earned": { sw: "Vyeti vilivyopatikana", fr: "Certificats obtenus", es: "Certificados obtenidos", pt: "Certificados obtidos" },
  "View my history": { sw: "Ona historia yangu", fr: "Voir mon historique", es: "Ver mi historial", pt: "Ver o meu histórico" },
  "You received this because weekly learning summaries are enabled.": { sw: "Umepokea barua pepe hii kwa sababu umewasha muhtasari wa kila wiki wa kujifunza.", fr: "Vous recevez cet e-mail car les bilans hebdomadaires d’apprentissage sont activés.", es: "Recibiste este correo porque están activados los resúmenes semanales de aprendizaje.", pt: "Recebeu este e-mail porque os resumos semanais de aprendizagem estão ativados." },
  "We received your Quitech feedback": { sw: "Tumepokea maoni yako kuhusu Quitech", fr: "Nous avons reçu vos commentaires sur Quitech", es: "Recibimos tus comentarios sobre Quitech", pt: "Recebemos o seu feedback sobre a Quitech" },
  "Thank you for helping us improve": { sw: "Asante kwa kutusaidia kuboresha", fr: "Merci de nous aider à nous améliorer", es: "Gracias por ayudarnos a mejorar", pt: "Obrigado por nos ajudar a melhorar" },
  "Your message has reached the Quitech team.": { sw: "Ujumbe wako umefika kwa timu ya Quitech.", fr: "Votre message a bien été transmis à l’équipe Quitech.", es: "Tu mensaje llegó al equipo de Quitech.", pt: "A sua mensagem chegou à equipa Quitech." },
  "Your feedback has reached the Quitech team. We read every useful report and idea, even when a personal reply is not immediately possible.": { sw: "Maoni yako yamefika kwa timu ya Quitech. Tunasoma kila ripoti na wazo muhimu, hata tusipoweza kujibu binafsi mara moja.", fr: "Vos commentaires sont parvenus à l’équipe Quitech. Nous lisons chaque signalement et idée utile, même si nous ne pouvons pas toujours répondre individuellement immédiatement.", es: "Tus comentarios llegaron al equipo de Quitech. Leemos cada informe e idea útil, aunque no siempre podamos responder personalmente de inmediato.", pt: "O seu feedback chegou à equipa Quitech. Lemos todos os relatórios e ideias úteis, mesmo quando não é possível responder pessoalmente de imediato." },
  "Reference this ID if you contact support about the same message.": { sw: "Tumia kitambulisho hiki ukiwasiliana na usaidizi kuhusu ujumbe huu.", fr: "Indiquez cet identifiant si vous contactez l’assistance au sujet de ce message.", es: "Indica esta referencia si contactas con soporte por el mismo mensaje.", pt: "Indique esta referência se contactar o apoio sobre a mesma mensagem." },
  "We received your feedback and will review it.": { sw: "Tumepokea maoni yako na tutayakagua.", fr: "Nous avons reçu vos commentaires et allons les examiner.", es: "Recibimos tus comentarios y los revisaremos.", pt: "Recebemos o seu feedback e iremos analisá-lo." },
  "Reference": { sw: "Kitambulisho", fr: "Référence", es: "Referencia", pt: "Referência" },
  "Type": { sw: "Aina", fr: "Nature", es: "Tipo", pt: "Tipo" },
  "You received this confirmation after sending feedback to Quitech.": { sw: "Umepokea uthibitisho huu baada ya kutuma maoni kwa Quitech.", fr: "Vous recevez cette confirmation après avoir envoyé vos commentaires à Quitech.", es: "Recibiste esta confirmación después de enviar comentarios a Quitech.", pt: "Recebeu esta confirmação depois de enviar feedback à Quitech." },
  "New {feedbackType} feedback received": { sw: "Maoni mapya ya {feedbackType} yamepokelewa", fr: "Nouveaux commentaires ({feedbackType}) reçus", es: "Se recibieron nuevos comentarios de tipo {feedbackType}", pt: "Novo feedback de {feedbackType} recebido" },
  "New learner feedback": { sw: "Maoni mapya ya mwanafunzi", fr: "Nouveaux commentaires d’un apprenant", es: "Nuevos comentarios de un estudiante", pt: "Novo feedback de um estudante" },
  "{submitterName} sent {feedbackType} feedback to Quitech.": { sw: "{submitterName} ametuma maoni ya {feedbackType} kwa Quitech.", fr: "{submitterName} a envoyé des commentaires ({feedbackType}) à Quitech.", es: "{submitterName} envió comentarios de tipo {feedbackType} a Quitech.", pt: "{submitterName} enviou feedback de {feedbackType} à Quitech." },
  "{submitterName} submitted new {feedbackType} feedback.": { sw: "{submitterName} amewasilisha maoni mapya ya {feedbackType}.", fr: "{submitterName} a envoyé de nouveaux commentaires ({feedbackType}).", es: "{submitterName} envió nuevos comentarios de tipo {feedbackType}.", pt: "{submitterName} enviou novo feedback de {feedbackType}." },
  "{submitterName} submitted {feedbackType} feedback.": { sw: "{submitterName} ametuma maoni ya {feedbackType}.", fr: "{submitterName} a envoyé des commentaires ({feedbackType}).", es: "{submitterName} envió comentarios de tipo {feedbackType}.", pt: "{submitterName} enviou feedback de {feedbackType}." },
  "Guest learner": { sw: "Mwanafunzi mgeni", fr: "Apprenant invité", es: "Estudiante invitado", pt: "Estudante convidado" },
  "No message provided.": { sw: "Hakuna ujumbe uliotolewa.", fr: "Aucun message fourni.", es: "No se proporcionó ningún mensaje.", pt: "Nenhuma mensagem fornecida." },
  "Submitter": { sw: "Mtumaji", fr: "Expéditeur", es: "Remetente", pt: "Remetente" },
  "Contact email": { sw: "Barua pepe ya mawasiliano", fr: "E-mail de contact", es: "Correo de contacto", pt: "E-mail de contacto" },
  "Review feedback": { sw: "Kagua maoni", fr: "Examiner les commentaires", es: "Revisar comentarios", pt: "Rever feedback" },
  "Internal notification: a learner submitted feedback to Quitech.": { sw: "Arifa ya ndani: mwanafunzi ametuma maoni kwa Quitech.", fr: "Notification interne : un apprenant a envoyé des commentaires à Quitech.", es: "Aviso interno: un estudiante envió comentarios a Quitech.", pt: "Notificação interna: um estudante enviou feedback à Quitech." },
  "Your Quitech feedback is now {status}": { sw: "Hali ya maoni yako ya Quitech sasa ni {status}", fr: "Vos commentaires Quitech sont maintenant : {status}", es: "El estado de tus comentarios de Quitech ahora es {status}", pt: "O estado do seu feedback Quitech é agora {status}" },
  "An update on your feedback": { sw: "Taarifa kuhusu maoni yako", fr: "Une mise à jour concernant vos commentaires", es: "Novedades sobre tus comentarios", pt: "Uma atualização sobre o seu feedback" },
  "The status of your feedback changed to {status}.": { sw: "Hali ya maoni yako imebadilika kuwa {status}.", fr: "Le statut de vos commentaires est passé à « {status} ».", es: "El estado de tus comentarios cambió a {status}.", pt: "O estado do seu feedback mudou para {status}." },
  "The Quitech team marked your feedback as {status}. Thank you for taking the time to help shape the app.": { sw: "Timu ya Quitech imeweka hali ya maoni yako kuwa {status}. Asante kwa kusaidia kuboresha programu.", fr: "L’équipe Quitech a indiqué que vos commentaires sont « {status} ». Merci de contribuer à l’évolution de l’application.", es: "El equipo de Quitech marcó tus comentarios como {status}. Gracias por ayudar a mejorar la aplicación.", pt: "A equipa Quitech marcou o seu feedback como {status}. Obrigado por ajudar a melhorar a aplicação." },
  "Your feedback status is now: {status}.": { sw: "Hali ya maoni yako sasa ni: {status}.", fr: "Le statut de vos commentaires est maintenant : {status}.", es: "El estado de tus comentarios ahora es: {status}.", pt: "O estado do seu feedback é agora: {status}." },
  "Status": { sw: "Hali", fr: "Statut", es: "Estado", pt: "Estado" },
  "You received this update about feedback you sent to Quitech.": { sw: "Umepokea taarifa hii kuhusu maoni uliyotuma kwa Quitech.", fr: "Vous recevez cette mise à jour au sujet de vos commentaires envoyés à Quitech.", es: "Recibiste esta actualización sobre los comentarios que enviaste a Quitech.", pt: "Recebeu esta atualização sobre o feedback que enviou à Quitech." },
  "A message from the Quitech team": { sw: "Ujumbe kutoka kwa timu ya Quitech", fr: "Un message de l’équipe Quitech", es: "Un mensaje del equipo de Quitech", pt: "Uma mensagem da equipa Quitech" },
  "Important Quitech security notice": { sw: "Taarifa muhimu ya usalama ya Quitech", fr: "Avis de sécurité important de Quitech", es: "Aviso importante de seguridad de Quitech", pt: "Aviso de segurança importante da Quitech" },
  "Planned Quitech maintenance": { sw: "Matengenezo yaliyopangwa ya Quitech", fr: "Maintenance planifiée de Quitech", es: "Mantenimiento programado de Quitech", pt: "Manutenção planeada da Quitech" },
  "Quitech policy update": { sw: "Sasisho la sera za Quitech", fr: "Mise à jour des politiques de Quitech", es: "Actualización de políticas de Quitech", pt: "Atualização das políticas da Quitech" },
  "We have an important update to share with you.": { sw: "Tuna taarifa muhimu ya kukushirikisha.", fr: "Nous avons une information importante à vous communiquer.", es: "Tenemos una actualización importante que compartir contigo.", pt: "Temos uma atualização importante para partilhar consigo." },
  "Please review this notice carefully.": { sw: "Tafadhali soma taarifa hii kwa makini.", fr: "Veuillez lire attentivement cet avis.", es: "Lee este aviso detenidamente.", pt: "Leia este aviso com atenção." },
  "Learn more": { sw: "Pata maelezo zaidi", fr: "En savoir plus", es: "Más información", pt: "Saiba mais" },
  "You received this essential security communication because you have a Quitech account.": { sw: "Umepokea ujumbe huu muhimu wa usalama kwa sababu una akaunti ya Quitech.", fr: "Vous recevez cette communication de sécurité essentielle car vous avez un compte Quitech.", es: "Recibiste esta comunicación esencial de seguridad porque tienes una cuenta de Quitech.", pt: "Recebeu esta comunicação de segurança essencial porque tem uma conta Quitech." },
  "You received this update from Quitech.": { sw: "Umepokea sasisho hili kutoka Quitech.", fr: "Vous recevez cette mise à jour de Quitech.", es: "Recibiste esta actualización de Quitech.", pt: "Recebeu esta atualização da Quitech." },
  "A new Quitech app update is available": { sw: "Sasisho jipya la programu ya Quitech linapatikana", fr: "Une nouvelle mise à jour de l’application Quitech est disponible", es: "Hay una nueva actualización de la aplicación Quitech", pt: "Está disponível uma nova atualização da aplicação Quitech" },
  "New learning content is ready": { sw: "Maudhui mapya ya kujifunza yako tayari", fr: "De nouveaux contenus d’apprentissage sont disponibles", es: "Ya hay nuevos contenidos de aprendizaje", pt: "Há novos conteúdos de aprendizagem" },
  "A better Quitech experience is ready": { sw: "Uzoefu bora wa Quitech uko tayari", fr: "Une meilleure expérience Quitech est prête", es: "Ya está lista una mejor experiencia en Quitech", pt: "Está pronta uma experiência Quitech melhorada" },
  "There is something new to explore": { sw: "Kuna jambo jipya la kuchunguza", fr: "Une nouveauté est à découvrir", es: "Hay algo nuevo que descubrir", pt: "Há algo novo para explorar" },
  "Update Quitech for the latest improvements.": { sw: "Sasisha Quitech ili upate maboresho ya hivi karibuni.", fr: "Mettez Quitech à jour pour profiter des dernières améliorations.", es: "Actualiza Quitech para obtener las últimas mejoras.", pt: "Atualize a Quitech para obter as melhorias mais recentes." },
  "Fresh quizzes have been added to Quitech.": { sw: "Maswali mapya yameongezwa kwenye Quitech.", fr: "De nouveaux quiz ont été ajoutés à Quitech.", es: "Se añadieron nuevos cuestionarios a Quitech.", pt: "Foram adicionados novos questionários à Quitech." },
  "Update to the latest version for reliability, security, and learning improvements.": { sw: "Sasisha hadi toleo jipya zaidi ili kupata uaminifu, usalama na maboresho ya kujifunza.", fr: "Installez la dernière version pour profiter d’améliorations en matière de fiabilité, de sécurité et d’apprentissage.", es: "Actualiza a la última versión para obtener mejoras de fiabilidad, seguridad y aprendizaje.", pt: "Atualize para a versão mais recente para beneficiar de melhorias na fiabilidade, segurança e aprendizagem." },
  "We have added new topics and practice material to the catalogue.": { sw: "Tumeongeza mada na nyenzo mpya za mazoezi kwenye katalogi.", fr: "Nous avons ajouté de nouveaux sujets et exercices au catalogue.", es: "Añadimos nuevos temas y ejercicios al catálogo.", pt: "Adicionámos novos temas e exercícios ao catálogo." },
  "Latest version": { sw: "Toleo jipya zaidi", fr: "Dernière version", es: "Última versión", pt: "Versão mais recente" },
  "New topic": { sw: "Mada mpya", fr: "Nouveau sujet", es: "Tema nuevo", pt: "Novo tema" },
  "Update Quitech": { sw: "Sasisha Quitech", fr: "Mettre Quitech à jour", es: "Actualizar Quitech", pt: "Atualizar a Quitech" },
  "Explore new quizzes": { sw: "Gundua majaribio mapya", fr: "Découvrir de nouveaux quiz", es: "Explorar nuevos cuestionarios", pt: "Explorar novos questionários" },
  "You received this because Quitech product updates are enabled.": { sw: "Umepokea barua pepe hii kwa sababu umewasha sasisho za bidhaa za Quitech.", fr: "Vous recevez cet e-mail car les mises à jour des produits Quitech sont activées.", es: "Recibiste este correo porque están activadas las actualizaciones de productos de Quitech.", pt: "Recebeu este e-mail porque as atualizações de produtos Quitech estão ativadas." },
  "Your Quitech email preferences changed": { sw: "Mapendeleo yako ya barua pepe ya Quitech yamebadilika", fr: "Vos préférences e-mail Quitech ont changé", es: "Cambió tu configuración de correo de Quitech", pt: "As suas preferências de e-mail da Quitech foram alteradas" },
  "Email preferences saved": { sw: "Mapendeleo ya barua pepe yamehifadhiwa", fr: "Préférences e-mail enregistrées", es: "Preferencias de correo guardadas", pt: "Preferências de e-mail guardadas" },
  "Your communication choices have been updated.": { sw: "Chaguo zako za mawasiliano zimesasishwa.", fr: "Vos choix de communication ont été mis à jour.", es: "Se actualizaron tus preferencias de comunicación.", pt: "As suas opções de comunicação foram atualizadas." },
  "Your optional Quitech email preferences were updated successfully.": { sw: "Mapendeleo yako ya hiari ya barua pepe za Quitech yamesasishwa.", fr: "Vos préférences facultatives concernant les e-mails Quitech ont été mises à jour.", es: "Se actualizaron tus preferencias opcionales de correo de Quitech.", pt: "As suas preferências opcionais de e-mail da Quitech foram atualizadas." },
  "Your optional Quitech email preferences were updated.": { sw: "Mapendeleo yako ya hiari ya barua pepe za Quitech yamesasishwa.", fr: "Vos préférences facultatives concernant les e-mails Quitech ont été mises à jour.", es: "Se actualizaron tus preferencias opcionales de correo de Quitech.", pt: "As suas preferências opcionais de e-mail da Quitech foram atualizadas." },
  "Review preferences": { sw: "Kagua mapendeleo", fr: "Vérifier les préférences", es: "Revisar preferencias", pt: "Rever preferências" },
  "Your Quitech data export is ready": { sw: "Faili ya data yako ya Quitech iko tayari", fr: "L’exportation de vos données Quitech est prête", es: "La exportación de tus datos de Quitech está lista", pt: "A exportação dos seus dados Quitech está pronta" },
  "Your account data is ready": { sw: "Data ya akaunti yako iko tayari", fr: "Les données de votre compte sont prêtes", es: "Los datos de tu cuenta están listos", pt: "Os dados da sua conta estão prontos" },
  "Use the secure link to download your Quitech data.": { sw: "Tumia kiungo salama kupakua data yako ya Quitech.", fr: "Utilisez le lien sécurisé pour télécharger vos données Quitech.", es: "Usa el enlace seguro para descargar tus datos de Quitech.", pt: "Use a ligação segura para transferir os seus dados Quitech." },
  "The copy of your Quitech account data that you requested is ready to download.": { sw: "Nakala ya data ya akaunti yako ya Quitech uliyoomba iko tayari kupakuliwa.", fr: "La copie des données de votre compte Quitech que vous avez demandée est prête à être téléchargée.", es: "La copia de los datos de tu cuenta de Quitech que solicitaste está lista para descargar.", pt: "A cópia dos dados da sua conta Quitech que pediu está pronta para transferência." },
  "The download link expires for your privacy.": { sw: "Kiungo cha kupakua kitaisha muda kwa ajili ya faragha yako.", fr: "Le lien de téléchargement expire pour protéger votre vie privée.", es: "El enlace de descarga caduca para proteger tu privacidad.", pt: "A ligação de transferência expira para proteger a sua privacidade." },
  "Download my data": { sw: "Pakua data yangu", fr: "Télécharger mes données", es: "Descargar mis datos", pt: "Transferir os meus dados" },
};

const patternEntries = Object.entries(localizedCopy)
  .filter(([source]) => source.includes("{"))
  .map(([source, translations]) => {
    const parts = source.split(/\{(\w+)\}/g);
    const names = parts.filter((_part, index) => index % 2 === 1);
    return { parts, names, translations };
  });

export function emailLanguage(value: unknown): Language {
  return isLanguage(value) ? value : "en";
}

export function localizeEmailCopy(value: string, language: Language): string {
  if (language === "en") return value;
  const exact = localizedCopy[value]?.[language];
  if (exact) return exact;
  for (const entry of patternEntries) {
    const translation = entry.translations[language];
    if (!translation) continue;
    const captures: string[] = [];
    let position = 0;
    let matches = true;
    for (let index = 0; index < entry.parts.length; index += 2) {
      const fixed = entry.parts[index] ?? "";
      if (!value.startsWith(fixed, position)) {
        matches = false;
        break;
      }
      position += fixed.length;
      if (index + 1 >= entry.parts.length) {
        if (position !== value.length) matches = false;
        break;
      }
      const nextFixed = entry.parts[index + 2] ?? "";
      const end =
        nextFixed.length > 0
          ? value.indexOf(nextFixed, position)
          : value.length;
      if (end < position) {
        matches = false;
        break;
      }
      captures.push(value.slice(position, end));
      position = end;
    }
    if (!matches) continue;
    return translation.replace(/\{(\w+)\}/g, (_placeholder, name: string) => {
      const index = entry.names.indexOf(name);
      const captured = index < 0 ? "" : captures[index] ?? "";
      return name === "awardName"
        ? localizedCopy[captured]?.[language] ?? captured
        : captured;
    });
  }
  return value;
}

function decodeHtmlText(value: string): string {
  return value
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&amp;/g, "&");
}

export function localizeEmailHtml(
  value: string,
  language: Language,
  preservedValues: ReadonlySet<string> = new Set(),
): string {
  return value.replace(/>([^<>]+)</g, (_match, text: string) => {
    const decoded = decodeHtmlText(text);
    const localized = preservedValues.has(decoded)
      ? decoded
      : localizeEmailCopy(decoded, language);
    return `>${escapeHtml(localized)}<`;
  });
}

export function appUrl(path = "/"): string {
  const base = (
    process.env["PUBLIC_APP_URL"] ?? "https://quitech.online"
  ).replace(/\/$/, "");
  if (/^https?:\/\//i.test(path)) return path;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function paragraph(value: unknown): string {
  return `<p style="margin:0 0 16px;">${escapeHtml(value)}</p>`;
}

export function notice(
  value: unknown,
  tone: "teal" | "amber" | "red" = "teal",
): string {
  const colors = {
    teal: ["#f0fdfa", "#99f6e4", BRAND_TEAL],
    amber: ["#fffbeb", "#fde68a", "#92400e"],
    red: ["#fef2f2", "#fecaca", "#991b1b"],
  }[tone];
  return `<div style="margin:22px 0;padding:16px 18px;background:${colors[0]};border:1px solid ${colors[1]};border-left:4px solid ${colors[2]};border-radius:8px;color:${colors[2]};font-size:14px;line-height:1.65;">${escapeHtml(value)}</div>`;
}

export function bulletList(items: unknown[]): string {
  return `<ul style="margin:16px 0 20px;padding-left:22px;color:${BRAND_TEXT};">${items
    .filter(Boolean)
    .map((item) => `<li style="margin:8px 0;">${escapeHtml(item)}</li>`)
    .join("")}</ul>`;
}

function renderAction(action?: EmailAction): string {
  if (!action?.label || !action.url) return "";
  return `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:26px 0 8px;"><tr><td style="border-radius:7px;background:${BRAND_TEAL};"><a href="${escapeHtml(action.url)}" style="display:inline-block;padding:13px 22px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;border-radius:7px;">${escapeHtml(action.label)}</a></td></tr></table>`;
}

function renderInfoRows(rows?: EmailInfoRow[]): string {
  const visible = (rows ?? []).filter(
    (row) =>
      row.label &&
      row.value !== null &&
      row.value !== undefined &&
      row.value !== "",
  );
  if (!visible.length) return "";
  return `<table role="presentation" cellspacing="0" cellpadding="0" width="100%" style="margin:22px 0;border:1px solid ${BRAND_BORDER};border-radius:8px;border-collapse:separate;overflow:hidden;">${visible
    .map(
      (row, index) =>
        `<tr><td style="width:42%;padding:11px 14px;color:${BRAND_MUTED};font-size:13px;border-top:${index ? `1px solid ${BRAND_BORDER}` : "0"};">${escapeHtml(row.label)}</td><td style="padding:11px 14px;color:${BRAND_NAVY};font-size:14px;font-weight:700;border-top:${index ? `1px solid ${BRAND_BORDER}` : "0"};">${escapeHtml(row.value)}</td></tr>`,
    )
    .join("")}</table>`;
}

export function renderHtml(
  content: TemplateContent,
  managePreferencesUrl?: string,
): string {
  const language = content.language;
  const supportEmail =
    process.env["SUPPORT_EMAIL"] ??
    process.env["SMTP_USER"] ??
    "quitechug@gmail.com";
  const logoUrl = appUrl("/logo.png");
  const homeUrl = appUrl("/");
  const privacyUrl = appUrl("/privacy");
  const termsUrl = appUrl("/terms");
  return `<!doctype html>
<html lang="${language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escapeHtml(content.title)}</title></head>
<body style="margin:0;padding:0;background:${BRAND_BG};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;color:${BRAND_NAVY};-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:transparent;">${escapeHtml(content.preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${BRAND_BG};padding:32px 12px 44px;"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;margin-bottom:18px;"><tr><td align="center">
<a href="${escapeHtml(homeUrl)}" style="display:inline-block;text-decoration:none;"><img src="${escapeHtml(logoUrl)}" width="68" height="68" alt="Quitech" style="display:block;width:68px;height:68px;border-radius:14px;margin:0 auto 9px;border:1px solid ${BRAND_BORDER};box-shadow:0 8px 20px rgba(15,23,42,.10);"><span style="font-size:26px;font-weight:800;color:${BRAND_NAVY};">Quitech</span></a>
<div style="margin-top:3px;font-size:11px;color:${BRAND_MUTED};text-transform:uppercase;letter-spacing:.12em;font-weight:700;">${escapeHtml(localizeEmailCopy("Learn, challenge & progress", language))}</div>
</td></tr></table>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#ffffff;border:1px solid ${BRAND_BORDER};border-radius:12px;overflow:hidden;box-shadow:0 18px 50px rgba(15,23,42,.10);">
<tr><td style="height:5px;background:${BRAND_TEAL};font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="background:${BRAND_NAVY};padding:26px 30px 24px;"><div style="font-size:11px;color:${BRAND_TEAL_LIGHT};font-weight:700;text-transform:uppercase;letter-spacing:.13em;margin-bottom:9px;">${escapeHtml(localizeEmailCopy("Quitech official communication", language))}</div><div style="color:#ffffff;font-size:23px;line-height:1.3;font-weight:800;">${escapeHtml(content.title)}</div></td></tr>
<tr><td style="padding:30px 30px 10px;">${content.greeting ? `<p style="margin:0 0 18px;font-size:17px;line-height:1.5;font-weight:650;color:${BRAND_NAVY};">${escapeHtml(content.greeting)}</p>` : ""}<div style="font-size:15px;line-height:1.72;color:${BRAND_TEXT};">${content.bodyHtml}</div>${renderInfoRows(content.infoRows)}${renderAction(content.action)}</td></tr>
<tr><td style="padding:10px 30px 28px;"><div style="height:1px;background:${BRAND_BORDER};margin-bottom:18px;"></div><div style="padding:14px 16px;background:#f8fafc;border:1px solid ${BRAND_BORDER};border-left:4px solid ${BRAND_TEAL};border-radius:8px;font-size:13px;line-height:1.6;color:${BRAND_TEXT};"><strong>${escapeHtml(localizeEmailCopy("Need a hand?", language))}</strong> ${escapeHtml(localizeEmailCopy("Write to", language))} <a href="mailto:${escapeHtml(supportEmail)}" style="color:${BRAND_TEAL};font-weight:700;text-decoration:none;">${escapeHtml(supportEmail)}</a>.</div></td></tr>
</table>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;margin-top:22px;"><tr><td align="center" style="padding:0 10px;color:${BRAND_MUTED};font-size:12px;line-height:1.7;">${escapeHtml(content.footerReason)}<br><a href="${escapeHtml(homeUrl)}" style="color:${BRAND_TEAL};text-decoration:none;font-weight:700;">quitech.online</a> &nbsp;&middot;&nbsp; <a href="${escapeHtml(privacyUrl)}" style="color:${BRAND_MUTED};text-decoration:none;">${escapeHtml(localizeEmailCopy("Privacy Policy", language))}</a> &nbsp;&middot;&nbsp; <a href="${escapeHtml(termsUrl)}" style="color:${BRAND_MUTED};text-decoration:none;">${escapeHtml(localizeEmailCopy("Terms of Service", language))}</a>${content.showUnsubscribe && managePreferencesUrl ? `<br><a href="${escapeHtml(managePreferencesUrl)}" style="color:${BRAND_RED};text-decoration:none;font-weight:700;">${escapeHtml(localizeEmailCopy("Manage email preferences", language))}</a>` : ""}<div style="margin-top:12px;color:#94a3b8;font-size:11px;">${escapeHtml(localizeEmailCopy("Powered by", language))} <strong>SAPTech Uganda</strong></div></td></tr></table>
</td></tr></table></body></html>`;
}

export function renderText(
  content: TemplateContent,
  managePreferencesUrl?: string,
): string {
  const lines = [
    content.title,
    "",
    content.greeting,
    ...content.textLines,
  ].filter(Boolean);
  if (content.infoRows?.length) {
    lines.push(
      "",
      ...content.infoRows
        .filter(
          (row) =>
            row.value !== null && row.value !== undefined && row.value !== "",
        )
        .map((row) => `${row.label}: ${row.value}`),
    );
  }
  if (content.action)
    lines.push("", `${content.action.label}: ${content.action.url}`);
  lines.push("", content.footerReason, `Quitech: ${appUrl("/")}`);
  const supportEmail =
    process.env["SUPPORT_EMAIL"] ??
    process.env["SMTP_USER"] ??
    "quitechug@gmail.com";
  lines.push(
    "",
    `${localizeEmailCopy("Need a hand?", content.language)} ${localizeEmailCopy("Write to", content.language)} ${supportEmail}.`,
    `${localizeEmailCopy("Privacy Policy", content.language)}: ${appUrl("/privacy")}`,
    `${localizeEmailCopy("Terms of Service", content.language)}: ${appUrl("/terms")}`,
  );
  if (content.showUnsubscribe && managePreferencesUrl) {
    lines.push(
      `${localizeEmailCopy("Manage email preferences", content.language)}: ${managePreferencesUrl}`,
    );
  }
  lines.push(
    `${localizeEmailCopy("Powered by", content.language)} SAPTech Uganda`,
  );
  return lines.join("\n");
}
