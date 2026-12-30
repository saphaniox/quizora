const ANDROID_PACKAGE_ID = "com.saptechug.quitech";
const WEB_APP_URL = (
  import.meta.env.VITE_PUBLIC_WEB_URL?.trim() || "https://quitech.online"
).replace(/\/+$/, "");

export const androidAppUrl = `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE_ID}`;

export function webAppUrl(path = "") {
  const normalizedPath = path ? (path.startsWith("/") ? path : `/${path}`) : "";
  return `${WEB_APP_URL}${normalizedPath}`;
}

export function appLinksText() {
  return `Android app: ${androidAppUrl}\nWeb app: ${webAppUrl()}`;
}
