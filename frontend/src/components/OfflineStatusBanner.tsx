"use client";

import { useEffect, useState, useCallback } from "react";
import { WifiOff, RefreshCw } from "lucide-react";
import {
  flushOfflineQueue,
  getPendingQueueCount,
} from "@/lib/offlineQueue";

export default function OfflineStatusBanner() {
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  const refreshCount = useCallback(async () => {
    try {
      const count = await getPendingQueueCount();
      setPendingCount(count);
    } catch {
      // IndexedDB may be unavailable in restricted contexts
    }
  }, []);

  const syncNow = useCallback(async () => {
    if (!navigator.onLine) return;
    setIsSyncing(true);
    try {
      await flushOfflineQueue();
      await refreshCount();
    } finally {
      setIsSyncing(false);
    }
  }, [refreshCount]);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    refreshCount();

    const handleOnline = () => {
      setIsOnline(true);
      syncNow();
    };
    const handleOffline = () => {
      setIsOnline(false);
      refreshCount();
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [refreshCount, syncNow]);

  if (isOnline && pendingCount === 0 && !isSyncing) {
    return null;
  }

  return (
    <div
      role="status"
      className="w-full bg-[#0F2922] text-white px-4 py-2 text-xs sm:text-sm flex items-center justify-center gap-3"
    >
      {!isOnline ? (
        <>
          <WifiOff className="w-4 h-4 text-amber-300 shrink-0" />
          <span>
            You are offline.
            {pendingCount > 0
              ? ` ${pendingCount} queued reading(s) will sync automatically when online.`
              : " Cached forecasts remain available."}
          </span>
        </>
      ) : (
        <>
          <RefreshCw
            className={`w-4 h-4 text-emerald-300 shrink-0 ${
              isSyncing ? "animate-spin" : ""
            }`}
          />
          <span>
            {isSyncing
              ? "Syncing offline readings..."
              : `${pendingCount} offline reading(s) pending sync.`}
          </span>
          {!isSyncing && pendingCount > 0 && (
            <button
              type="button"
              onClick={syncNow}
              className="underline font-medium hover:text-emerald-200"
            >
              Sync now
            </button>
          )}
        </>
      )}
    </div>
  );
}
