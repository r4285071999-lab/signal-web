import React, { useState, useEffect } from "react";
import { supabase } from "./lib/supabase";
import LandingPage from "./components/LandingPage";
import ClientDashboard from "./components/ClientDashboard";
import ClientTaskWizard from "./components/ClientTaskWizard";
import AdminDashboard from "./components/AdminDashboard";
import { UserSession, BatchStatus } from "./types";

export default function App() {
  const [page, setPage] = useState<string>("landing");
  const [session, setSession] = useState<UserSession | null>(null);
  const [signupCompany, setSignupCompany] = useState("");
  const [signupContact, setSignupContact] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupAgree, setSignupAgree] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpStep, setOtpStep] = useState(false);
  const [loading, setLoading] = useState(false);
  const [dbStats, setDbStats] = useState({
    activeAnnotators: 0,
    tasksCompleted: 0,
    avgAccuracy: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      const { count: annotators } = await supabase
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("status", "active");

      const { count: tasks } = await supabase
        .from("submissions")
        .select("*", { count: "exact", head: true });

      const { data: acc } = await supabase
        .from("profiles")
        .select("accuracy_score");

      const avg = acc && acc.length > 0
        ? acc.reduce((s, r) => s + (r.accuracy_score || 0), 0) / acc.length
        : 0;

      setDbStats({
        activeAnnotators: annotators || 0,
        tasksCompleted: tasks || 0,
        avgAccuracy: parseFloat(avg.toFixed(1)),
      });
    };
    fetchStats();
  }, []);

  const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL;

  // ── Check existing session on load ──
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      if (s?.user) {
        const email = s.user.email || "";
        if (email === ADMIN_EMAIL) {
          const adminSess: UserSession = {
            userId: s.user.id,
            email,
            role: "admin",
          };
          setSession(adminSess);
          setPage("admin");
        } else {
          loadClientSession(s.user.id, email);
        }
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => {
      if (s?.user) {
        const email = s.user.email || "";
        if (email === ADMIN_EMAIL) {
          const adminSess: UserSession = {
            userId: s.user.id,
            email,
            role: "admin",
          };
          setSession(adminSess);
          setPage("admin");
        } else {
          loadClientSession(s.user.id, email);
        }
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const loadClientSession = async (userId: string, email: string) => {
    const { data: client } = await supabase
      .from("clients")
      .select("*")
      .eq("email", email)
      .single();

    if (client) {
      const clientSess: UserSession = {
        userId: client.id,
        email,
        role: "client",
        companyName: client.company_name,
        contactName: client.contact_name,
        isTrusted: client.is_trusted,
      };
      setSession(clientSess);
      setPage("client");
    } else {
      setPage("signup");
    }
  };

  // ── Send OTP ──
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail) return;
    setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: loginEmail,
    });
    if (error) {
      alert(error.message);
    } else {
      setOtpStep(true);
    }
    setLoading(false);
  };

  // ── Verify OTP ──
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode) return;
    setLoading(true);
    const { error } = await supabase.auth.verifyOtp({
      email: loginEmail,
      token: otpCode,
      type: "email",
    });
    if (error) {
      alert("Invalid code. Please try again.");
    }
    setLoading(false);
  };
// ── Sign Up ──
const handleSignUp = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!signupAgree) {
    alert("Please agree to SIGNAL content guidelines.");
    return;
  }
  setLoading(true);

  const newClientId = `c-${Date.now().toString().slice(-6)}`;
  const { error: dbError } = await supabase.from("clients").insert({
    id: newClientId,
    company_name: signupCompany,
    contact_name: signupContact,
    email: signupEmail,
    is_trusted: false,
    status: "ACTIVE",
  });

  if (dbError && dbError.code !== "23505") {
    alert("Error creating account. Please try again.");
    setLoading(false);
    return;
  }

  const { error: authError } = await supabase.auth.signInWithOtp({ 
    email: signupEmail 
  });

  if (authError) {
    alert(authError.message);
    setLoading(false);
    return;
  }

  setLoginEmail(signupEmail);
  setOtpStep(true);
  setPage("login");
  setLoading(false);
};

  // ── Logout ──
  const handleLogout = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setOtpStep(false);
    setLoginEmail("");
    setOtpCode("");
    setPage("landing");
  };

  return (
    <div className="min-h-screen bg-brand-bg-primary text-brand-text-primary font-sans">
      {page !== "landing" && (
        <header className="border-b border-brand-border bg-brand-bg-surface py-3 px-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <button
              onClick={() => setPage(session ? (session.role === "admin" ? "admin" : "client") : "landing")}
              className="text-lg font-display font-medium tracking-tight text-brand-text-primary flex items-center gap-1.5 cursor-pointer hover:opacity-80"
            >
              <span className="w-5 h-5 bg-brand-amber rounded-sm flex items-center justify-center text-brand-bg-primary text-xs font-mono font-black">S</span>
              SIGNAL
            </button>
            <div className="flex items-center gap-4 text-xs font-mono">
              <button onClick={() => setPage("leaderboard")} className="text-brand-text-muted hover:text-brand-text-primary cursor-pointer">
                🎮 Leaderboard
              </button>
              {session ? (
                <div className="flex items-center gap-3">
                  <span className="text-brand-text-muted hidden md:inline">
                    <strong className="text-brand-amber">{session.email}</strong>
                  </span>
                  <button onClick={handleLogout} className="text-brand-red bg-brand-red/15 py-1 px-2.5 rounded hover:bg-brand-red hover:text-white transition-all cursor-pointer font-bold">
                    SIGN OUT
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <button onClick={() => { setOtpStep(false); setPage("login"); }} className="text-brand-text-primary bg-brand-bg-elevated px-3 py-1 rounded border border-brand-border cursor-pointer">
                    Sign In
                  </button>
                  <button onClick={() => setPage("signup")} className="bg-brand-amber text-brand-bg-primary font-medium px-3 py-1 rounded cursor-pointer">
                    Register Client
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">

        {/* LANDING */}
        {page === "landing" && (
          <LandingPage onNavigate={(dst) => setPage(dst)} stats={dbStats} />
        )}

        {/* LOGIN */}
        {page === "login" && (
          <div className="max-w-md mx-auto py-12">
            <div className="bg-brand-bg-surface border border-brand-border p-6 rounded-lg space-y-5">
              <div className="text-center">
                <span className="text-xl font-display font-bold text-brand-text-primary">
                  {otpStep ? "Enter Your Code" : "Sign In to SIGNAL"}
                </span>
                <p className="text-xs text-brand-text-muted mt-1 font-mono">
                  {otpStep ? `Code sent to ${loginEmail}` : "Client & Admin portal"}
                </p>
              </div>

              {!otpStep ? (
                <form onSubmit={handleSendOtp} className="space-y-4 font-mono text-xs">
                  <div className="space-y-1">
                    <label className="text-brand-text-muted">Work Email:</label>
                    <input
                      type="email"
                      required
                      placeholder="you@company.ai"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="w-full bg-brand-bg-primary border border-brand-border rounded p-2 focus:border-brand-amber focus:outline-none text-brand-text-primary text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-brand-amber text-brand-bg-primary font-bold py-2 px-4 rounded cursor-pointer"
                  >
                    {loading ? "SENDING..." : "SEND CODE →"}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4 font-mono text-xs">
                  <div className="space-y-1">
                    <label className="text-brand-text-muted">6-Digit Code:</label>
                    <input
                      type="text"
                      required
                      placeholder="00000000"
                      maxLength={8}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      className="w-full bg-brand-bg-primary border border-brand-border rounded p-3 focus:border-brand-amber focus:outline-none text-brand-text-primary text-2xl text-center tracking-widest"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-brand-amber text-brand-bg-primary font-bold py-2 px-4 rounded cursor-pointer"
                  >
                    {loading ? "VERIFYING..." : "VERIFY →"}
                  </button>
                  <button type="button" onClick={() => setOtpStep(false)} className="w-full text-brand-text-muted text-center text-xs mt-2">
                    ← Use different email
                  </button>
                </form>
              )}

              <div className="text-center font-mono text-xs">
                <span className="text-brand-text-muted">No account? </span>
                <button onClick={() => setPage("signup")} className="text-brand-amber hover:underline cursor-pointer font-bold">
                  Register as Client
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SIGNUP */}
        {page === "signup" && (
          <div className="max-w-md mx-auto py-12">
            <div className="bg-brand-bg-surface border border-brand-border p-6 rounded-lg space-y-5">
              <div className="text-center">
                <span className="text-xl font-display font-bold text-brand-text-primary">Register as Client</span>
                <p className="text-xs text-brand-text-muted mt-1 font-mono">Annotators sign up via the mobile app</p>
              </div>
              <form onSubmit={handleSignUp} className="space-y-4 font-mono text-xs">
                <div className="space-y-1">
                  <label className="text-brand-text-muted">Company Name:</label>
                  <input type="text" required placeholder="Sarvam AI" value={signupCompany} onChange={(e) => setSignupCompany(e.target.value)} className="w-full bg-brand-bg-primary border border-brand-border rounded p-2 focus:border-brand-amber focus:outline-none text-brand-text-primary text-xs" />
                </div>
                <div className="space-y-1">
                  <label className="text-brand-text-muted">Your Name:</label>
                  <input type="text" required placeholder="Ramesh Kumar" value={signupContact} onChange={(e) => setSignupContact(e.target.value)} className="w-full bg-brand-bg-primary border border-brand-border rounded p-2 focus:border-brand-amber focus:outline-none text-brand-text-primary text-xs" />
                </div>
                <div className="space-y-1">
                  <label className="text-brand-text-muted">Work Email:</label>
                  <input type="email" required placeholder="you@company.ai" value={signupEmail} onChange={(e) => setSignupEmail(e.target.value)} className="w-full bg-brand-bg-primary border border-brand-border rounded p-2 focus:border-brand-amber focus:outline-none text-brand-text-primary text-xs" />
                </div>
                <label className="flex items-start gap-2 cursor-pointer pt-2">
                  <input type="checkbox" required checked={signupAgree} onChange={(e) => setSignupAgree(e.target.checked)} className="mt-0.5 accent-brand-amber" />
                  <span className="text-[11px] text-brand-text-muted leading-relaxed">
                    I agree to SIGNAL's content guidelines and terms of service.
                  </span>
                </label>
                <button type="submit" disabled={loading} className="w-full bg-brand-amber text-brand-bg-primary font-bold py-2.5 px-4 rounded cursor-pointer">
                  {loading ? "CREATING..." : "CREATE ACCOUNT →"}
                </button>
              </form>
              <div className="text-center font-mono text-xs border-t border-brand-border/40 pt-3">
                <span className="text-brand-text-muted">Already registered? </span>
                <button onClick={() => setPage("login")} className="text-brand-amber hover:underline cursor-pointer font-bold">Sign In</button>
              </div>
            </div>
          </div>
        )}

        {/* CLIENT DASHBOARD */}
        {page === "client" && session?.role === "client" && (
          <ClientDashboard
            client={{
              id: session.userId,
              company_name: session.companyName || "",
              contact_name: session.contactName || "",
              email: session.email,
              is_trusted: session.isTrusted ?? false,
              created_at: new Date().toISOString(),
              status: "ACTIVE",
            }}
            onNavigateNewTask={() => setPage("new-task")}
            onSignOut={handleLogout}
          />
        )}

        {/* NEW TASK WIZARD */}
        {page === "new-task" && session?.role === "client" && (
          <ClientTaskWizard
            clientId={session.userId}
            isTrustedClient={session.isTrusted ?? false}
            onCancel={() => setPage("client")}
            onSubmitSuccess={() => setPage("client")}
          />
        )}

        {/* ADMIN DASHBOARD */}
        {page === "admin" && session?.role === "admin" && (
          <AdminDashboard />
        )}

        {/* LEADERBOARD */}
        {page === "leaderboard" && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex justify-between items-center border-b border-brand-border pb-3">
              <div>
                <span className="text-[10px] text-brand-amber font-mono font-bold tracking-widest block uppercase">GLOBAL LEADERBOARD</span>
                <h3 className="text-lg font-display font-medium text-brand-text-primary">Top Performing Annotators</h3>
              </div>
              <button onClick={() => setPage(session ? (session.role === "admin" ? "admin" : "client") : "landing")} className="text-xs font-mono text-brand-text-muted hover:text-brand-text-primary border border-brand-border py-1 px-3 rounded bg-brand-bg-elevated cursor-pointer">
                ➔ BACK
              </button>
            </div>
            <div className="bg-brand-bg-surface border border-brand-border rounded-lg overflow-hidden font-mono text-xs">
              <div className="border-t border-brand-border font-mono text-[11px]">
                <div className="grid grid-cols-5 p-3 bg-brand-bg-elevated/60 font-bold uppercase text-[10px] text-brand-text-muted">
                  <span>Alias</span>
                  <span>Guild</span>
                  <span>Accuracy</span>
                  <span>Tasks Done</span>
                  <span className="text-right">SGN Earned</span>
                </div>
                <div className="divide-y divide-brand-border text-brand-text-primary">
                  {[
                    { rank: 1, alias: "@deepa_ops", guild: "CORPORATE", accuracy: "98.70%", tasks: 512, tokens: 8900 },
                    { rank: 2, alias: "@shiva_99", guild: "ACADEMY", accuracy: "95.40%", tasks: 284, tokens: 3420 },
                    { rank: 3, alias: "@priya_b", guild: "CORPORATE", accuracy: "91.50%", tasks: 190, tokens: 4120 },
                    { rank: 4, alias: "@rahul_iit", guild: "ACADEMY", accuracy: "83.20%", tasks: 45, tokens: 950 },
                  ].map((a) => (
                    <div key={a.rank} className="grid grid-cols-5 p-3 hover:bg-brand-bg-elevated/10">
                      <span className={a.rank === 1 ? "font-semibold text-brand-amber" : ""}>{`#${a.rank} ${a.alias}`}</span>
                      <span>{a.guild}</span>
                      <span className="text-brand-green font-bold">{a.accuracy}</span>
                      <span>{a.tasks} verified</span>
                      <span className="text-right text-brand-amber font-bold">⬡ {a.tokens.toLocaleString()} SGN</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}