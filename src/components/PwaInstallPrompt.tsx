import { Download, X } from "lucide-react";
import { useEffect, useState } from "react";
import { isIosSafariLike, shouldShowInstallPrompt } from "../lib/pwa";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

const dismissedKey = "vietorder-pwa-install-dismissed";

function isStandaloneDisplay() {
  return window.matchMedia?.("(display-mode: standalone)").matches || Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
}

function isMobileLike() {
  return window.matchMedia?.("(max-width: 960px), (pointer: coarse)").matches;
}

export function PwaInstallPrompt() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || isStandaloneDisplay() || localStorage.getItem(dismissedKey) === "true") return;
    setIsIos(isIosSafariLike(window.navigator.userAgent));

    const showFallback = window.setTimeout(() => {
      if (shouldShowInstallPrompt({
        dismissed: localStorage.getItem(dismissedKey) === "true",
        standalone: isStandaloneDisplay(),
        mobileLike: isMobileLike(),
      })) setVisible(true);
    }, 1400);

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      window.clearTimeout(showFallback);
      setInstallEvent(event as BeforeInstallPromptEvent);
      setVisible(true);
    };

    const onInstalled = () => {
      setVisible(false);
      setInstallEvent(null);
      localStorage.setItem(dismissedKey, "true");
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.clearTimeout(showFallback);
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    localStorage.setItem(dismissedKey, "true");
    setVisible(false);
  };

  const install = async () => {
    if (!installEvent) {
      dismiss();
      return;
    }
    await installEvent.prompt();
    await installEvent.userChoice.catch(() => ({ outcome: "dismissed" as const, platform: "" }));
    dismiss();
  };

  return (
    <aside className="pwa-install-prompt" aria-label="VietOrder App">
      <div>
        <strong>安裝 VietOrder</strong>
        <span>{isIos && !installEvent ? "請點選分享按鈕，再選擇加入主畫面。" : "手機與平板可用 App 模式開啟"}</span>
      </div>
      <button className="primary-button" type="button" onClick={install}>
        <Download size={17} />
        {installEvent ? "安裝" : "知道了"}
      </button>
      <button className="icon-button" type="button" onClick={dismiss} title="關閉">
        <X size={18} />
      </button>
    </aside>
  );
}
