import type { Language } from "@/lib/i18n";

export const deletionTranslations: Record<Language, Record<string, string>> = {
  en: {
    deletionAccountMetaTitle: "Account Deletion Request",
    deletionAccountMetaDescription:
      "Request deletion of a Quitech account and associated account data.",
    deletionAccountEyebrow: "Account deletion request",
    deletionAccountHeading: "Need your Quitech account removed?",
    deletionAccountIntro:
      "If you are signed in, the quickest option is to open your certificate wallet and delete the account there. If you cannot sign in, email quitech@saptechug.com with the email address or phone number connected to your Quitech account.",
    deletionAccountSignedInHeading: "Signed-in users",
    deletionAccountSignedInDescription:
      "Open your certificate wallet to check your account details and start deletion while you are signed in.",
    deletionAccountOpenWallet: "Open certificate wallet",
    deletionAccountCannotSignIn: "Cannot sign in",
    deletionAccountEmailIntro: "Send an email to",
    deletionAccountEmailSubject: "Delete my Quitech account",
    deletionAccountEmailInstructions:
      'with the subject "{{subject}}". We may ask a few questions to make sure we are deleting the right account.',
    deletionAccountAfterHeading: "What happens after deletion",
    deletionAccountAfterDescription:
      "We remove the login account and its active sessions. Some records may remain when they are needed for security, abuse prevention, legal compliance, or certificate verification, as explained in the Privacy Policy.",
    deletionDataMetaTitle: "Delete your data",
    deletionDataMetaDescription:
      "Learn how to ask Quitech to delete some or all of the personal data linked to your account.",
    deletionDataOgDescription: "Learn how to ask Quitech to delete your account and quiz data.",
    deletionDataEyebrow: "Your data, your choice",
    deletionDataHeading: "Want us to delete your data?",
    deletionDataIntro:
      "You can ask us to remove some or all of the personal data connected to your Quitech account without closing the account itself. You do not need to sign in to use this page.",
    deletionDataHowToHeading: "Here is how to make a request",
    deletionDataStepEmail: "Email",
    deletionDataEmailSubject: "Delete my Quitech data",
    deletionDataStepSubject:
      'Use the subject line "{{subject}}" and state whether you want some data or all data deleted.',
    deletionDataStepVerifyIdentity:
      "Tell us the email address or phone number connected to your account. This helps us confirm that we are changing the right account.",
    deletionDataStartEmail: "Start an email request",
    deletionDataCanRemove: "What we can remove",
    deletionDataRemovableIdentity: "Account email address or phone number and display name.",
    deletionDataRemovableQuiz: "Saved quiz progress, quiz attempts, scores, and time records.",
    deletionDataRemovableCountry: "Optional country information linked to your account.",
    deletionDataRemovableCertificates:
      "Saved certificates and account session records, when eligible for deletion.",
    deletionDataMayRetain: "What we may need to keep",
    deletionDataRetainedCompliance:
      "Information required for legal compliance, security, or abuse prevention.",
    deletionDataRetainedCertificates:
      "Certificate verification records needed to keep previously issued certificates verifiable.",
    deletionDataRetentionDescription:
      "We keep these records only for as long as we need them for the reasons above. Once we have verified your request, we aim to process it within 30 days. We will explain it if anything needs to be kept for longer.",
    deletionDataPolicyIntro: "For full details, read the",
    deletionDataPrivacyPolicy: "Privacy Policy",
    deletionDataOrVisit: "or visit the",
    deletionDataAccountDeletionPage: "account deletion page",
  },
  sw: {
    deletionAccountMetaTitle: "Ombi la kufuta akaunti",
    deletionAccountMetaDescription:
      "Omba kufutwa kwa akaunti ya Quitech na data yake inayohusiana.",
    deletionAccountEyebrow: "Ombi la kufuta akaunti",
    deletionAccountHeading: "Unahitaji akaunti yako ya Quitech iondolewe?",
    deletionAccountIntro:
      "Ikiwa umeingia, njia ya haraka zaidi ni kufungua pochi yako ya vyeti na kufuta akaunti hapo. Ikiwa huwezi kuingia, tuma barua pepe kwa quitech@saptechug.com ukitumia anwani ya barua pepe au nambari ya simu iliyounganishwa na akaunti yako ya Quitech.",
    deletionAccountSignedInHeading: "Watumiaji walioingia",
    deletionAccountSignedInDescription:
      "Fungua pochi yako ya vyeti ili uangalie maelezo ya akaunti na uanze kufuta ukiwa umeingia.",
    deletionAccountOpenWallet: "Fungua pochi ya vyeti",
    deletionAccountCannotSignIn: "Huwezi kuingia",
    deletionAccountEmailIntro: "Tuma barua pepe kwa",
    deletionAccountEmailSubject: "Futa akaunti yangu ya Quitech",
    deletionAccountEmailInstructions:
      'yenye mada "{{subject}}". Huenda tukakuuliza maswali machache ili kuhakikisha tunafuta akaunti sahihi.',
    deletionAccountAfterHeading: "Kinachotokea baada ya kufuta",
    deletionAccountAfterDescription:
      "Tunaondoa akaunti ya kuingia na vipindi vyake vinavyoendelea. Baadhi ya rekodi zinaweza kubaki zinapohitajika kwa usalama, kuzuia matumizi mabaya, kufuata sheria au kuthibitisha vyeti, kama ilivyoelezwa kwenye Sera ya Faragha.",
    deletionDataMetaTitle: "Futa data yako",
    deletionDataMetaDescription:
      "Jifunze jinsi ya kuiomba Quitech ifute baadhi au data yote binafsi inayohusishwa na akaunti yako.",
    deletionDataOgDescription:
      "Jifunze jinsi ya kuiomba Quitech ifute akaunti na data ya maswali yako.",
    deletionDataEyebrow: "Data yako, chaguo lako",
    deletionDataHeading: "Unataka tufute data yako?",
    deletionDataIntro:
      "Unaweza kutuomba tuondoe baadhi au data yote binafsi iliyounganishwa na akaunti yako ya Quitech bila kufunga akaunti yenyewe. Huhitaji kuingia ili kutumia ukurasa huu.",
    deletionDataHowToHeading: "Jinsi ya kutuma ombi",
    deletionDataStepEmail: "Tuma barua pepe kwa",
    deletionDataEmailSubject: "Futa data yangu ya Quitech",
    deletionDataStepSubject:
      'Tumia mada "{{subject}}" na utaje ikiwa unataka data fulani au data yote ifutwe.',
    deletionDataStepVerifyIdentity:
      "Tuambie anwani ya barua pepe au nambari ya simu iliyounganishwa na akaunti yako. Hii hutusaidia kuthibitisha kuwa tunabadilisha akaunti sahihi.",
    deletionDataStartEmail: "Anza ombi kwa barua pepe",
    deletionDataCanRemove: "Tunachoweza kuondoa",
    deletionDataRemovableIdentity:
      "Anwani ya barua pepe au nambari ya simu ya akaunti na jina la kuonyesha.",
    deletionDataRemovableQuiz:
      "Maendeleo ya maswali yaliyohifadhiwa, majaribio, alama na rekodi za muda.",
    deletionDataRemovableCountry: "Taarifa ya hiari ya nchi iliyounganishwa na akaunti yako.",
    deletionDataRemovableCertificates:
      "Vyeti vilivyohifadhiwa na rekodi za vipindi vya akaunti, ikiwa vinaweza kufutwa.",
    deletionDataMayRetain: "Tunachoweza kuhitaji kuhifadhi",
    deletionDataRetainedCompliance:
      "Taarifa zinazohitajika kwa kufuata sheria, usalama au kuzuia matumizi mabaya.",
    deletionDataRetainedCertificates:
      "Rekodi za uthibitishaji wa vyeti zinazohitajika ili vyeti vilivyotolewa viendelee kuthibitishika.",
    deletionDataRetentionDescription:
      "Tunahifadhi rekodi hizi kwa muda unaohitajika tu kwa sababu zilizo hapo juu. Baada ya kuthibitisha ombi lako, tunalenga kulishughulikia ndani ya siku 30. Tutaeleza ikiwa kitu chochote kinahitaji kuhifadhiwa kwa muda mrefu zaidi.",
    deletionDataPolicyIntro: "Kwa maelezo kamili, soma",
    deletionDataPrivacyPolicy: "Sera ya Faragha",
    deletionDataOrVisit: "au tembelea",
    deletionDataAccountDeletionPage: "ukurasa wa kufuta akaunti",
  },
  fr: {
    deletionAccountMetaTitle: "Demande de suppression du compte",
    deletionAccountMetaDescription:
      "Demander la suppression d’un compte Quitech et des données associées.",
    deletionAccountEyebrow: "Demande de suppression du compte",
    deletionAccountHeading: "Vous souhaitez supprimer votre compte Quitech ?",
    deletionAccountIntro:
      "Si vous êtes connecté, le plus rapide est d’ouvrir votre portefeuille de certificats et d’y supprimer le compte. Si vous ne pouvez pas vous connecter, écrivez à quitech@saptechug.com depuis l’adresse e-mail ou le numéro de téléphone associé à votre compte Quitech.",
    deletionAccountSignedInHeading: "Utilisateurs connectés",
    deletionAccountSignedInDescription:
      "Ouvrez votre portefeuille de certificats pour vérifier les informations du compte et lancer sa suppression pendant que vous êtes connecté.",
    deletionAccountOpenWallet: "Ouvrir le portefeuille de certificats",
    deletionAccountCannotSignIn: "Impossible de se connecter",
    deletionAccountEmailIntro: "Envoyez un e-mail à",
    deletionAccountEmailSubject: "Supprimer mon compte Quitech",
    deletionAccountEmailInstructions:
      "avec l’objet « {{subject}} ». Nous pouvons vous poser quelques questions afin de vérifier qu’il s’agit du bon compte.",
    deletionAccountAfterHeading: "Après la suppression",
    deletionAccountAfterDescription:
      "Nous supprimons le compte de connexion et ses sessions actives. Certains dossiers peuvent être conservés pour la sécurité, la prévention des abus, le respect de la loi ou la vérification des certificats, comme indiqué dans la politique de confidentialité.",
    deletionDataMetaTitle: "Supprimer vos données",
    deletionDataMetaDescription:
      "Découvrez comment demander à Quitech la suppression de certaines ou de toutes les données personnelles liées à votre compte.",
    deletionDataOgDescription:
      "Découvrez comment demander à Quitech la suppression de votre compte et de vos données de quiz.",
    deletionDataEyebrow: "Vos données, votre choix",
    deletionDataHeading: "Vous souhaitez supprimer vos données ?",
    deletionDataIntro:
      "Vous pouvez demander la suppression de certaines ou de toutes les données personnelles associées à votre compte Quitech sans fermer le compte. Vous n’avez pas besoin de vous connecter pour utiliser cette page.",
    deletionDataHowToHeading: "Comment envoyer une demande",
    deletionDataStepEmail: "Envoyez un e-mail à",
    deletionDataEmailSubject: "Supprimer mes données Quitech",
    deletionDataStepSubject:
      "Indiquez l’objet « {{subject}} » et précisez si vous souhaitez supprimer certaines données ou toutes vos données.",
    deletionDataStepVerifyIdentity:
      "Indiquez l’adresse e-mail ou le numéro de téléphone associé à votre compte. Cela nous aide à vérifier que nous modifions le bon compte.",
    deletionDataStartEmail: "Envoyer une demande par e-mail",
    deletionDataCanRemove: "Données pouvant être supprimées",
    deletionDataRemovableIdentity:
      "Adresse e-mail ou numéro de téléphone du compte et nom affiché.",
    deletionDataRemovableQuiz: "Progression, tentatives, scores et durées des quiz enregistrés.",
    deletionDataRemovableCountry: "Pays facultatif associé à votre compte.",
    deletionDataRemovableCertificates:
      "Certificats enregistrés et sessions du compte, lorsque leur suppression est autorisée.",
    deletionDataMayRetain: "Données que nous pouvons devoir conserver",
    deletionDataRetainedCompliance:
      "Informations nécessaires au respect de la loi, à la sécurité ou à la prévention des abus.",
    deletionDataRetainedCertificates:
      "Données de vérification nécessaires pour que les certificats déjà délivrés restent vérifiables.",
    deletionDataRetentionDescription:
      "Nous ne conservons ces données que le temps nécessaire aux motifs ci-dessus. Après vérification de votre demande, nous visons un traitement sous 30 jours. Nous vous expliquerons si certains éléments doivent être conservés plus longtemps.",
    deletionDataPolicyIntro: "Pour en savoir plus, consultez la",
    deletionDataPrivacyPolicy: "Politique de confidentialité",
    deletionDataOrVisit: "ou consultez la",
    deletionDataAccountDeletionPage: "page de suppression du compte",
  },
  es: {
    deletionAccountMetaTitle: "Solicitud de eliminación de cuenta",
    deletionAccountMetaDescription:
      "Solicita eliminar una cuenta de Quitech y los datos asociados.",
    deletionAccountEyebrow: "Solicitud de eliminación de cuenta",
    deletionAccountHeading: "¿Quieres eliminar tu cuenta de Quitech?",
    deletionAccountIntro:
      "Si has iniciado sesión, lo más rápido es abrir tu cartera de certificados y eliminar la cuenta allí. Si no puedes iniciar sesión, escribe a quitech@saptechug.com desde el correo o el teléfono vinculado a tu cuenta de Quitech.",
    deletionAccountSignedInHeading: "Usuarios con sesión iniciada",
    deletionAccountSignedInDescription:
      "Abre tu cartera de certificados para consultar los datos de la cuenta e iniciar la eliminación mientras tienes la sesión abierta.",
    deletionAccountOpenWallet: "Abrir cartera de certificados",
    deletionAccountCannotSignIn: "No puedes iniciar sesión",
    deletionAccountEmailIntro: "Envía un correo a",
    deletionAccountEmailSubject: "Eliminar mi cuenta de Quitech",
    deletionAccountEmailInstructions:
      "con el asunto «{{subject}}». Puede que te hagamos algunas preguntas para asegurarnos de eliminar la cuenta correcta.",
    deletionAccountAfterHeading: "Qué ocurre después de eliminarla",
    deletionAccountAfterDescription:
      "Eliminamos la cuenta de acceso y sus sesiones activas. Es posible que conservemos algunos registros por motivos de seguridad, prevención de abusos, cumplimiento legal o verificación de certificados, tal como se explica en la Política de privacidad.",
    deletionDataMetaTitle: "Eliminar tus datos",
    deletionDataMetaDescription:
      "Descubre cómo pedir a Quitech que elimine algunos o todos los datos personales vinculados a tu cuenta.",
    deletionDataOgDescription:
      "Descubre cómo pedir a Quitech que elimine tu cuenta y los datos de tus cuestionarios.",
    deletionDataEyebrow: "Tus datos, tu decisión",
    deletionDataHeading: "¿Quieres que eliminemos tus datos?",
    deletionDataIntro:
      "Puedes pedirnos que eliminemos algunos o todos los datos personales vinculados a tu cuenta de Quitech sin cerrar la cuenta. No necesitas iniciar sesión para usar esta página.",
    deletionDataHowToHeading: "Cómo enviar una solicitud",
    deletionDataStepEmail: "Envía un correo a",
    deletionDataEmailSubject: "Eliminar mis datos de Quitech",
    deletionDataStepSubject:
      "Usa el asunto «{{subject}}» e indica si quieres eliminar algunos datos o todos.",
    deletionDataStepVerifyIdentity:
      "Indica el correo o el teléfono vinculado a tu cuenta. Así podremos confirmar que modificamos la cuenta correcta.",
    deletionDataStartEmail: "Iniciar solicitud por correo",
    deletionDataCanRemove: "Qué podemos eliminar",
    deletionDataRemovableIdentity: "Correo o teléfono de la cuenta y nombre visible.",
    deletionDataRemovableQuiz: "Progreso guardado, intentos, puntuaciones y registros de tiempo.",
    deletionDataRemovableCountry: "Información opcional del país vinculada a tu cuenta.",
    deletionDataRemovableCertificates:
      "Certificados guardados y registros de sesiones de la cuenta, cuando se puedan eliminar.",
    deletionDataMayRetain: "Qué quizá debamos conservar",
    deletionDataRetainedCompliance:
      "Información necesaria para cumplir la ley, proteger la seguridad o prevenir abusos.",
    deletionDataRetainedCertificates:
      "Registros de verificación necesarios para que los certificados emitidos sigan siendo verificables.",
    deletionDataRetentionDescription:
      "Solo conservamos estos registros el tiempo necesario por los motivos anteriores. Una vez verificada tu solicitud, nuestro objetivo es tramitarla en un plazo de 30 días. Te explicaremos si es necesario conservar algo durante más tiempo.",
    deletionDataPolicyIntro: "Para más detalles, lee la",
    deletionDataPrivacyPolicy: "Política de privacidad",
    deletionDataOrVisit: "o visita la",
    deletionDataAccountDeletionPage: "página de eliminación de cuenta",
  },
  pt: {
    deletionAccountMetaTitle: "Solicitação de exclusão de conta",
    deletionAccountMetaDescription:
      "Solicite a exclusão de uma conta do Quitech e dos dados associados.",
    deletionAccountEyebrow: "Solicitação de exclusão de conta",
    deletionAccountHeading: "Quer remover sua conta do Quitech?",
    deletionAccountIntro:
      "Se estiver conectado, a opção mais rápida é abrir sua carteira de certificados e excluir a conta por lá. Se não conseguir entrar, envie um e-mail para quitech@saptechug.com usando o endereço de e-mail ou telefone associado à sua conta do Quitech.",
    deletionAccountSignedInHeading: "Usuários conectados",
    deletionAccountSignedInDescription:
      "Abra sua carteira de certificados para conferir os dados da conta e iniciar a exclusão enquanto estiver conectado.",
    deletionAccountOpenWallet: "Abrir carteira de certificados",
    deletionAccountCannotSignIn: "Não consegue entrar",
    deletionAccountEmailIntro: "Envie um e-mail para",
    deletionAccountEmailSubject: "Excluir minha conta do Quitech",
    deletionAccountEmailInstructions:
      'com o assunto "{{subject}}". Podemos fazer algumas perguntas para confirmar que vamos excluir a conta correta.',
    deletionAccountAfterHeading: "O que acontece após a exclusão",
    deletionAccountAfterDescription:
      "Removemos a conta de acesso e as sessões ativas. Alguns registros podem ser mantidos quando necessários para segurança, prevenção de abuso, conformidade legal ou verificação de certificados, conforme explicado na Política de Privacidade.",
    deletionDataMetaTitle: "Excluir seus dados",
    deletionDataMetaDescription:
      "Saiba como solicitar ao Quitech a exclusão de alguns ou todos os dados pessoais associados à sua conta.",
    deletionDataOgDescription:
      "Saiba como solicitar ao Quitech a exclusão da sua conta e dos dados de questionários.",
    deletionDataEyebrow: "Seus dados, sua escolha",
    deletionDataHeading: "Quer que excluamos seus dados?",
    deletionDataIntro:
      "Você pode solicitar a remoção de alguns ou todos os dados pessoais associados à sua conta do Quitech sem encerrar a conta. Não é necessário entrar para usar esta página.",
    deletionDataHowToHeading: "Como fazer uma solicitação",
    deletionDataStepEmail: "Envie um e-mail para",
    deletionDataEmailSubject: "Excluir meus dados do Quitech",
    deletionDataStepSubject:
      "Use o assunto “{{subject}}” e informe se deseja excluir alguns dados ou todos.",
    deletionDataStepVerifyIdentity:
      "Informe o endereço de e-mail ou telefone associado à sua conta. Isso nos ajuda a confirmar que estamos alterando a conta correta.",
    deletionDataStartEmail: "Iniciar solicitação por e-mail",
    deletionDataCanRemove: "O que podemos remover",
    deletionDataRemovableIdentity: "E-mail ou telefone da conta e nome de exibição.",
    deletionDataRemovableQuiz: "Progresso salvo, tentativas, pontuações e registros de tempo.",
    deletionDataRemovableCountry: "Informação opcional de país associada à sua conta.",
    deletionDataRemovableCertificates:
      "Certificados salvos e registros de sessão da conta, quando puderem ser excluídos.",
    deletionDataMayRetain: "O que talvez precisemos manter",
    deletionDataRetainedCompliance:
      "Informações necessárias para conformidade legal, segurança ou prevenção de abuso.",
    deletionDataRetainedCertificates:
      "Registros de verificação necessários para manter verificáveis os certificados já emitidos.",
    deletionDataRetentionDescription:
      "Mantemos esses registros somente pelo tempo necessário para os motivos acima. Após verificar sua solicitação, pretendemos processá-la em até 30 dias. Explicaremos se algo precisar ser mantido por mais tempo.",
    deletionDataPolicyIntro: "Para ver todos os detalhes, leia a",
    deletionDataPrivacyPolicy: "Política de Privacidade",
    deletionDataOrVisit: "ou acesse a",
    deletionDataAccountDeletionPage: "página de exclusão de conta",
  },
  lg: {
    deletionAccountMetaTitle: "Okusaba okusazaamu akawunti",
    deletionAccountMetaDescription: "Saba Quitech okusazaamu akawunti yo ne data ekwatagana nayo.",
    deletionAccountEyebrow: "Okusaba okusazaamu akawunti",
    deletionAccountHeading: "Oyagala akawunti yo eya Quitech esazibwemu?",
    deletionAccountIntro:
      "Bw'oba oyingidde mu akawunti yo, ekkubo ery'amangu kwe kuggulawo etterekero lyo lya satifiketi osazemu akawunti okuva eyo. Bw'oba tosobola kuyingira, weereza email ku quitech@saptechug.com ng'okozesa endagiriro ya email oba ennamba ya ssimu eyayungibwa ku akawunti yo eya Quitech.",
    deletionAccountSignedInHeading: "Abakozesa abayingidde",
    deletionAccountSignedInDescription:
      "Ggulawo etterekero lyo lya satifiketi olabe ebikwata ku akawunti yo era otandike okugisazaamu ng'oyingidde.",
    deletionAccountOpenWallet: "Ggulawo etterekero lya satifiketi",
    deletionAccountCannotSignIn: "Tosobola kuyingira",
    deletionAccountEmailIntro: "Weereza email ku",
    deletionAccountEmailSubject: "Sazaamu akawunti yange ya Quitech",
    deletionAccountEmailInstructions:
      'ng\'olina omulamwa "{{subject}}". Tuyinza okukubuuza ebibuuzo ebitonotono okukakasa nti tusazaamu akawunti entuufu.',
    deletionAccountAfterHeading: "Ebigenda okubaawo ng'esaziddwamu",
    deletionAccountAfterDescription:
      "Tujja kuggyawo akawunti ey'okuyingiramu n'ebiseera by'okuyiga ebikyagenda mu maaso. Likodi ezimu ziyinza okusigalaawo bwe kiba kyetaagisa olw'obukuumi, okuziyiza okukozesa obubi, okugoberera amateeka oba okukakasa satifiketi, nga bwe kinnyonnyolwa mu Enkola y'Ebyama.",
    deletionDataMetaTitle: "Sazaamu data yo",
    deletionDataMetaDescription:
      "Yiga okusaba Quitech esazeemu data yo ey'obuntu ekwatagana ne akawunti yo.",
    deletionDataOgDescription: "Yiga okusaba Quitech esazeemu akawunti yo ne data y'ebibuuzo byo.",
    deletionDataEyebrow: "Data yo, ky'osalawo",
    deletionDataHeading: "Oyagala tusazeemu data yo?",
    deletionDataIntro:
      "Osobola okutusaba tusazeemu data yo ey'obuntu ekwatagana ne akawunti yo eya Quitech awatali kusazaamu akawunti yennyini. Tolina kuyingira mu akawunti okukozesa omuko guno.",
    deletionDataHowToHeading: "Engeri y'okusaba",
    deletionDataStepEmail: "Weereza email ku",
    deletionDataEmailSubject: "Sazaamu data yange ya Quitech",
    deletionDataStepSubject:
      'Wandiika omulamwa "{{subject}}" era otegeeze data ki oba data yonna gy\'oyagala tusazeemu.',
    deletionDataStepVerifyIdentity:
      "Tubuulire endagiriro ya email oba ennamba ya ssimu eyayungibwa ku akawunti yo. Kino kituyamba okukakasa nti tukyusa akawunti entuufu.",
    deletionDataStartEmail: "Tandika okusaba ng'oyita mu email",
    deletionDataCanRemove: "Data gye tuyinza okusazaamu",
    deletionDataRemovableIdentity:
      "Endagiriro ya email oba ennamba ya ssimu ey'akawunti n'erinnya eriragibwa.",
    deletionDataRemovableQuiz:
      "Enkulaakulana eyeterekeddwa mu bibuuzo, okugezesa, obubonero ne likodi z'ebiseera.",
    deletionDataRemovableCountry:
      "Amawulire g'eggwanga ag'okwesalirawo agayungibwa ku akawunti yo.",
    deletionDataRemovableCertificates:
      "Satifiketi ezeterekeddwa ne likodi z'ebiseera bya akawunti, bwe kiba kisoboka okuzisazaamu.",
    deletionDataMayRetain: "Data gye tuyinza okwetaaga okukuuma",
    deletionDataRetainedCompliance:
      "Amawulire ageetaagisa okugoberera amateeka, okukuuma obukuumi oba okuziyiza okukozesa obubi.",
    deletionDataRetainedCertificates:
      "Likodi ez'okukakasa satifiketi, ezetaagisa okusobola okweyongera okukakasa satifiketi ezaaweebwa.",
    deletionDataRetentionDescription:
      "Tukuuma likodi zino okumala ekiseera ekyetaagisa ku nsonga ezo zokka. Bwe tumala okukakasa okusaba kwo, tugenderera okukutuukiriza mu nnaku 30. Tujja kukutegeeza singa wabaawo ekintu ekyetaaga okukuumibwa okumala ekiseera ekiwanvu.",
    deletionDataPolicyIntro: "Okufuna ebikwata ku nsonga eno mu bujjuvu, soma",
    deletionDataPrivacyPolicy: "Enkola ey'ekyama",
    deletionDataOrVisit: "oba genda ku",
    deletionDataAccountDeletionPage: "omuko ogw'okusazaamu akawunti",
  },
};

export type DeletionTranslationKey = keyof typeof deletionTranslations.en;
