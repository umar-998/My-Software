import { FormEvent, useCallback, useEffect, useState } from "react";
import { Activity, ArrowRight, Building2, CheckCircle2, CircleUserRound, CreditCard, LayoutDashboard, LogOut, Package, Plus, ShieldCheck, Users } from "lucide-react";

type User = { id: number; email: string; full_name: string };
type TokenResponse = { access_token: string; token_type: string; expires_in: number; user: User };
type Business = { id: number; name: string; business_type: string; role: string };
type AuthMode = "login" | "signup";

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.PROD ? "" : "http://127.0.0.1:8000")).replace(/\/$/, "");

async function api<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const responseText = await response.text();
  let payload: { detail?: unknown } = {};
  try {
    payload = responseText ? JSON.parse(responseText) as { detail?: unknown } : {};
  } catch {
    // A non-JSON response usually means the request failed before reaching the API handler.
  }
  if (!response.ok) {
    const detail = payload.detail;
    const fallback = `Server returned HTTP ${response.status}. Please try again.`;
    throw new Error(typeof detail === "string" ? detail : fallback);
  }
  if (!responseText) return {} as T;
  try {
    return JSON.parse(responseText) as T;
  } catch {
    throw new Error("The server returned an unreadable response. Please try again.");
  }
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("my-software-access-token") || "");
  const [user, setUser] = useState<User | null>(null);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState("general");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadWorkspace = useCallback(async (accessToken: string) => {
    const [me, list] = await Promise.all([
      api<User>("/api/v1/auth/me", {}, accessToken),
      api<Business[]>("/api/v1/businesses", {}, accessToken),
    ]);
    setUser(me);
    setBusinesses(list);
  }, []);

  useEffect(() => {
    if (!token) return;
    loadWorkspace(token).catch(() => {
      localStorage.removeItem("my-software-access-token");
      setToken("");
      setUser(null);
      setError("Your session expired. Please sign in again.");
    });
  }, [token, loadWorkspace]);

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      if (mode === "signup") {
        await api<User>("/api/v1/auth/signup", { method: "POST", body: JSON.stringify({ email, full_name: fullName, password }) });
      }
      const result = await api<TokenResponse>("/api/v1/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
      localStorage.setItem("my-software-access-token", result.access_token);
      setToken(result.access_token);
      setUser(result.user);
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally { setBusy(false); }
  }

  async function createBusiness(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const created = await api<Business>("/api/v1/businesses", { method: "POST", body: JSON.stringify({ name: businessName, business_type: businessType }) }, token);
      setBusinesses(current => [...current, created]);
      setBusinessName("");
      setMessage("Workspace created successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create workspace.");
    } finally { setBusy(false); }
  }

  function logout() {
    localStorage.removeItem("my-software-access-token");
    setToken(""); setUser(null); setBusinesses([]); setError(""); setMessage("");
  }

  if (!token || !user) {
    return <main className="auth-shell">
      <section className="auth-brand-panel">
        <div className="brand"><span className="brand-mark">M</span><span>My-Software<small>BUSINESS MANAGEMENT PLATFORM</small></span></div>
        <div className="auth-pitch"><span className="pill"><ShieldCheck size={14}/> WORKSPACE PLATFORM</span><h1>One place to manage <em>your business.</em></h1><p>Organize your workspaces and bring your day-to-day business operations together.</p><div className="feature-line"><span><Building2 size={17}/></span> Multiple business workspaces</div><div className="feature-line"><span><ShieldCheck size={17}/></span> Secure account sign-in</div><div className="feature-line"><span><Activity size={17}/></span> A foundation built to grow</div></div>
        <div className="brand-foot">MY-SOFTWARE · WORKSPACE EDITION</div>
      </section>
      <section className="auth-form-panel"><div className="auth-card"><div className="mobile-brand"><span className="brand-mark">M</span> My-Software</div><span className="eyebrow">GET STARTED</span><h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2><p className="muted">{mode === "login" ? "Sign in to open your business workspace." : "Create an account to set up your first workspace."}</p>
        <div className="auth-tabs"><button className={mode === "login" ? "selected" : ""} onClick={() => { setMode("login"); setError(""); }}>Sign in</button><button className={mode === "signup" ? "selected" : ""} onClick={() => { setMode("signup"); setError(""); }}>Create account</button></div>
        <form onSubmit={handleAuth} className="form-stack">
          {mode === "signup" && <label>Full name<input value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your full name" minLength={2} maxLength={120} required /></label>}
          <label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required /></label>
          <label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder={mode === "signup" ? "At least 10 characters" : "Your password"} minLength={mode === "signup" ? 10 : 1} maxLength={128} autoComplete={mode === "signup" ? "new-password" : "current-password"} required /></label>
          {error && <div className="alert error">{error}</div>}
          <button className="primary full" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"} <ArrowRight size={16}/></button>
        </form>
        <p className="api-note">API: {API_BASE}</p>
      </div></section>
    </main>;
  }

  return <div className="app-shell"><aside className="app-sidebar"><div className="brand"><span className="brand-mark">M</span><span>My-Software<small>BUSINESS SUITE</small></span></div><div className="side-caption">YOUR ACCOUNT</div><div className="profile-chip"><CircleUserRound size={18}/><span>{user.full_name}<small>{user.email}</small></span></div><div className="side-caption">WORKSPACE</div><a className="side-link active" href="#overview"><LayoutDashboard size={17}/> Overview</a><a className="side-link" href="#workspaces"><Building2 size={17}/> My workspaces</a><div className="side-bottom"><button onClick={logout}><LogOut size={16}/> Sign out</button></div></aside>
    <main className="app-main"><header className="app-topbar"><span>My account　/　<b>Overview</b></span><span className="online-dot">Account connected</span></header><section className="app-content"><div className="welcome-row"><div><span className="eyebrow">ACCOUNT OVERVIEW</span><h1>Welcome, {user.full_name.split(" ")[0]}</h1><p className="muted">Your account is connected. Manage your business workspaces below.</p></div><span className="secure-label"><CheckCircle2 size={15}/> Signed in</span></div>
      {error && <div className="alert error">{error}</div>}{message && <div className="alert success">{message}</div>}
      <div className="section-heading" id="workspaces"><div><h2>Your workspaces</h2><p className="muted">Each workspace keeps a business setup separate.</p></div><span className="count-pill">{businesses.length} total</span></div>
      {businesses.length ? <div className="workspace-grid">{businesses.map(b => <article className="workspace-card" key={b.id}><span className="workspace-icon"><Building2 size={20}/></span><span className="role-tag">{b.role}</span><h3>{b.name}</h3><p>{b.business_type.replaceAll("_", " ")} workspace</p><div className="workspace-foot">Workspace ID <b>#{b.id}</b></div></article>)}</div> : <div className="empty-state"><span className="empty-icon"><Building2 size={23}/></span><h3>No workspaces yet</h3><p>Create your first workspace to get started.</p></div>}
      <section className="create-panel"><div className="create-heading"><span className="create-icon"><Plus size={18}/></span><div><h2>Create a workspace</h2><p className="muted">Add a clinic, shop, or another business.</p></div></div><form className="create-form" onSubmit={createBusiness}><label>Business name<input value={businessName} onChange={e => setBusinessName(e.target.value)} placeholder="e.g. City Dental Clinic" minLength={2} maxLength={160} required/></label><label>Business type<select value={businessType} onChange={e => setBusinessType(e.target.value)}><option value="general">General business</option><option value="dental_clinic">Dental clinic</option><option value="retail_shop">Retail shop</option><option value="service_business">Service business</option></select></label><button className="primary" disabled={busy || !businessName.trim()}>{busy ? "Saving…" : "Create workspace"} <Plus size={16}/></button></form></section>
      <div className="next-note"><Package size={18}/><div><b>Workspace foundation</b><p>Customer, patient, inventory, billing, and reporting modules will be added in later development sprints.</p></div></div>
      <div className="account-footer"><Users size={15}/> Signed in as {user.email} <span>·</span> <CreditCard size={15}/> Workspace foundation</div>
    </section></main></div>;
}
