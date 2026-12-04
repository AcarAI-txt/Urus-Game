import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    listeners.forEach((cb) => cb());
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    listeners.forEach((cb) => cb());
  });
}

export function isRunningStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.matchMedia?.("(display-mode: fullscreen)").matches ||
    Boolean(nav.standalone)
  );
}

export function getInstallPlatformHint(): string {
  if (typeof navigator === "undefined") {
    return "Tam ekran deneyim için tarayıcı menüsünden Ana Ekrana Ekle seçeneğini kullanabilirsin.";
  }
  const ua = navigator.userAgent || "";
  if (/iPhone|iPad|iPod/i.test(ua)) {
    return "iPhone/iPad Safari'de tam ekran için Paylaş → Ana Ekrana Ekle yapabilirsin.";
  }
  if (/HuaweiBrowser|HarmonyOS|HMSCore/i.test(ua)) {
    return "Huawei tarayıcıda tam ekran için sağ üst/alt Menü (⋮) → Ana Ekrana Ekle yapabilirsin.";
  }
  return "Android tarayıcıda tam ekran için Menü (⋮) → Ana Ekrana Ekle / Uygulamayı Yükle seçeneğini kullanabilirsin.";
}

export function usePwaInstall() {
  const [hasPrompt, setHasPrompt] = useState(() => Boolean(deferredPrompt));
  const [standalone, setStandalone] = useState(() => isRunningStandalone());

  useEffect(() => {
    const sync = () => {
      setHasPrompt(Boolean(deferredPrompt));
      setStandalone(isRunningStandalone());
    };
    listeners.add(sync);
    sync();
    return () => {
      listeners.delete(sync);
    };
  }, []);

  const triggerInstall = async (): Promise<"accepted" | "dismissed" | "manual"> => {
    if (!deferredPrompt) return "manual";
    const ev = deferredPrompt;
    deferredPrompt = null;
    listeners.forEach((cb) => cb());
    try {
      await ev.prompt();
      const choice = await ev.userChoice;
      return choice.outcome;
    } catch {
      return "manual";
    }
  };

  return { hasPrompt, standalone, triggerInstall };
}
