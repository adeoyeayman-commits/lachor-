"use client";

import { useEffect, useState, useTransition } from "react";
import { removePushSubscription, savePushSubscription, sendTestPush } from "@/actions/push";

type Status = "checking" | "unsupported" | "ios-install" | "denied" | "off" | "on";

function toUint8(base64url: string): BufferSource {
  const pad = "=".repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob((base64url + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function deviceName(): string {
  const ua = navigator.userAgent;
  const os = /iPhone|iPad/.test(ua) ? "iPhone" : /Android/.test(ua) ? "Android" : /Mac/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "Appareil";
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "";
  return `${os}${browser ? ` · ${browser}` : ""}`;
}

/**
 * Carte « Notifications de commande » : abonne cet appareil aux notifications push.
 * Android / ordinateur : directement. iPhone : après « Sur l'écran d'accueil ».
 */
export function PushSetup({ publicKey, devices }: { publicKey: string | null; devices: number }) {
  const [status, setStatus] = useState<Status>("checking");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [count, setCount] = useState(devices);
  const [pending, start] = useTransition();

  useEffect(() => {
    (async () => {
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        setStatus(ios && !standalone ? "ios-install" : "unsupported");
        return;
      }
      if (Notification.permission === "denied") return setStatus("denied");
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      const sub = await reg.pushManager.getSubscription();
      setStatus(sub ? "on" : "off");
    })().catch(() => setStatus("unsupported"));
  }, []);

  const enable = () =>
    start(async () => {
      setMessage(null);
      if (!publicKey) {
        setMessage({ ok: false, text: "Les notifications ne sont pas encore configurées sur le serveur." });
        return;
      }
      try {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          setStatus(permission === "denied" ? "denied" : "off");
          return;
        }
        const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        await navigator.serviceWorker.ready;
        const sub =
          (await reg.pushManager.getSubscription()) ??
          (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toUint8(publicKey) }));
        const json = sub.toJSON();
        const res = await savePushSubscription({ endpoint: json.endpoint, keys: json.keys, device: deviceName() });
        setMessage({ ok: res.ok, text: res.message });
        if (res.ok) {
          setStatus("on");
          setCount((c) => c + 1);
          const test = await sendTestPush();
          if (!test.ok) setMessage({ ok: false, text: test.message });
        }
      } catch {
        setMessage({ ok: false, text: "L’activation a échoué. Rechargez la page et réessayez." });
      }
    });

  const disable = () =>
    start(async () => {
      setMessage(null);
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await removePushSubscription(sub.endpoint);
        await sub.unsubscribe().catch(() => {});
        setCount((c) => Math.max(0, c - 1));
      }
      setStatus("off");
      setMessage({ ok: true, text: "Notifications désactivées sur cet appareil." });
    });

  const test = () =>
    start(async () => {
      const res = await sendTestPush();
      setMessage({ ok: res.ok, text: res.message });
    });

  const on = status === "on";

  return (
    <section
      aria-labelledby="h-notif"
      className={`mb-6 border p-5 md:p-6 ${on ? "border-forest-line bg-forest-soft" : "border-forest bg-forest text-white"}`}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="max-w-xl">
          <h2 id="h-notif" className="text-base font-semibold">
            {on ? "Notifications de commande activées sur cet appareil" : "Recevoir une notification à chaque commande"}
          </h2>
          <p className={`mt-1 text-sm ${on ? "text-fg/70" : "text-white/80"}`}>
            {status === "checking" && "Vérification…"}
            {status === "off" &&
              "Activez-les sur votre téléphone : une alerte s’affiche dès qu’un client commande ou écrit, même site fermé."}
            {status === "on" &&
              `Vous êtes prévenu dès qu’un client commande ou écrit. ${count} appareil${count > 1 ? "s" : ""} enregistré${count > 1 ? "s" : ""}.`}
            {status === "denied" &&
              "Les notifications sont bloquées pour ce site. Autorisez-les dans les réglages du navigateur (cadenas à côté de l’adresse → Notifications), puis rechargez la page."}
            {status === "ios-install" &&
              "Sur iPhone : touchez Partager puis « Sur l’écran d’accueil », ouvrez « LACHOR Admin » depuis l’écran d’accueil, connectez-vous et revenez ici."}
            {status === "unsupported" &&
              "Ce navigateur ne prend pas en charge les notifications. Sur Android, utilisez Chrome ; sur iPhone, ajoutez d’abord le site à l’écran d’accueil."}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {status === "off" && (
            <button type="button" onClick={enable} disabled={pending} className="btn btn-white">
              {pending ? "Activation…" : "Activer les notifications"}
            </button>
          )}
          {on && (
            <>
              <button type="button" onClick={test} disabled={pending} className="btn btn-primary">
                {pending ? "Envoi…" : "Envoyer un test"}
              </button>
              <button type="button" onClick={disable} disabled={pending} className="btn btn-ghost">
                Désactiver
              </button>
            </>
          )}
        </div>
      </div>
      {message && (
        <p role="status" className={`mt-3 text-sm ${message.ok ? (on ? "text-forest" : "text-white") : on ? "text-danger" : "text-white underline"}`}>
          {message.text}
        </p>
      )}
    </section>
  );
}
