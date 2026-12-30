import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { PushNotifications } from "@capacitor/push-notifications";
import {
  AdMob,
  AdmobConsentStatus,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
  MaxAdContentRating,
} from "@capacitor-community/admob";
import {
  acknowledgePushNotifications,
  getCurrentUser,
  getPendingPushNotifications,
  getPushNotificationPreference,
  registerPushDevice,
  savePushDevicePreference,
} from "@/lib/api";

const TEST_BANNER_ID = "ca-app-pub-3940256099942544/6300978111";
const TEST_INTERSTITIAL_ID = "ca-app-pub-3940256099942544/1033173712";
const PRODUCTION_BANNER_ID = "ca-app-pub-7847110611874114/7228567917";
const PRODUCTION_BANNER_IDS: Record<NativeBannerPlacement, string> = {
  home: "ca-app-pub-7847110611874114/6864153133",
  leaderboard: "ca-app-pub-7847110611874114/3448661465",
  history: "ca-app-pub-7847110611874114/9769603791",
};
const PRODUCTION_INTERSTITIAL_ID = "ca-app-pub-7847110611874114/5029694260";
const AD_AGE_GROUP_KEY = "quitech_ad_age_group_v1";
const INTERSTITIAL_COMPLETION_COUNT_KEY = "quitech_interstitial_completion_count_v1";
const INTERSTITIAL_LAST_SHOWN_KEY = "quitech_interstitial_last_shown_v1";
const INTERSTITIAL_MIN_INTERVAL_MS = 10 * 60 * 1000;
const INTERSTITIAL_COMPLETION_INTERVAL = 2;
const PUSH_REGISTRATION_TIMEOUT_MS = 20_000;
const GUEST_PUSH_ENABLED_KEY = "quitech_guest_push_enabled_v1";
const PUSH_STARTUP_PERMISSION_DECIDED_KEY = "quitech_push_startup_permission_decided_v1";
const PUSH_DEVICE_TOKEN_KEY = "quitech_push_device_token_v1";

export type AdAgeGroup = "teen" | "adult";
export type NativeBannerPlacement = "home" | "leaderboard" | "history";

let pushListenersReady = false;
let webPushListenerReady = false;
let pushActionListenerReady = false;
let pushInitialization: Promise<boolean> | null = null;
let pushInboxSync: Promise<void> | null = null;
let resolvePushRegistration: (() => void) | null = null;
let rejectPushRegistration: ((error: unknown) => void) | null = null;
let adsReady = false;
let adsShouldBeVisible = true;
let bannerSuppressed = false;
let modalSuppressed = false;
let requestedBannerPlacement: NativeBannerPlacement | null = null;
let activeBannerId: string | null = null;
let adMobInitialization: Promise<void> | null = null;
let bannerListenersReady = false;
let bannerHeight = 0;
let interstitialReady = false;
let interstitialPreparing: Promise<boolean> | null = null;
let nativeAdRequestsAllowed = false;
let localStorageWarningLogged = false;

function warnLocalStorageUnavailable(operation: string, key: string, error: unknown): void {
  if (localStorageWarningLogged) return;
  localStorageWarningLogged = true;
  console.warn(`Could not ${operation} local storage key "${key}"`, error);
}

function readLocalStorage(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch (error) {
    warnLocalStorageUnavailable("read", key, error);
    return null;
  }
}

function writeLocalStorage(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch (error) {
    warnLocalStorageUnavailable("write", key, error);
  }
}

function removeLocalStorage(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch (error) {
    warnLocalStorageUnavailable("remove", key, error);
  }
}

export function getGuestPushNotificationsEnabled(): boolean {
  return readLocalStorage(GUEST_PUSH_ENABLED_KEY) === "true";
}

export function getRegisteredPushDeviceToken(): string | null {
  return readLocalStorage(PUSH_DEVICE_TOKEN_KEY);
}

export async function setGuestPushNotificationsEnabled(enabled: boolean): Promise<void> {
  if (typeof window === "undefined") return;
  const token = getRegisteredPushDeviceToken();
  if (!token && enabled) {
    throw new Error("This device is not registered for notifications yet.");
  }
  if (token) await savePushDevicePreference(token, enabled);
  writeLocalStorage(GUEST_PUSH_ENABLED_KEY, String(enabled));
}

function applyBannerInset(): void {
  if (typeof document === "undefined") return;
  document.body.style.paddingBottom =
    adsShouldBeVisible && !bannerSuppressed && bannerHeight > 0 ? `${bannerHeight}px` : "";
}

function isAdMobTesting(): boolean {
  return import.meta.env.DEV && import.meta.env["VITE_ADMOB_TEST_MODE"] === "true";
}

function getBannerId(placement: NativeBannerPlacement): string {
  if (isAdMobTesting()) return TEST_BANNER_ID;

  const placementIds: Record<NativeBannerPlacement, string | undefined> = {
    home: import.meta.env["VITE_ADMOB_BANNER_HOME_ID"] as string | undefined,
    leaderboard: import.meta.env["VITE_ADMOB_BANNER_LEADERBOARD_ID"] as string | undefined,
    history: import.meta.env["VITE_ADMOB_BANNER_HISTORY_ID"] as string | undefined,
  };
  const legacyId = import.meta.env["VITE_ADMOB_BANNER_ID"] as string | undefined;
  return (
    placementIds[placement] || PRODUCTION_BANNER_IDS[placement] || legacyId || PRODUCTION_BANNER_ID
  );
}

export function getNativeAdAgeGroup(): AdAgeGroup | null {
  const value = readLocalStorage(AD_AGE_GROUP_KEY);
  return value === "teen" || value === "adult" ? value : null;
}

export function setNativeAdAgeGroup(value: AdAgeGroup): void {
  writeLocalStorage(AD_AGE_GROUP_KEY, value);
}

export function clearNativeAdAgeGroup(): void {
  removeLocalStorage(AD_AGE_GROUP_KEY);
}

export function canRequestNativeAds(): boolean {
  return Capacitor.isNativePlatform() && nativeAdRequestsAllowed;
}

function ensureAdMobInitialized(ageGroup: AdAgeGroup): Promise<void> {
  if (!adMobInitialization) {
    adMobInitialization = AdMob.initialize({
      initializeForTesting: isAdMobTesting(),
      tagForChildDirectedTreatment: false,
      tagForUnderAgeOfConsent: ageGroup === "teen",
      maxAdContentRating: MaxAdContentRating.Teen,
    }).catch((error) => {
      adMobInitialization = null;
      throw error;
    });
  }
  return adMobInitialization;
}

export function enablePushNotifications(requestPermission = false): Promise<boolean> {
  if (!Capacitor.isNativePlatform() && Capacitor.getPlatform() !== "web") {
    return Promise.resolve(false);
  }
  if (pushInitialization) return pushInitialization;

  const initialize = Capacitor.isNativePlatform()
    ? initializePushNotifications(requestPermission)
    : initializeWebPushNotifications(requestPermission);
  pushInitialization = initialize
    .catch((error: unknown) => {
      console.warn("Could not enable push notifications", error);
      throw error;
    })
    .finally(() => {
      pushInitialization = null;
    });
  return pushInitialization;
}

export async function syncPushNotifications(isAuthenticated = true): Promise<void> {
  const isNative = Capacitor.isNativePlatform();
  const isWeb = Capacitor.getPlatform() === "web";
  if (!isNative && !isWeb) return;
  try {
    let token = getRegisteredPushDeviceToken();
    const platform = Capacitor.getPlatform();
    if (isWeb && typeof Notification !== "undefined" && Notification.permission === "granted") {
      token = await getWebPushToken(false);
    }
    if (token && (platform === "android" || platform === "ios" || platform === "web")) {
      await registerPushDevice(token, platform);
    }
    if (!isAuthenticated) return;
    const { enabled } = await getPushNotificationPreference();
    if (enabled) {
      if (isNative) await enablePushNotifications(true);
      await syncPendingPushNotifications();
    }
  } catch (error) {
    console.warn("Could not load push notification preference", error);
  }
}

export function syncPendingPushNotifications(): Promise<void> {
  if (!Capacitor.isNativePlatform() && Capacitor.getPlatform() !== "web") {
    return Promise.resolve();
  }
  if (pushInboxSync) return pushInboxSync;
  pushInboxSync = syncPendingPushInbox().finally(() => {
    pushInboxSync = null;
  });
  return pushInboxSync;
}

async function syncPendingPushInbox(): Promise<void> {
  const token = getRegisteredPushDeviceToken();
  if (!token) return;
  const { user } = await getCurrentUser();
  if (!user) return;
  const { notifications } = await getPendingPushNotifications(token);
  if (notifications.length === 0) return;
  if (Capacitor.getPlatform() === "web") {
    const registration = await navigator.serviceWorker.ready;
    for (const notification of notifications) {
      await registration.showNotification(notification.title, {
        body: notification.body,
        icon: "/quitech-icon-512.png",
        tag: `quitech-${notification.id}`,
        data: {
          notificationId: notification.id,
          url: notification.url,
          type: notification.type,
        },
      });
    }
    await acknowledgePushNotifications(
      token,
      notifications.map((notification) => notification.id),
    );
    if (notifications.length === 100) {
      globalThis.setTimeout(() => {
        void syncPendingPushNotifications().catch((error: unknown) =>
          console.warn("Could not continue push notification backlog sync", error),
        );
      }, 5_000);
    }
    return;
  }
  await displayPushNotifications(notifications, token, true);
}

async function initializeWebPushNotifications(requestPermission: boolean): Promise<boolean> {
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  let permission = Notification.permission;
  if (permission === "default" && requestPermission) {
    permission = await Notification.requestPermission();
  }
  if (permission !== "granted") return false;

  const token = await getWebPushToken(true);
  if (!token) return false;
  await registerPushDevice(token, "web");
  return true;
}

async function getWebPushToken(requestPermission: boolean): Promise<string | null> {
  if (
    typeof window === "undefined" ||
    !("Notification" in window) ||
    !("serviceWorker" in navigator)
  ) {
    return null;
  }

  let permission = Notification.permission;
  if (permission === "default" && requestPermission) {
    permission = await Notification.requestPermission();
  }
  if (permission !== "granted") return null;

  const config = {
    apiKey: import.meta.env["VITE_FIREBASE_API_KEY"],
    authDomain: import.meta.env["VITE_FIREBASE_AUTH_DOMAIN"],
    projectId: import.meta.env["VITE_FIREBASE_PROJECT_ID"],
    messagingSenderId: import.meta.env["VITE_FIREBASE_MESSAGING_SENDER_ID"],
    appId: import.meta.env["VITE_FIREBASE_APP_ID"],
  };
  const vapidKey = import.meta.env["VITE_FIREBASE_VAPID_KEY"];
  if (Object.values(config).some((value) => !value) || !vapidKey) {
    throw new Error("Web push requires the Firebase web app settings and VAPID public key.");
  }

  const messagingSdk = await import("firebase/messaging");
  if (!(await messagingSdk.isSupported())) return null;
  const firebaseSdk = await import("firebase/app");
  const app =
    firebaseSdk.getApps().find((candidate) => candidate.name === "quitech-web-push") ??
    firebaseSdk.initializeApp(config, "quitech-web-push");
  const messaging = messagingSdk.getMessaging(app);
  const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
  const token = await messagingSdk.getToken(messaging, {
    vapidKey,
    serviceWorkerRegistration: registration,
  });
  if (!token) return null;

  writeLocalStorage(PUSH_DEVICE_TOKEN_KEY, token);
  if (!webPushListenerReady) {
    webPushListenerReady = true;
    messagingSdk.onMessage(messaging, (payload) => {
      const notificationId = payload.data?.["id"];
      void registration
        .showNotification(payload.notification?.title ?? "Quitech", {
          body: payload.notification?.body ?? "",
          icon: "/quitech-icon-512.png",
          ...(notificationId ? { tag: `quitech-${notificationId}` } : {}),
          data: {
            notificationId,
            url: payload.data?.["url"] ?? null,
            type: payload.data?.["type"] ?? "general",
          },
        })
        .then(async () => {
          if (typeof notificationId === "string") {
            const { user } = await getCurrentUser();
            if (user) await acknowledgePushNotifications(token, [notificationId]);
          }
        })
        .catch((error: unknown) => {
          console.warn("Could not display received web push notification", error);
        });
    });
  }
  return token;
}

async function displayPushNotifications(
  notifications: Array<{
    id: string;
    title: string;
    body: string;
    url: string | null;
    type: string;
  }>,
  token: string,
  replaceDelivered = false,
): Promise<void> {
  let permission = await LocalNotifications.checkPermissions();
  if (permission.display === "prompt" || permission.display === "prompt-with-rationale") {
    permission = await LocalNotifications.requestPermissions();
  }
  if (permission.display !== "granted") {
    throw new Error("Notification permission is required to deliver missed notifications.");
  }

  const maxScheduled = Capacitor.getPlatform() === "ios" ? 64 : 100;
  const toSchedule = notifications.slice(0, maxScheduled);
  const usedIds = new Set<number>();
  const scheduledAt = Date.now() + 1_000;
  const localNotifications = toSchedule.map((notification, index) => {
    let id = localNotificationId(notification.id);
    while (usedIds.has(id)) id = id === 2_147_483_647 ? 1 : id + 1;
    usedIds.add(id);
    return {
      id,
      title: notification.title,
      body: notification.body,
      channelId: "quitech_updates",
      schedule: { at: new Date(scheduledAt + index * 500) },
      extra: {
        notificationId: notification.id,
        url: notification.url,
        type: notification.type,
      },
    };
  });

  if (replaceDelivered) {
    await PushNotifications.removeAllDeliveredNotifications();
  }
  await LocalNotifications.schedule({ notifications: localNotifications });
  await acknowledgePushNotifications(
    token,
    toSchedule.map((notification) => notification.id),
  );
  if (notifications.length > toSchedule.length || notifications.length === 100) {
    globalThis.setTimeout(
      () => {
        void syncPendingPushNotifications().catch((error: unknown) =>
          console.warn("Could not continue push notification backlog sync", error),
        );
      },
      toSchedule.length * 500 + 5_000,
    );
  }
}

function localNotificationId(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (Math.imul(hash, 31) + value.charCodeAt(index)) >>> 0;
  }
  return (hash % 2_147_483_646) + 1;
}

export async function initializeNativePushNotifications(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    if (getGuestPushNotificationsEnabled()) {
      await enablePushNotifications(false);
      return;
    }
    if (
      typeof window !== "undefined" &&
      readLocalStorage(PUSH_STARTUP_PERMISSION_DECIDED_KEY) === "true"
    ) {
      return;
    }

    const permission = await PushNotifications.checkPermissions();
    if (permission.receive !== "prompt" && permission.receive !== "prompt-with-rationale") return;

    const granted = await enablePushNotifications(true);
    if (typeof window !== "undefined") {
      writeLocalStorage(PUSH_STARTUP_PERMISSION_DECIDED_KEY, "true");
    }
    if (granted) {
      await setGuestPushNotificationsEnabled(true);
    }
  } catch (error) {
    console.warn("Could not initialize guest push notifications", error);
  }
}

export function initializePushNotificationActions(): void {
  if (!Capacitor.isNativePlatform() || pushActionListenerReady) return;
  pushActionListenerReady = true;
  void PushNotifications.addListener("pushNotificationActionPerformed", ({ notification }) => {
    const url = notification.data?.["url"];
    if (
      typeof url === "string" &&
      url.startsWith("/") &&
      !url.startsWith("//") &&
      !url.includes("\\")
    ) {
      window.dispatchEvent(new CustomEvent("quitech:push-navigation", { detail: url }));
    }
    const notificationId = notification.data?.["id"];
    const token = getRegisteredPushDeviceToken();
    if (typeof notificationId === "string" && token) {
      void acknowledgePushNotifications(token, [notificationId]).catch((error: unknown) =>
        console.warn("Could not acknowledge opened push notification", error),
      );
    }
  }).catch((error: unknown) => {
    pushActionListenerReady = false;
    console.warn("Could not listen for push notification actions", error);
  });
  void LocalNotifications.addListener("localNotificationActionPerformed", ({ notification }) => {
    const url = notification.extra?.["url"];
    if (
      typeof url === "string" &&
      url.startsWith("/") &&
      !url.startsWith("//") &&
      !url.includes("\\")
    ) {
      window.dispatchEvent(new CustomEvent("quitech:push-navigation", { detail: url }));
    }
  }).catch((error: unknown) => {
    console.warn("Could not listen for local notification actions", error);
  });
}

async function initializePushNotifications(requestPermission: boolean): Promise<boolean> {
  if (!pushListenersReady) {
    await PushNotifications.addListener("registration", ({ value }) => {
      const platform = Capacitor.getPlatform();
      if (platform === "android" || platform === "ios") {
        void registerPushDevice(value, platform)
          .then(() => {
            if (typeof window !== "undefined") {
              writeLocalStorage(PUSH_DEVICE_TOKEN_KEY, value);
            }
            resolvePushRegistration?.();
          })
          .catch((error: unknown) => {
            console.warn("Could not register push device", error);
            rejectPushRegistration?.(error);
          });
      }
    });
    await PushNotifications.addListener("registrationError", (error) => {
      console.warn("Push registration failed", error);
      rejectPushRegistration?.(new Error(error.error));
    });
    await PushNotifications.addListener("pushNotificationReceived", ({ data, title, body }) => {
      const notificationId = data?.["id"];
      const token = getRegisteredPushDeviceToken();
      if (typeof notificationId !== "string" || !token) return;
      if (Capacitor.getPlatform() === "ios") {
        void acknowledgePushNotifications(token, [notificationId]).catch((error: unknown) =>
          console.warn("Could not acknowledge received push notification", error),
        );
        return;
      }
      void displayPushNotifications(
        [
          {
            id: notificationId,
            title: title ?? "Quitech",
            body: body ?? "",
            url: typeof data["url"] === "string" ? data["url"] : null,
            type: typeof data["type"] === "string" ? data["type"] : "general",
          },
        ],
        token,
      ).catch((error: unknown) =>
        console.warn("Could not display received push notification", error),
      );
    });
    pushListenersReady = true;
  }

  let permission = await PushNotifications.checkPermissions();
  if (permission.receive === "prompt" || permission.receive === "prompt-with-rationale") {
    if (!requestPermission) return false;
    permission = await PushNotifications.requestPermissions();
  }
  if (permission.receive !== "granted") return false;

  if (Capacitor.getPlatform() === "android") {
    await PushNotifications.createChannel({
      id: "quitech_updates",
      name: "Quitech updates",
      description: "Learning reminders, achievements, and important account updates",
      importance: 4,
      visibility: 1,
      vibration: true,
    });
  }

  const registration = new Promise<void>((resolve, reject) => {
    const timeout = globalThis.setTimeout(() => {
      resolvePushRegistration = null;
      rejectPushRegistration = null;
      reject(new Error("Timed out waiting for this device to register for push notifications."));
    }, PUSH_REGISTRATION_TIMEOUT_MS);
    resolvePushRegistration = () => {
      globalThis.clearTimeout(timeout);
      resolvePushRegistration = null;
      rejectPushRegistration = null;
      resolve();
    };
    rejectPushRegistration = (error: unknown) => {
      globalThis.clearTimeout(timeout);
      resolvePushRegistration = null;
      rejectPushRegistration = null;
      reject(error);
    };
  });

  try {
    await Promise.all([PushNotifications.register(), registration]);
  } catch (error) {
    rejectPushRegistration?.(error);
    throw error;
  }
  return true;
}

export async function initializeNativeAds(): Promise<void> {
  if (!Capacitor.isNativePlatform() || adsReady) return;

  const ageGroup = getNativeAdAgeGroup();
  if (!ageGroup) return;

  adsReady = true;
  try {
    await ensureAdMobInitialized(ageGroup);
    if (!bannerListenersReady) {
      bannerListenersReady = true;
      await AdMob.addListener(BannerAdPluginEvents.SizeChanged, ({ height }) => {
        bannerHeight = Math.max(0, height);
        applyBannerInset();
      });
      await AdMob.addListener(BannerAdPluginEvents.FailedToLoad, () => {
        bannerHeight = 0;
        applyBannerInset();
      });
    }
    let consent = await AdMob.requestConsentInfo({
      tagForUnderAgeOfConsent: ageGroup === "teen",
    });
    if (consent.status === AdmobConsentStatus.REQUIRED && consent.isConsentFormAvailable) {
      consent = await AdMob.showConsentForm();
    }
    if (!consent.canRequestAds) {
      adsReady = false;
      return;
    }
    nativeAdRequestsAllowed = true;
    window.dispatchEvent(new Event("quitech-native-ads-ready"));
    await syncNativeBanner();
  } catch (error) {
    adsReady = false;
    console.warn("AdMob initialization failed", error);
  }
}

async function syncNativeBanner(): Promise<void> {
  if (!Capacitor.isNativePlatform() || !adsReady) return;

  if (!requestedBannerPlacement || bannerSuppressed || modalSuppressed) {
    adsShouldBeVisible = false;
    applyBannerInset();
    if (activeBannerId) await AdMob.hideBanner();
    return;
  }

  const ageGroup = getNativeAdAgeGroup();
  if (!ageGroup) return;

  adsShouldBeVisible = true;
  const adId = getBannerId(requestedBannerPlacement);
  if (activeBannerId === adId) {
    await AdMob.resumeBanner();
    applyBannerInset();
    return;
  }

  if (activeBannerId) {
    await AdMob.removeBanner();
    activeBannerId = null;
    bannerHeight = 0;
  }
  await AdMob.showBanner({
    adId,
    adSize: BannerAdSize.ADAPTIVE_BANNER,
    position: BannerAdPosition.BOTTOM_CENTER,
    isTesting: isAdMobTesting(),
    npa: ageGroup === "teen",
    margin: 0,
  });
  activeBannerId = adId;
  applyBannerInset();
}

export async function openNativePrivacyChoices(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;

  const ageGroup = getNativeAdAgeGroup();
  if (!ageGroup) return false;

  await ensureAdMobInitialized(ageGroup);
  const consent = await AdMob.requestConsentInfo({
    tagForUnderAgeOfConsent: ageGroup === "teen",
  });
  if (consent.privacyOptionsRequirementStatus !== "REQUIRED") {
    return false;
  }
  await AdMob.showPrivacyOptionsForm();
  return true;
}

function getInterstitialId(): string | null {
  const configuredId = import.meta.env["VITE_ADMOB_INTERSTITIAL_ID"] as string | undefined;
  return isAdMobTesting() ? TEST_INTERSTITIAL_ID : configuredId || PRODUCTION_INTERSTITIAL_ID;
}

export function isNativeQuizInterstitialConfigured(): boolean {
  return Capacitor.isNativePlatform() && Boolean(getInterstitialId());
}

export async function prepareNativeQuizInterstitial(): Promise<boolean> {
  if (!isNativeQuizInterstitialConfigured()) return false;
  if (interstitialReady) return true;
  if (interstitialPreparing) return interstitialPreparing;

  const ageGroup = getNativeAdAgeGroup();
  const adId = getInterstitialId();
  if (!ageGroup || !adId) return false;

  interstitialPreparing = (async () => {
    try {
      await ensureAdMobInitialized(ageGroup);
      const consent = await AdMob.requestConsentInfo({
        tagForUnderAgeOfConsent: ageGroup === "teen",
      });
      if (!consent.canRequestAds) return false;
      await AdMob.prepareInterstitial({
        adId,
        isTesting: isAdMobTesting(),
        npa: ageGroup === "teen",
      });
      interstitialReady = true;
      return true;
    } catch (error) {
      console.warn("Interstitial preparation failed", error);
      return false;
    } finally {
      interstitialPreparing = null;
    }
  })();

  return interstitialPreparing;
}

function readStoredNumber(key: string): number {
  const value = Number(readLocalStorage(key));
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export async function maybeShowNativeQuizInterstitial(): Promise<boolean> {
  if (!isNativeQuizInterstitialConfigured() || typeof window === "undefined") return false;

  const completionCount = readStoredNumber(INTERSTITIAL_COMPLETION_COUNT_KEY) + 1;
  writeLocalStorage(INTERSTITIAL_COMPLETION_COUNT_KEY, String(completionCount));

  const lastShownAt = readStoredNumber(INTERSTITIAL_LAST_SHOWN_KEY);
  const intervalElapsed = Date.now() - lastShownAt >= INTERSTITIAL_MIN_INTERVAL_MS;
  if (completionCount < INTERSTITIAL_COMPLETION_INTERVAL || !intervalElapsed) {
    void prepareNativeQuizInterstitial();
    return false;
  }

  if (!interstitialReady) {
    void prepareNativeQuizInterstitial();
    return false;
  }

  const adId = getInterstitialId();
  if (!adId) return false;

  interstitialReady = false;
  try {
    await AdMob.showInterstitial({ adId });
    writeLocalStorage(INTERSTITIAL_COMPLETION_COUNT_KEY, "0");
    writeLocalStorage(INTERSTITIAL_LAST_SHOWN_KEY, String(Date.now()));
    return true;
  } catch (error) {
    console.warn("Interstitial display failed", error);
    return false;
  }
}

export async function setNativeBannerPlacement(
  placement: NativeBannerPlacement | null,
): Promise<void> {
  requestedBannerPlacement = placement;
  try {
    await syncNativeBanner();
  } catch (error) {
    console.warn(
      "Could not update native banner placement; the next route change will retry",
      error,
    );
  }
}

export async function setNativeBannerSuppressed(suppressed: boolean): Promise<void> {
  bannerSuppressed = suppressed;
  try {
    await syncNativeBanner();
  } catch (error) {
    console.warn("Could not update native banner visibility", error);
  }
}

export async function setNativeModalSuppressed(suppressed: boolean): Promise<void> {
  modalSuppressed = suppressed;
  try {
    await syncNativeBanner();
  } catch (error) {
    console.warn("Could not update native banner visibility for modal", error);
  }
}
