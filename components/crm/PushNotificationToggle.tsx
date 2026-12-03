"use client";

import { useEffect, useState } from "react";
import { subscribePushAction, unsubscribePushAction } from "@/lib/actions/push-actions";

type Status = "checking" | "unsupported" | "enabled" | "disabled" | "denied";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

export default function PushNotificationToggle() {
  const [status, setStatus] = useState<Status>("checking");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function check() {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        setStatus("unsupported");
        return;
      }
      try {
        const reg = await navigator.serviceWorker.register("/sw.js");
        const sub = await reg.pushManager.getSubscription();
        setStatus(sub ? "enabled" : "disabled");
      } catch {
        setStatus("unsupported");
      }
    }
    check();
  }, []);

  async function enable() {
    setBusy(true);
    setError(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus("denied");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!publicKey) {
        setError("Push isn't configured on the server yet.");
        return;
      }
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
      });
      await subscribePushAction(sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } });
      setStatus("enabled");
    } catch {
      setError("Couldn't enable notifications on this device.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setError(null);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await unsubscribePushAction(sub.endpoint);
        await sub.unsubscribe();
      }
      setStatus("disabled");
    } catch {
      setError("Couldn't disable notifications.");
    } finally {
      setBusy(false);
    }
  }

  if (status === "checking") {
    return <p className="text-sm" style={{ color: "var(--crm-text-faint)" }}>Checking this device…</p>;
  }

  if (status === "unsupported") {
    return (
      <p className="text-sm" style={{ color: "var(--crm-text-faint)" }}>
        Not supported in this browser. On iPhone, add the CRM to your Home Screen first (Share → Add to Home
        Screen), then open it from there and try again.
      </p>
    );
  }

  if (status === "denied") {
    return (
      <p className="text-sm" style={{ color: "var(--crm-amber)" }}>
        Notifications are blocked for this app. Enable them in your phone/browser settings, then reload this page.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-sm" style={{ color: "var(--crm-text-dim)" }}>
        {status === "enabled"
          ? "Push notifications are on for this device."
          : "Get notified on this device for new tasks, bookings, payments and more."}
      </p>
      <button
        onClick={status === "enabled" ? disable : enable}
        disabled={busy}
        className={`crm-btn ${status === "enabled" ? "crm-btn-ghost" : "crm-btn-primary"}`}
      >
        {busy ? "Working…" : status === "enabled" ? "Disable on This Device" : "Enable on This Device"}
      </button>
      {error && (
        <p className="text-xs" style={{ color: "var(--crm-red)" }}>
          {error}
        </p>
      )}
    </div>
  );
}
