"use client";

import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from "firebase/auth";
import { createContext, useContext, useEffect, useState } from "react";
import { auth, googleProvider } from "@/lib/firebase";
import {
  DEFAULT_SETTINGS,
  saveLanguage,
  subscribeAccounts,
  subscribeBanks,
  subscribeNotifications,
  subscribeSettings,
} from "@/lib/data";
import { useT } from "@/lib/i18n";
import { LanguageSwitch } from "./LanguageSwitch";
import type { Account, AppNotification, Bank, NotificationSettings } from "@/lib/types";

interface AppState {
  user: User;
  banks: Bank[];
  accounts: Account[];
  notifications: AppNotification[];
  settings: NotificationSettings;
  /** true once banks, accounts and notifications have each loaded at least once */
  loaded: boolean;
  loading: boolean;
  error: string | null;
}

const AppContext = createContext<AppState | null>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [settings, setSettings] = useState<NotificationSettings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState({ banks: false, accounts: false, notifications: false });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  useEffect(() => {
    if (!user) return;
    const onError = (e: Error) => setError(e.message);
    const unsubBanks = subscribeBanks(user.uid, (b) => {
      setBanks(b);
      setLoaded((l) => ({ ...l, banks: true }));
    }, onError);
    const unsubAccounts = subscribeAccounts(user.uid, (a) => {
      setAccounts(a);
      setLoaded((l) => ({ ...l, accounts: true }));
    }, onError);
    const unsubNotes = subscribeNotifications(user.uid, (n) => {
      setNotifications(n);
      setLoaded((l) => ({ ...l, notifications: true }));
    }, onError);
    const unsubSettings = subscribeSettings(user.uid, setSettings, onError);
    return () => {
      unsubBanks();
      unsubAccounts();
      unsubNotes();
      unsubSettings();
      setSettings(DEFAULT_SETTINGS);
      setBanks([]);
      setAccounts([]);
      setNotifications([]);
      setLoaded({ banks: false, accounts: false, notifications: false });
    };
  }, [user]);

  // Remember the language in Firestore so the daily summary uses it too.
  const { lang, t } = useT();
  useEffect(() => {
    if (user) saveLanguage(user.uid, lang).catch((e) => console.error("Saving language failed", e));
  }, [user, lang]);

  if (user === undefined) {
    return <p className="p-8 text-center text-slate-500">{t("loading")}</p>;
  }

  if (!user) return <SignIn />;

  return (
    <AppContext.Provider
      value={{
        user,
        banks,
        accounts,
        notifications,
        settings,
        loaded: loaded.banks && loaded.accounts && loaded.notifications,
        loading: !loaded.banks || !loaded.accounts,
        error,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

function SignIn() {
  const [error, setError] = useState<string | null>(null);
  const { t } = useT();
  return (
    <div className="flex flex-1 items-center justify-center p-8">
      <div className="relative w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <LanguageSwitch className="absolute right-3 top-3" />
        <h1 className="mb-2 text-2xl font-semibold">My Banking</h1>
        <p className="mb-6 text-slate-500">{t("signInSubtitle")}</p>
        <button
          className="btn-primary w-full"
          onClick={() =>
            signInWithPopup(auth, googleProvider).catch((e) => {
              // Installed apps on some phones block popups: use a full-page redirect instead.
              if (
                e.code === "auth/popup-blocked" ||
                e.code === "auth/operation-not-supported-in-this-environment"
              ) {
                return signInWithRedirect(auth, googleProvider);
              }
              if (e.code !== "auth/popup-closed-by-user") setError(e.message);
            })
          }
        >
          {t("signInGoogle")}
        </button>
        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      </div>
    </div>
  );
}

export function signOutUser() {
  return signOut(auth);
}
