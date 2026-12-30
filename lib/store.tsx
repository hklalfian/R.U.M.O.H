"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { todayISO } from "./date";
import type { AppState } from "./seed";
import type { AvailabilityReport, Inquiry, Property } from "./types";

const EMPTY_STATE: AppState = { properties: [], inquiries: [], reports: [] };
const OWNER_KEY_STORAGE = "rumoh.owner.key";

export function newId(prefix: string): string {
  const rand = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
  return `${prefix}-${rand.slice(0, 8)}`;
}

interface StoreValue {
  state: AppState;
  hydrated: boolean;
  loadError: string | null;
  needsOwnerKey: boolean;
  setOwnerKey: (key: string) => void;
  updateProperty: (id: string, updater: (property: Property) => Property) => void;
  addProperty: (property: Property) => void;
  removeProperty: (id: string) => void;
  addInquiry: (inquiry: Inquiry) => void;
  addReport: (report: AvailabilityReport) => void;
  resolveReport: (id: string) => void;
  resetDemo: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

function isOwnerPath(pathname: string | null): boolean {
  return pathname === "/pemilik" || (pathname?.startsWith("/pemilik/") ?? false);
}

function errorFromPayload(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object" || !("error" in data)) return fallback;
  const message = data.error;
  return typeof message === "string" && message.length > 0 ? message : fallback;
}

function hasProperties(data: unknown): data is AppState {
  return Boolean(data && typeof data === "object" && "properties" in data && Array.isArray(data.properties));
}

function isOkPayload(data: unknown): boolean {
  return Boolean(data && typeof data === "object" && "ok" in data && data.ok === true);
}

function needsKeyFromPayload(data: unknown): boolean {
  return Boolean(data && typeof data === "object" && "needKey" in data && data.needKey === true);
}

function readOwnerKey(): string {
  try {
    return window.localStorage.getItem(OWNER_KEY_STORAGE) ?? "";
  } catch {
    return "";
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isOwner = isOwnerPath(pathname);
  const ownerRef = useRef(isOwner);
  const stateRef = useRef<AppState>(EMPTY_STATE);
  const keyRef = useRef("");
  const [state, setState] = useState<AppState>(EMPTY_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [needsOwnerKey, setNeedsOwnerKey] = useState(false);

  useEffect(() => {
    ownerRef.current = isOwner;
  }, [isOwner]);

  useEffect(() => {
    keyRef.current = readOwnerKey();
  }, []);

  const load = useCallback(async (owner: boolean) => {
    try {
      const headers: Record<string, string> = {};
      if (keyRef.current) headers["x-rumoh-key"] = keyRef.current;
      const res = await fetch(owner ? "/api/owner/state" : "/api/state", { cache: "no-store", headers });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        if (owner && res.status === 401 && needsKeyFromPayload(data)) {
          setNeedsOwnerKey(true);
          setLoadError(null);
          setHydrated(true);
          return;
        }
        throw new Error(errorFromPayload(data, "Gagal memuat data."));
      }
      if (!hasProperties(data)) throw new Error("Gagal memuat data.");
      const incoming = data;
      const next: AppState = {
        properties: incoming.properties,
        inquiries: Array.isArray(incoming.inquiries) ? incoming.inquiries : [],
        reports: Array.isArray(incoming.reports) ? incoming.reports : [],
      };
      setNeedsOwnerKey(false);
      stateRef.current = next;
      setState(next);
      setLoadError(null);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Gagal memuat data.");
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    setHydrated(false);
    void load(isOwner);
  }, [isOwner, load]);

  const setOwnerKey = useCallback(
    (key: string) => {
      keyRef.current = key;
      try {
        window.localStorage.setItem(OWNER_KEY_STORAGE, key);
      } catch {
        // Private mode: the key still lives in memory for this tab.
      }
      setHydrated(false);
      void load(true);
    },
    [load],
  );

  const post = useCallback(
    async (body: Record<string, unknown>) => {
      try {
        const headers: Record<string, string> = { "content-type": "application/json" };
        if (keyRef.current) headers["x-rumoh-key"] = keyRef.current;
        const res = await fetch("/api/actions", {
          method: "POST",
          headers,
          body: JSON.stringify(body),
        });
        const data: unknown = await res.json().catch(() => null);
        if (res.status === 401 && needsKeyFromPayload(data)) {
          setNeedsOwnerKey(true);
          return;
        }
        if (!res.ok || !isOkPayload(data)) {
          throw new Error(errorFromPayload(data, "Gagal menyimpan perubahan."));
        }
        setLoadError(null);
        await load(ownerRef.current);
      } catch (error) {
        setLoadError(error instanceof Error ? error.message : "Gagal menyimpan perubahan.");
        await load(ownerRef.current);
      }
    },
    [load],
  );

  const updateProperty = useCallback(
    (id: string, updater: (property: Property) => Property) => {
      const prev = stateRef.current;
      const target = prev.properties.find((p) => p.id === id);
      if (!target) return;
      const nextProp = updater(target);
      const next: AppState = { ...prev, properties: prev.properties.map((p) => (p.id === id ? nextProp : p)) };
      stateRef.current = next;
      setState(next);
      void post({ action: "updateProperty", property: nextProp });
    },
    [post],
  );

  const addProperty = useCallback(
    (property: Property) => {
      const prev = stateRef.current;
      const next: AppState = { ...prev, properties: [property, ...prev.properties] };
      stateRef.current = next;
      setState(next);
      void post({ action: "addProperty", property });
    },
    [post],
  );

  const removeProperty = useCallback(
    (id: string) => {
      const prev = stateRef.current;
      const next: AppState = {
        ...prev,
        properties: prev.properties.filter((p) => p.id !== id),
        inquiries: prev.inquiries.filter((i) => i.propertyId !== id),
        reports: prev.reports.filter((r) => r.propertyId !== id),
      };
      stateRef.current = next;
      setState(next);
      void post({ action: "removeProperty", id });
    },
    [post],
  );

  const addInquiry = useCallback(
    (inquiry: Inquiry) => {
      const prev = stateRef.current;
      const next: AppState = { ...prev, inquiries: [inquiry, ...prev.inquiries] };
      stateRef.current = next;
      setState(next);
      void post({ action: "addInquiry", inquiry });
    },
    [post],
  );

  const addReport = useCallback(
    (report: AvailabilityReport) => {
      const prev = stateRef.current;
      const next: AppState = { ...prev, reports: [report, ...prev.reports] };
      stateRef.current = next;
      setState(next);
      void post({ action: "addReport", report });
    },
    [post],
  );

  const resolveReport = useCallback(
    (id: string) => {
      const prev = stateRef.current;
      const next: AppState = { ...prev, reports: prev.reports.map((r) => (r.id === id ? { ...r, resolved: true } : r)) };
      stateRef.current = next;
      setState(next);
      void post({ action: "resolveReport", id });
    },
    [post],
  );

  const resetDemo = useCallback(() => {
    void post({ action: "reset" });
  }, [post]);

  const value = useMemo<StoreValue>(
    () => ({
      state,
      hydrated,
      loadError,
      needsOwnerKey,
      setOwnerKey,
      updateProperty,
      addProperty,
      removeProperty,
      addInquiry,
      addReport,
      resolveReport,
      resetDemo,
    }),
    [state, hydrated, loadError, needsOwnerKey, setOwnerKey, updateProperty, addProperty, removeProperty, addInquiry, addReport, resolveReport, resetDemo],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

/** A fresh empty listing owned by the signed-in profile. */
export function blankProperty(id: string, slug: string, owner: { name: string; phone: string }): Property {
  return {
    id,
    slug,
    name: "",
    type: "kos",
    ownerName: owner.name,
    ownerPhone: owner.phone,
    ownerVerified: false,
    gampong: "",
    district: "",
    city: "",
    address: "",
    lat: 5.55,
    lng: 95.32,
    genderPolicy: "putri",
    syariahFlags: [],
    facilities: [],
    rules: [],
    description: "",
    confirmedAt: todayISO(),
    units: [],
    occupancies: [],
  };
}
