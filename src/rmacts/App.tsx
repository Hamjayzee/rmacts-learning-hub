import { useEffect, useState, type FormEvent, type ReactNode } from "react";

import Dashboard from "./Dashboard";
import Adjutant from "./Adjutant";
import Splash from "./Splash";
import MenuPage from "./MenuPage";
import StudentProfile, { loadProfileData } from "./StudentProfile";
import { supabase, getRole, type AppUser } from "./cloud";
import logoUrl from "./assets/rmacts-logo.png.asset.json";
import opsUrl from "./assets/operations-room.jpg.asset.json";
import radarUrl from "./assets/radar.jpg.asset.json";
import "./style.css";

type View = "menu" | "about" | "gallery" | "history" | "contact" | "login" | "reset" | "newpass" | "profile" | "dashboard";

function PageShell({ children }: { children: ReactNode }) {
  return (
    <div
      className="page-bg"
      style={{
        backgroundImage: `linear-gradient(var(--school-page-overlay), var(--school-page-overlay)), url(${opsUrl.url})`,
      }}
    >
      {children}
    </div>
  );
}

export default function App() {
  const [identity, setIdentity] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  return <><SchoolApp onIdentity={setIdentity} onReady={() => setReady(true)} />{ready && <Adjutant key={identity ?? "public"} signedIn={identity !== null} />}</>;
}

function SchoolApp({ onIdentity, onReady }: { onIdentity: (id: string | null) => void; onReady: () => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [user, setUser] = useState<AppUser | null>(null);
  const [role, setRole] = useState("student");
  const [view, setView] = useState<View>("menu");
  const [dashboardStartTab, setDashboardStartTab] = useState<"overview" | "library">("overview");
  const [booting, setBooting] = useState(true);

  async function enter(u: { id: string; email?: string | null }) {
    const appUser = { uid: u.id, email: u.email ?? null };
    const r = await getRole(u.id);
    setUser(appUser);
    onIdentity(u.id);
    setRole(r);
    if (r === "student") {
      const p = await loadProfileData(u.id);
      if (!p || !p.bioCompleted) {
        setView("profile");
        setMessage("Please complete your student bio data to continue.");
        return;
      }
    }
    setView("dashboard");
    setMessage("Welcome to RMACTS Learning Hub!");
  }

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange(event => {
      if (event === "PASSWORD_RECOVERY") setView("newpass");
    });
    if (window.location.hash.includes("type=recovery")) {
      setView("newpass");
    } else {
      supabase.auth.getSession().then(({ data }) => {
        if (data.session?.user) enter(data.session.user);
      });
    }
    return () => sub.subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage("Please wait...");
    try {
      if (mode === "register") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        window.__lovableEvents?.track?.("project.student_sign_up");
        if (!data.session) {
          setMessage("Account created! Check your email and click the confirmation link, then log in.");
          setMode("login");
          return;
        }
        await enter(data.session.user);
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await enter(data.user);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    }
  }

  async function handleReset(e: FormEvent) {
    e.preventDefault();
    setMessage("Please wait...");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    if (error && /valid/i.test(error.message)) setMessage("Please enter a valid email address.");
    else if (error && /rate|seconds/i.test(error.message)) setMessage("Too many attempts. Please wait a few minutes and try again.");
    else setMessage("If an account exists for this email, a password reset link has been sent. Check your inbox and spam folder.");
  }

  async function handleNewPassword(e: FormEvent) {
    e.preventDefault();
    setMessage("Please wait...");
    const { data, error } = await supabase.auth.updateUser({ password });
    if (error) { setMessage(error.message); return; }
    window.history.replaceState(null, "", window.location.pathname);
    setPassword("");
    await enter(data.user);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setUser(null);
    onIdentity(null);
    setDashboardStartTab("overview");
    setView("login");
    setMessage("");
    setMode("login");
  }

  if (booting) {
    return <Splash onDone={() => { setBooting(false); onReady(); }} />;
  }

  if (user && view === "profile") {
    return (
      <PageShell>
        <StudentProfile
          user={user}
          onSaveed={() => {
            setView("dashboard");
            setMessage("Welcome to RMACTS Learning Hub!");
          }}
        />
      </PageShell>
    );
  }

  if (user && view === "dashboard") {
    return <Dashboard user={user} role={role} initialTab={dashboardStartTab} onLogout={handleLogout} />;
  }

  const header = (
    <>
      <img src={logoUrl.url} alt="RMACTS logo" className="brand-logo" />
      <h1>RMACTS Learning Hub</h1>
      <p>Your learning resources, all in one place.</p>
    </>
  );

  if (view === "menu") {
    return <MenuPage onNavigate={destination => {
      setMessage("");
      if (destination === "course-materials") {
        setDashboardStartTab("library");
        setView("login");
        return;
      }
      if (destination === "login") setDashboardStartTab("overview");
      setView(destination);
    }} />;
  }

  if (view === "about" || view === "gallery" || view === "history" || view === "contact") {
    return (
      <PageShell>
        <main className="container">
          {header}
          <div className="panel info-page">
            {view === "about" && (
              <>
                <h2>About RMACTS</h2>
                <p>
                  The Regional Maritime Awareness Capability Training School (RMACTS) trains
                  personnel in maritime awareness, communication and technology. Our Learning
                  Hub brings course materials, quizzes and assessments together in one place
                  so students can study anytime, anywhere.
                </p>
              </>
            )}
            {view === "gallery" && (
              <>
                <h2>Gallery</h2>
                <div className="gallery-grid">
                  <figure>
                    <img src={opsUrl.url} alt="Maritime operations room" />
                    <figcaption>Operations room training</figcaption>
                  </figure>
                  <figure>
                    <img src={radarUrl.url} alt="Radar scope display" />
                    <figcaption>Radar and surveillance systems</figcaption>
                  </figure>
                  <figure>
                    <img src={logoUrl.url} alt="RMACTS badge" />
                    <figcaption>The RMACTS badge</figcaption>
                  </figure>
                </div>
              </>
            )}
            {view === "history" && (
              <>
                <h2>Our History</h2>
                <p>
                  RMACTS was established to build regional maritime awareness capability
                  through practical, hands-on training. Over the years the school has grown
                  from classroom instruction into a full learning hub, combining lessons,
                  documents and quizzes for every student.
                </p>
              </>
            )}
            {view === "contact" && (
              <>
                <h2>Contact Us</h2>
                <p>
                  For questions about courses, enrolment or your account, please reach out
                  to the school administration or speak with your instructor. Students can
                  also use the Learning Hub after logging in to access support materials.
                </p>
              </>
            )}
            <button type="button" className="secondary" onClick={() => setView("menu")}>
              Back to Menu
            </button>
          </div>
        </main>
      </PageShell>
    );
  }

  if (view === "newpass") {
    return (
      <PageShell>
        <main className="container">
          {header}
          <form className="panel" onSubmit={handleNewPassword}>
            <h2>Choose a New Password</h2>
            <label>New Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} placeholder="At least 6 characters" />
            <button type="submit">Save New Password</button>
            <p>{message}</p>
          </form>
        </main>
      </PageShell>
    );
  }

  if (view === "reset") {
    return (
      <PageShell>
        <main className="container">
          {header}
          <form className="panel" onSubmit={handleReset}>
            <h2>Reset Password</h2>
            <p>Enter your account email and we'll send you a link to choose a new password.</p>
            <label>Email Address</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="Enter your email" />
            <button type="submit">Send Reset Link</button>
            <p>{message}</p>
            <button type="button" className="secondary" onClick={() => { setView("login"); setMessage(""); }}>
              Back to Login
            </button>
          </form>
        </main>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <main className="container">
        {header}
        <form className="panel" onSubmit={handleSubmit}>
          <h2>{mode === "login" ? "Welcome Back" : "Create Student Account"}</h2>

          <label>Email Address</label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="Enter your email" />

          <label>Password</label>
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} placeholder="At least 6 characters" />

          <button type="submit">{mode === "login" ? "Log In" : "Register as Student"}</button>

          <p>{message}</p>

          {mode === "login" && (
            <button type="button" className="secondary" onClick={() => { setView("reset"); setMessage(""); }}>
              Forgot Password?
            </button>
          )}

          <button type="button" className="secondary" onClick={() => { setMode(mode === "login" ? "register" : "login"); setMessage(""); }}>
            {mode === "login" ? "Create Student Account" : "Back to Login"}
          </button>

          <button type="button" className="secondary" onClick={() => { setView("menu"); setMessage(""); }}>
            Back to Menu
          </button>
        </form>
      </main>
    </PageShell>
  );
}
