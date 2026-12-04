import { useEffect, useState } from "react";
import { currentUserRequest, googleSignInRequest, loginRequest, registerRequest } from "../services/api";
import { AuthContext } from "./AuthContextStore";
import SaveRecoveryCode from "../components/SaveRecoveryCode";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [newRecoveryCode, setNewRecoveryCode] = useState(null);
  const [checkingSession, setCheckingSession] = useState(
    () => Boolean(sessionStorage.getItem("bb_token") || localStorage.getItem("bb_token"))
  );

  useEffect(() => {
    localStorage.removeItem("bb_mock_users");
    localStorage.removeItem("bb_user");
    if (!sessionStorage.getItem("bb_token") && !localStorage.getItem("bb_token")) return;

    let active = true;
    currentUserRequest()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch(() => {
        sessionStorage.removeItem("bb_token");
        localStorage.removeItem("bb_token");
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function saveSession({ token, user }, remember = false) {
    sessionStorage.removeItem("bb_token");
    localStorage.removeItem("bb_token");
    (remember ? localStorage : sessionStorage).setItem("bb_token", token);
    setUser(user);
    setCheckingSession(false);
    try { setUser(await currentUserRequest()); } catch { /* The profile can be refreshed later. */ }
  }

  async function login(credentials) {
    await saveSession(await loginRequest(credentials), credentials.remember);
  }

  async function register(details) {
    return registerRequest(details);
  }

  async function googleSignIn(credential, role, remember = false) {
    const session = await googleSignInRequest(credential, role, remember);
    if (session.recoveryCode) setNewRecoveryCode(session.recoveryCode);
    await saveSession(session, remember);
  }

  function logout() {
    setNewRecoveryCode(null);
    sessionStorage.removeItem("bb_token");
    localStorage.removeItem("bb_token");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, checkingSession, login, register, googleSignIn, logout, refreshUser: async () => setUser(await currentUserRequest()) }}>
      {checkingSession ? (
        <div className="flex min-h-screen items-center justify-center text-gray-500">
          Checking session...
        </div>
      ) : <>
        <div inert={Boolean(newRecoveryCode)}>{children}</div>
        {newRecoveryCode && <SaveRecoveryCode code={newRecoveryCode} onContinue={() => setNewRecoveryCode(null)} />}
      </>}
    </AuthContext.Provider>
  );
}
