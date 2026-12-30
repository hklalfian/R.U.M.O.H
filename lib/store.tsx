"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { seedState, type AppState } from "./seed";
import { todayISO } from "./date";
import type { AvailabilityReport, Inquiry, Property } from "./types";

const STORAGE_KEY = "rumoh.state.v1";

function readStored(): AppState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || !Array.isArray(parsed.properties) || parsed.properties.length === 0) return null;
    return {
      properties: parsed.properties as Property[],
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
    };
  } catch {
    return null;
  }
}

export function newId(prefix: string): string {
  const rand = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
  return `${prefix}-${rand.slice(0, 8)}`;
}

interface StoreValue {
  state: AppState;
  hydrated: boolean;
  updateProperty: (id: string, updater: (property: Property) => Property) => void;
  addProperty: (property: Property) => void;
  removeProperty: (id: string) => void;
  addInquiry: (inquiry: Inquiry) => void;
  addReport: (report: AvailabilityReport) => void;
  resolveReport: (id: string) => void;
  resetDemo: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => seedState());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = readStored();
    if (stored) setState(stored);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Private mode or storage quota: the prototype keeps working in memory.
    }
  }, [state, hydrated]);

  const updateProperty = useCallback((id: string, updater: (property: Property) => Property) => {
    setState((prev) => ({
      ...prev,
      properties: prev.properties.map((p) => (p.id === id ? updater(p) : p)),
    }));
  }, []);

  const addProperty = useCallback((property: Property) => {
    setState((prev) => ({ ...prev, properties: [property, ...prev.properties] }));
  }, []);

  const removeProperty = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      properties: prev.properties.filter((p) => p.id !== id),
      inquiries: prev.inquiries.filter((i) => i.propertyId !== id),
      reports: prev.reports.filter((r) => r.propertyId !== id),
    }));
  }, []);

  const addInquiry = useCallback((inquiry: Inquiry) => {
    setState((prev) => ({ ...prev, inquiries: [inquiry, ...prev.inquiries] }));
  }, []);

  const addReport = useCallback((report: AvailabilityReport) => {
    setState((prev) => ({ ...prev, reports: [report, ...prev.reports] }));
  }, []);

  const resolveReport = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) => (r.id === id ? { ...r, resolved: true } : r)),
    }));
  }, []);

  const resetDemo = useCallback(() => {
    setState(seedState());
  }, []);

  const value = useMemo<StoreValue>(
    () => ({
      state,
      hydrated,
      updateProperty,
      addProperty,
      removeProperty,
      addInquiry,
      addReport,
      resolveReport,
      resetDemo,
    }),
    [state, hydrated, updateProperty, addProperty, removeProperty, addInquiry, addReport, resolveReport, resetDemo],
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
