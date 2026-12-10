import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, getToken, setToken } from "../lib/api";
import { connectWallet, shortAddr } from "../lib/ethers";
import { useToast } from "./ToastContext";

const AUTH_KEY = "lc_auth";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const toast = useToast();
  const [user, setUser] = useState(null);
  const [address, setAddress] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [ready, setReady] = useState(false);

  const clearSession = useCallback(() => {
    setToken(null);
    localStorage.removeItem(AUTH_KEY);
    setUser(null);
    setAddress(null);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    toast.info("Signed out", "Your wallet session has been cleared.");
  }, [clearSession, toast]);

  /** On load, restore the session from the stored token. */
  useEffect(() => {
    (async () => {
      if (!getToken()) {
        setReady(true);
        return;
      }
      try {
        const { user } = await api.get("/api/auth/me");
        if (window.ethereum?.request) {
          const accounts = await window.ethereum.request({ method: "eth_accounts" });
          if (accounts?.length && accounts[0].toLowerCase() !== user.wallet.toLowerCase()) {
            clearSession();
            setReady(true);
            return;
          }
        }
        setUser(user);
        setAddress(user.wallet);
      } catch {
        setToken(null);
      }
      setReady(true);
    })();
  }, []);

  /** React when the user switches account or network inside MetaMask. */
  useEffect(() => {
    if (!window.ethereum?.on) return;

    const handleAccountsChanged = (accounts) => {
      const next = accounts && accounts[0] ? accounts[0].toLowerCase() : null;
      // Disconnected, or a different account was selected: end the session so
      // the user can sign in as the new account.
      if (!next || (address && next !== address)) {
        if (address) {
          toast.info("Wallet changed", "Session cleared. Connect again to sign in with the selected account.");
        }
        clearSession();
      }
    };
    const handleChainChanged = () => window.location.reload();

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);
    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, [address, clearSession, toast]);

  /** Connect MetaMask and perform the full wallet login. */
  const connect = useCallback(async () => {
    setConnecting(true);
    try {
      const { signer, address: wallet } = await connectWallet();
      const { message } = await api.post("/api/auth/nonce", { wallet });
      const signature = await signer.signMessage(message);
      const { token, user } = await api.post("/api/auth/verify", { wallet, signature });
      setToken(token);
      localStorage.setItem(AUTH_KEY, JSON.stringify({ wallet }));
      setUser(user);
      setAddress(user.wallet);
      toast.success(
        "Wallet connected",
        user.role === "government"
          ? `Signed in as Government (${shortAddr(user.wallet)}).`
          : `Signed in with ${shortAddr(user.wallet)}.`
      );
      return user;
    } finally {
      setConnecting(false);
    }
  }, [toast]);

  const refresh = useCallback(async () => {
    const { user } = await api.get("/api/auth/me");
    setUser(user);
    setAddress(user.wallet);
    return user;
  }, []);

  const value = {
    user,
    address,
    connecting,
    ready,
    connect,
    logout,
    refresh,
    isAuthenticated: !!user,
    isGovernment: user?.role === "government",
    kycApproved: user?.kycStatus === "approved",
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
