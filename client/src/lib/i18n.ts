import i18n from "i18next";
import { initReactI18next } from "react-i18next";

export const languages = ["en", "sw", "fr", "es", "pt"] as const;
export type Language = (typeof languages)[number];

export const languageOptions: { code: Language; label: string }[] = [
  { code: "en", label: "English" },
  { code: "sw", label: "Kiswahili" },
  { code: "fr", label: "Français" },
  { code: "es", label: "Español" },
  { code: "pt", label: "Português" },
];

const translations = {
  en: {
    common: {
      language: "Language",
      quizzes: "Quizzes",
      learn: "Learn",
      dailyChallenge: "Daily challenge",
      studyGuides: "Study guides",
      revisionNotes: "Revision notes",
      leaderboard: "Leaderboard",
      myProgress: "My progress",
      samples: "Samples",
      verify: "Verify",
      account: "Account",
      signIn: "Sign in",
      createAccount: "Create account",
      admin: "Admin",
      privacyPolicy: "Privacy Policy",
      termsOfService: "Terms of Service",
      support: "Support",
      poweredBy: "Powered by",
      getApp: "Get the app on Google Play",
      footerDescription:
        "Learn, challenge & progress with practical quizzes for learners 13 and above.",
      whatsappSupport: "WhatsApp Support",
      followTikTok: "Follow us on TikTok",
      followWhatsApp: "Follow our WhatsApp channel",
      mainNavigation: "Main",
      mobileNavigation: "Mobile",
      footerNavigation: "Learning, legal, support, and social links",
    },
  },
  sw: {
    common: {
      language: "Lugha",
      quizzes: "Maswali",
      learn: "Jifunze",
      dailyChallenge: "Changamoto ya kila siku",
      studyGuides: "Miongozo ya masomo",
      revisionNotes: "Vidokezo vya marudio",
      leaderboard: "Ubao wa walioongoza",
      myProgress: "Maendeleo yangu",
      samples: "Mifano",
      verify: "Thibitisha",
      account: "Akaunti",
      signIn: "Ingia",
      createAccount: "Fungua akaunti",
      admin: "Msimamizi",
      privacyPolicy: "Sera ya faragha",
      termsOfService: "Masharti ya huduma",
      support: "Usaidizi",
      poweredBy: "Inaendeshwa na",
      getApp: "Pata programu kwenye Google Play",
      footerDescription:
        "Jifunze, shindana na uendelee kupitia maswali ya vitendo kwa wanafunzi wenye miaka 13 na zaidi.",
      whatsappSupport: "Usaidizi wa WhatsApp",
      followTikTok: "Tufuate TikTok",
      followWhatsApp: "Fuata chaneli yetu ya WhatsApp",
      mainNavigation: "Menyu kuu",
      mobileNavigation: "Menyu ya simu",
      footerNavigation: "Viungo vya masomo, sheria, usaidizi na mitandao",
    },
  },
  fr: {
    common: {
      language: "Langue",
      quizzes: "Quiz",
      learn: "Apprendre",
      dailyChallenge: "Défi du jour",
      studyGuides: "Guides d’étude",
      revisionNotes: "Notes de révision",
      leaderboard: "Classement",
      myProgress: "Ma progression",
      samples: "Exemples",
      verify: "Vérifier",
      account: "Compte",
      signIn: "Se connecter",
      createAccount: "Créer un compte",
      admin: "Administration",
      privacyPolicy: "Politique de confidentialité",
      termsOfService: "Conditions d’utilisation",
      support: "Assistance",
      poweredBy: "Propulsé par",
      getApp: "Télécharger sur Google Play",
      footerDescription:
        "Apprenez, relevez des défis et progressez avec des quiz pratiques dès 13 ans.",
      whatsappSupport: "Assistance WhatsApp",
      followTikTok: "Suivez-nous sur TikTok",
      followWhatsApp: "Suivez notre chaîne WhatsApp",
      mainNavigation: "Navigation principale",
      mobileNavigation: "Navigation mobile",
      footerNavigation: "Liens d’apprentissage, juridiques, d’assistance et sociaux",
    },
  },
  es: {
    common: {
      language: "Idioma",
      quizzes: "Cuestionarios",
      learn: "Aprender",
      dailyChallenge: "Desafío diario",
      studyGuides: "Guías de estudio",
      revisionNotes: "Apuntes de repaso",
      leaderboard: "Clasificación",
      myProgress: "Mi progreso",
      samples: "Ejemplos",
      verify: "Verificar",
      account: "Cuenta",
      signIn: "Iniciar sesión",
      createAccount: "Crear cuenta",
      admin: "Administración",
      privacyPolicy: "Política de privacidad",
      termsOfService: "Términos del servicio",
      support: "Ayuda",
      poweredBy: "Desarrollado por",
      getApp: "Descargar en Google Play",
      footerDescription:
        "Aprende, acepta retos y progresa con cuestionarios prácticos para mayores de 13 años.",
      whatsappSupport: "Ayuda por WhatsApp",
      followTikTok: "Síguenos en TikTok",
      followWhatsApp: "Sigue nuestro canal de WhatsApp",
      mainNavigation: "Navegación principal",
      mobileNavigation: "Navegación móvil",
      footerNavigation: "Enlaces de aprendizaje, legales, de ayuda y redes sociales",
    },
  },
  pt: {
    common: {
      language: "Idioma",
      quizzes: "Questionários",
      learn: "Aprender",
      dailyChallenge: "Desafio diário",
      studyGuides: "Guias de estudo",
      revisionNotes: "Notas de revisão",
      leaderboard: "Classificação",
      myProgress: "Meu progresso",
      samples: "Exemplos",
      verify: "Verificar",
      account: "Conta",
      signIn: "Iniciar sessão",
      createAccount: "Criar conta",
      admin: "Administração",
      privacyPolicy: "Política de privacidade",
      termsOfService: "Termos de serviço",
      support: "Ajuda",
      poweredBy: "Desenvolvido por",
      getApp: "Obter na Google Play",
      footerDescription:
        "Aprenda, aceite desafios e avance com questionários práticos para maiores de 13 anos.",
      whatsappSupport: "Ajuda pelo WhatsApp",
      followTikTok: "Siga-nos no TikTok",
      followWhatsApp: "Siga nosso canal no WhatsApp",
      mainNavigation: "Navegação principal",
      mobileNavigation: "Navegação móvel",
      footerNavigation: "Links de aprendizagem, legais, de ajuda e redes sociais",
    },
  },
} as const;

export function isLanguage(value: string): value is Language {
  return languages.includes(value as Language);
}

export function getSavedLanguage(): Language {
  if (typeof window === "undefined") return "en";
  const saved = window.localStorage.getItem("quitech-language");
  if (saved && isLanguage(saved)) return saved;
  const browserLanguage = navigator.language.split("-")[0] ?? "";
  return isLanguage(browserLanguage) ? browserLanguage : "en";
}

void i18n.use(initReactI18next).init({
  resources: Object.fromEntries(
    Object.entries(translations).map(([language, resource]) => [language, resource]),
  ),
  lng: "en",
  fallbackLng: "en",
  defaultNS: "common",
  interpolation: { escapeValue: false },
});

export async function changeLanguage(language: Language): Promise<void> {
  await i18n.changeLanguage(language);
  if (typeof window !== "undefined") {
    window.localStorage.setItem("quitech-language", language);
    document.documentElement.lang = language;
    document.documentElement.dir = i18n.dir(language);
  }
}

export default i18n;
