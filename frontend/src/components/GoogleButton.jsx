import { useEffect, useRef, useState } from "react";
import { googleClientIdRequest } from "../services/api";

const SCRIPT_URL = "https://accounts.google.com/gsi/client";

export default function GoogleButton({ onCredential, showDivider = true, showUnavailable = false, maxWidth = 380 }) {
  const buttonRef = useRef(null);
  const callbackRef = useRef(onCredential);
  const [clientId, setClientId] = useState(null);
  const [configChecked, setConfigChecked] = useState(false);

  useEffect(() => {
    callbackRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    let active = true;
    googleClientIdRequest()
      .then((id) => {
        if (active) setClientId(id);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setConfigChecked(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!clientId) return;
    let active = true;
    let script = document.querySelector(`script[src="${SCRIPT_URL}"]`);

    function renderButton() {
      if (!active || !window.google?.accounts?.id || !buttonRef.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => callbackRef.current(response.credential),
      });
      buttonRef.current.replaceChildren();
      window.google.accounts.id.renderButton(buttonRef.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "continue_with",
        width: Math.min(Math.max(buttonRef.current.clientWidth, 240), maxWidth),
      });
    }

    if (!script) {
      script = document.createElement("script");
      script.src = SCRIPT_URL;
      script.async = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", renderButton);
    renderButton();

    return () => {
      active = false;
      script.removeEventListener("load", renderButton);
    };
  }, [clientId, maxWidth]);

  if (!clientId && !showUnavailable) return null;
  return (
    <>
      {showDivider && <p className="my-4 text-center text-sm text-gray-500">or</p>}
      {clientId ? <div ref={buttonRef} className="flex w-full justify-center" /> : <button type="button" disabled className="flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-500" aria-label="Continue with Google is currently unavailable"><span className="text-lg font-bold" aria-hidden="true">G</span>Continue with Google</button>}
      {showUnavailable && configChecked && !clientId && <p role="status" className="mt-2 text-center text-xs text-slate-500">Google sign-in is currently unavailable. You can log in with a username or email, or create an account.</p>}
    </>
  );
}
