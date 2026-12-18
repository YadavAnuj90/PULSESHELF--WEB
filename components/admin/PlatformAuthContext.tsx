"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { adminApiFetch, AdminApiError } from "../../lib/admin-api";
import type {
  PlatformSessionSummary,
  PlatformUserProfile,
} from "../../lib/permissions";

export interface PendingAdminChallenge {
  challengeToken: string;
  email: string;
  enrollRequired: boolean;
}

interface PlatformAuthContextValue {
  operator: PlatformUserProfile | null;
  session: PlatformSessionSummary | null;
  loading: boolean;
  pendingChallenge: PendingAdminChallenge | null;
  setPendingChallenge: (challenge: PendingAdminChallenge | null) => void;
  refreshMe: () => Promise<PlatformUserProfile | null>;
  logout: () => Promise<void>;
}

const PlatformAuthContext = createContext<PlatformAuthContextValue | null>(null);

export function PlatformAuthProvider({ children }: { children: React.ReactNode }) {
  const [operator, setOperator] = useState<PlatformUserProfile | null>(null);
  const [session, setSession] = useState<PlatformSessionSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [pendingChallenge, setPendingChallenge] =
    useState<PendingAdminChallenge | null>(null);

  const refreshMe = useCallback(async (): Promise<PlatformUserProfile | null> => {
    try {
      const res = await adminApiFetch<{
        ok: boolean;
        user: PlatformUserProfile;
        session: PlatformSessionSummary;
      }>("/api/platform/auth/me", { redirectOnUnauthorized: false });
      setOperator(res.user);
      setSession(res.session);
      setLoading(false);
      return res.user;
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        setOperator(null);
        setSession(null);
      }
      setLoading(false);
      return null;
    }
  }, []);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  const logout = useCallback(async () => {
    try {
      await adminApiFetch("/api/platform/auth/logout", {
        method: "POST",
        redirectOnUnauthorized: false,
      });
    } finally {
      setOperator(null);
      setSession(null);
      setPendingChallenge(null);
      if (typeof window !== "undefined") {
        window.location.assign("/admin/login");
      }
    }
  }, []);

  return (
    <PlatformAuthContext.Provider
      value={{
        operator,
        session,
        loading,
        pendingChallenge,
        setPendingChallenge,
        refreshMe,
        logout,
      }}
    >
      {children}
    </PlatformAuthContext.Provider>
  );
}

export function usePlatformAuth(): PlatformAuthContextValue {
  const ctx = useContext(PlatformAuthContext);
  if (!ctx) {
    throw new Error("usePlatformAuth must be used inside PlatformAuthProvider");
  }
  return ctx;
}
