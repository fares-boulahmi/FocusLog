import { GoogleLogin } from "@react-oauth/google";
import { useState } from "react";
import { Navigate } from "react-router-dom";
import { errMsg } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Login() {
  const { user, loginWithGoogle } = useAuth();
  const [error, setError] = useState("");
  if (user) return <Navigate to="/" replace />;
  const signIn = ({ credential }) =>
    loginWithGoogle(credential).catch((err) => setError(errMsg(err)));

  return (
    <div className="bg-background text-on-background min-h-screen flex items-center justify-center p-space-md relative overflow-hidden">
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center overflow-hidden">
        <div className="w-[520px] h-[520px] rounded-full bg-primary-container/10 blur-[120px]"></div>
      </div>
      <main className="relative z-10 w-full max-w-[400px]">
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-space-xl shadow-2xl">
          <div className="flex flex-col items-center text-center mb-space-xl">
            <div className="w-14 h-14 rounded-xl bg-primary-container/15 border border-primary/25 flex items-center justify-center mb-space-md text-primary">
              <span
                className="material-symbols-outlined text-[28px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                timer
              </span>
            </div>
            <h1 className="font-headline-md text-headline-md text-on-surface tracking-tight">
              Time Tracker
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant mt-1">
              Personal workspace
            </p>
          </div>

          <div className="flex flex-col items-center gap-3">
            <GoogleLogin
              theme="filled_black"
              shape="pill"
              onSuccess={signIn}
              onError={() => setError("Google sign-in failed")}
            />
            {error && (
              <p role="alert" className="font-body-sm text-body-sm text-error">
                {error}
              </p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
