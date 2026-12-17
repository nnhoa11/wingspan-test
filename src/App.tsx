import React, { useEffect, useRef, useState } from 'react';
import { Wingspan } from "@wingspan/embedded-sdk"; // @wingspan/embedded-sdk@2.0.0-rc.3
import './App.css';

const baseUrl = "https://staging-embedded-v3.wingspan.app"; // production: https://embedded-v3.wingspan.app

// Our own server (server/index.mjs) mints the session; CRA's dev proxy forwards /api to it.
const getToken = async (): Promise<string> => {
  const r = await fetch("/api/wingspan-session", { method: "POST" });
  if (!r.ok) throw new Error(`Session request failed: ${r.status} ${r.statusText}`);
  const { token } = await r.json();
  if (!token) throw new Error("Session response did not include a token");
  console.log(token)
  return token as string;
};

function App() {
  const [token, setToken] = useState<string>("");
  const [error, setError] = useState<string>("");
  const containerRef = useRef<HTMLDivElement>(null);

  // Fetch the session token once.
  useEffect(() => {
    getToken()
      .then(setToken)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  // Wingspan.init throws without a token, so wait until we have one.
  useEffect(() => {
    if (!token || !containerRef.current) return;
    const wingspan = Wingspan.init({ baseUrl, token });
    const clientSetup = wingspan.createOnboarding({
      modules: [{ type: "create_account", accountType: "payer", country: "US" }],
    });
    clientSetup.mount(containerRef.current);
    return () => clientSetup.destroy();
  }, [token]);

  return (
    <div className="App">
      <header className="App-header">
        {error && <p>{error}</p>}
        <div id="wingspan" ref={containerRef}></div>
      </header>
    </div>
  );
}

export default App;
