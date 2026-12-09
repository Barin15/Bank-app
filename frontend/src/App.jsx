import { useEffect, useState } from "react";
import AdminConsole from "./AdminConsole.jsx";
import "./admin.css";

async function api(path, options = {}) {
  const headers = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.token) headers.Authorization = "Bearer " + options.token;
  const response = await fetch("/api" + path, {
    method: options.method || "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
}

const money = (value) => Number(value || 0).toLocaleString(undefined, {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});
const date = (value) => value ? new Date(value).toLocaleDateString(undefined, {
  day: "numeric", month: "short", year: "numeric",
}) : "";

function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const body = { email: form.get("email"), password: form.get("password") };
    if (mode === "register") body.name = form.get("name");
    try { await onAuth(mode, body); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <main className="auth-page">
    <section className="auth-art">
      <div className="brand brand-white"><span className="brand-mark">C</span> Cedar</div>
      <div className="art-copy">
        <span className="kicker">A CLEARER MONEY SPACE</span>
        <h1>Your everyday money, in one place.</h1>
        <p>Explore accounts, transfers, savings, and more in a friendly demo banking app.</p>
        <div className="art-card"><span>DEMO ACCOUNT</span><strong>Simple. Clear. Yours.</strong><small>Practice with simulated balances.</small></div>
      </div>
      <div className="art-ring ring-one" /><div className="art-ring ring-two" />
    </section>
    <section className="auth-side">
      <div className="brand mobile-brand"><span className="brand-mark">C</span> Cedar</div>
      <div className="auth-box">
        <span className="kicker">{mode === "login" ? "WELCOME BACK" : "GET STARTED"}</span>
        <h2>{mode === "login" ? "Sign in to Cedar" : "Create your account"}</h2>
        <p className="subcopy">{mode === "login" ? "Enter your details to continue." : "Your demo account number is generated automatically."}</p>
        {error && <div className="alert alert-error">{error}</div>}
        <form className="form" onSubmit={submit}>
          {mode === "register" && <label>Full name<input name="name" autoComplete="name" required placeholder="Alex Morgan" /></label>}
          <label>Email address<input name="email" type="email" autoComplete="email" required placeholder="you@example.com" /></label>
          <label>Password<input name="password" type="password" minLength="8" autoComplete={mode === "login" ? "current-password" : "new-password"} required placeholder="At least 8 characters" /></label>
          <button className="primary wide" disabled={busy}>{busy ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"} <span>→</span></button>
        </form>
        <div className="switch-copy">{mode === "login" ? "New here?" : "Already have an account?"}
          <button onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
            {mode === "login" ? "Create an account" : "Sign in"}
          </button>
        </div>
        <small className="fine-print">Demo only. No real money moves.</small>
      </div>
    </section>
  </main>;
}

function FormCard({ config, onSubmit, busy }) {
  const [values, setValues] = useState({});
  function change(name, value) { setValues((old) => ({ ...old, [name]: value })); }
  async function submit(event) { event.preventDefault(); await onSubmit(values); }

  return <section className="panel form-panel">
    <div className="panel-title"><div><span className="kicker">DEMO SERVICE</span><h2>{config.title}</h2><p>{config.description}</p></div><span className="spark">✦</span></div>
    <form className="form form-grid" onSubmit={submit}>
      {config.fields.map((field) => <label key={field.name}>{field.label}
        {field.options ? <select required value={values[field.name] || ""} onChange={(event) => change(field.name, event.target.value)}>
          <option value="" disabled>Select {field.label.toLowerCase()}</option>
          {field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select> : <input
          name={field.name} type={field.type || "text"} required={field.required !== false}
          min={field.min} step={field.step} placeholder={field.placeholder || ""}
          value={values[field.name] || ""} onChange={(event) => change(field.name, event.target.value)}
        />}
      </label>)}
      <button className="primary form-submit" disabled={busy}>{busy ? "Saving..." : config.button} <span>→</span></button>
    </form>
  </section>;
}

function Activity({ rows, compact = false }) {
  const labels = {
    deposit: "Deposit", withdrawal: "Withdrawal", transfer_sent: "Transfer sent",
    transfer_received: "Transfer received", bill_payment: "Bill payment",
    savings_deposit: "Moved to savings", savings_withdrawal: "Moved from savings",
    fixed_deposit_opened: "Fixed deposit opened", fixed_deposit_claimed: "Fixed deposit claimed",
    loan_approved: "Loan approved",
  };
  if (!rows.length) return <div className="empty"><strong>No activity yet</strong><small>Your demo transactions will appear here.</small></div>;
  return <div className="activity-list">{rows.slice(0, compact ? 5 : 100).map((row) => {
    const incoming = ["deposit", "transfer_received", "loan_approved"].includes(row.type);
    return <div className="activity-row" key={row.id}>
      <span className={"activity-symbol " + (incoming ? "incoming" : "outgoing")}>{incoming ? "↓" : "↑"}</span>
      <div className="activity-name"><strong>{labels[row.type] || row.type.replaceAll("_", " ")}</strong><small>Sender: {row.senderName || "Unknown sender"} · {date(row.createdAt)}</small></div>
      <strong className="activity-value">{incoming ? "+" : "−"}{money(row.amount)}</strong>
    </div>;
  })}</div>;
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem("northstarToken") || "");
  const [account, setAccount] = useState(null);
  const [view, setView] = useState("home");
  const [transactions, setTransactions] = useState([]);
  const [savings, setSavings] = useState(null);
  const [rates, setRates] = useState({ savingsRatePercent: 4, fixedDepositRatePercent: 6 });
  const [fixedDeposits, setFixedDeposits] = useState([]);
  const [loans, setLoans] = useState([]);
  const [pendingLoans, setPendingLoans] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  async function refresh(currentToken = token) {
    if (!currentToken) return;
    const result = await Promise.allSettled([
      api("/account/me", { token: currentToken }),
      api("/transactions", { token: currentToken }),
      api("/savings", { token: currentToken }),
      api("/savings/rates"),
      api("/savings/fixed-deposits", { token: currentToken }),
      api("/loans", { token: currentToken }),
    ]);
    if (result[0].status !== "fulfilled") {
      setNotice({ type: "error", text: result[0].reason.message || "Could not load account." });
      return;
    }
    const user = result[0].value;
    setAccount(user);
    if (result[1].status === "fulfilled") setTransactions(result[1].value);
    if (result[2].status === "fulfilled") setSavings(result[2].value);
    if (result[3].status === "fulfilled") setRates(result[3].value);
    if (result[4].status === "fulfilled") setFixedDeposits(result[4].value);
    if (result[5].status === "fulfilled") setLoans(result[5].value);
    if (user.role === "admin") {
      const adminResults = await Promise.allSettled([
        api("/admin/loans/pending", { token: currentToken }),
        api("/admin/users", { token: currentToken }),
      ]);
      setPendingLoans(adminResults[0].status === "fulfilled" ? adminResults[0].value : []);
      setAdminUsers(adminResults[1].status === "fulfilled" ? adminResults[1].value : []);
    } else { setPendingLoans([]); setAdminUsers([]); }
  }

  useEffect(() => { if (token) refresh(token); }, [token]);

  function signOut() {
    localStorage.removeItem("northstarToken");
    setToken(""); setAccount(null); setTransactions([]); setSavings(null);
    setFixedDeposits([]); setLoans([]); setPendingLoans([]); setAdminUsers([]); setView("home"); setNotice(null);
  }

  async function authenticate(mode, body) {
    const data = await api("/auth/" + mode, { method: "POST", body });
    localStorage.setItem("northstarToken", data.token);
    setToken(data.token); setAccount(data.user);
    setNotice({ type: "success", text: data.message }); setView("home");
  }

  async function perform(path, method, body) {
    setBusy(true); setNotice(null);
    try {
      const result = await api(path, { token, method, body });
      setNotice({ type: "success", text: result.message || "Saved." });
      await refresh(token);
    } catch (error) { setNotice({ type: "error", text: error.message }); }
    finally { setBusy(false); }
  }

  async function reviewLoan(id, action) {
    setBusy(true); setNotice(null);
    try {
      const result = await api("/admin/loans/" + id + "/" + action, { token, method: "PATCH" });
      setNotice({ type: "success", text: result.message }); await refresh(token);
    } catch (error) { setNotice({ type: "error", text: error.message }); }
    finally { setBusy(false); }
  }

  async function toggleUserSuspension(id, suspended) {
    setBusy(true); setNotice(null);
    try {
      const result = await api("/admin/users/" + id + "/suspension", {
        token,
        method: "PATCH",
        body: { suspended },
      });
      setNotice({ type: "success", text: result.message });
      await refresh(token);
    } catch (error) { setNotice({ type: "error", text: error.message }); }
    finally { setBusy(false); }
  }

  if (!token) return <AuthScreen onAuth={authenticate} />;

  const isAdmin = account?.role === "admin";
  if (isAdmin) return <AdminConsole account={account} requests={pendingLoans} users={adminUsers} busy={busy} onReview={reviewLoan} onToggleSuspension={toggleUserSuspension} onRefresh={() => refresh(token)} onSignOut={signOut} notice={notice} onDismiss={() => setNotice(null)} />;
  const nav = [
    ["home", "Overview", "⌂"], ["deposit", "Deposit", "↓"], ["withdraw", "Withdraw", "↑"],
    ["transfer", "Transfer", "↗"], ["bills", "Pay bills", "▤"], ["savings", "Savings", "◉"],
    ["fixed", "Fixed deposit", "▣"], ["loans", "Loan requests", "◇"], ["activity", "Activity", "↻"],
  ];
  if (isAdmin) nav.push(["admin", "Admin loans", "✓"]);

  const specs = {
    deposit: { title: "Add demo funds", description: "A positive amount is added to your demo balance.", button: "Deposit", path: "/account/deposit", fields: [{ name: "amount", label: "Amount", type: "number", min: "0.01", step: "0.01" }] },
    withdraw: { title: "Withdraw demo funds", description: "Move demo funds out of your main balance.", button: "Withdraw", path: "/account/withdraw", fields: [{ name: "amount", label: "Amount", type: "number", min: "0.01", step: "0.01" }] },
    transfer: { title: "Send a demo transfer", description: "A matching account in this demo app receives the funds.", button: "Send transfer", path: "/transfers", fields: [
      { name: "destinationBank", label: "Bank name", placeholder: "Demo Bank" },
      { name: "destinationAccountNumber", label: "Account number", placeholder: "Recipient account number" },
      { name: "recipientName", label: "Recipient name", placeholder: "Optional", required: false },
      { name: "amount", label: "Amount", type: "number", min: "0.01", step: "0.01" },
    ] },
    bills: { title: "Pay a demo bill", description: "Airtime and electricity are simulated.", button: "Pay demo bill", path: "/bills/pay", fields: [
      { name: "category", label: "Bill type", options: [{ value: "airtime", label: "Airtime" }, { value: "electricity", label: "Electricity" }] },
      { name: "provider", label: "Provider", placeholder: "Demo Mobile or Demo Power" },
      { name: "customerReference", label: "Phone or meter reference", placeholder: "Demo reference" },
      { name: "amount", label: "Amount", type: "number", min: "0.01", step: "0.01" },
    ] },
    loans: { title: "Request a demo loan", description: "Your request will be reviewed by the demo admin.", button: "Submit request", path: "/loans", fields: [
      { name: "amount", label: "Amount", type: "number", min: "0.01", step: "0.01" },
      { name: "purpose", label: "Reason", placeholder: "A short demo reason" },
    ] },
    savingsIn: { title: "Move into savings", description: "Move funds from your main demo balance.", button: "Add to savings", path: "/savings/deposit", fields: [{ name: "amount", label: "Amount", type: "number", min: "0.01", step: "0.01" }] },
    savingsOut: { title: "Move out of savings", description: "Move savings back to your main balance.", button: "Withdraw from savings", path: "/savings/withdraw", fields: [{ name: "amount", label: "Amount", type: "number", min: "0.01", step: "0.01" }] },
    fixed: { title: "Open a fixed deposit", description: "Demo rate: " + rates.fixedDepositRatePercent + "%. Choose a 3, 6, or 12 month term.", button: "Open fixed deposit", path: "/savings/fixed-deposits", fields: [
      { name: "amount", label: "Amount", type: "number", min: "0.01", step: "0.01" },
      { name: "termMonths", label: "Term", options: [{ value: "3", label: "3 months" }, { value: "6", label: "6 months" }, { value: "12", label: "12 months" }] },
    ] },
  };

  const titles = { home: "Overview", deposit: "Deposit", withdraw: "Withdraw", transfer: "Transfer", bills: "Pay bills", savings: "Savings", fixed: "Fixed deposit", loans: "Loan requests", activity: "Activity", admin: "Admin loans" };
  let content;

  if (view === "home") {
    content = <>
      <section className="balance-card">
        <div><span className="kicker light">DEMO ACCOUNT BALANCE</span><h2>{money(account?.balance)}</h2></div>
        <span className="balance-mark">C</span>
        <div className="balance-meta">
          <div><small>ACCOUNT HOLDER</small><strong>{account?.name || "Demo user"}</strong></div>
          <div><small>ACCOUNT NUMBER</small><strong>{account?.accountNumber || "—"}</strong></div>
          <span className="balance-brand">Cedar</span>
        </div>
      </section>
      <div className="stat-grid">
        <article className="stat"><span>Savings balance</span><strong>{money(savings?.balance)}</strong><small>{rates.savingsRatePercent}% demo rate</small></article>
        <article className="stat"><span>Fixed deposit rate</span><strong>{rates.fixedDepositRatePercent}%</strong><small>Demo annual rate</small></article>
        <article className="stat"><span>Open fixed deposits</span><strong>{fixedDeposits.filter((item) => item.status === "locked").length}</strong><small>In your account</small></article>
      </div>
      <section className="panel"><div className="section-head"><div><span className="kicker">YOUR ACCOUNT</span><h2>Recent activity</h2></div><button className="link" onClick={() => setView("activity")}>See all →</button></div><Activity rows={transactions} compact /></section>
    </>;
  } else if (view === "savings") {
    content = <div className="columns">
      <section className="panel savings-summary"><span className="kicker">DEMO SAVINGS</span><h2>{money(savings?.balance)}</h2><p>Current savings balance</p><div className="rate-line"><span>Demo savings rate</span><strong>{rates.savingsRatePercent}%</strong></div><small>Estimated annual interest: {money(savings?.estimatedAnnualInterest)}. Not automatically credited.</small></section>
      <div className="form-stack"><FormCard config={specs.savingsIn} busy={busy} onSubmit={(body) => perform(specs.savingsIn.path, "POST", body)} /><FormCard config={specs.savingsOut} busy={busy} onSubmit={(body) => perform(specs.savingsOut.path, "POST", body)} /></div>
    </div>;
  } else if (view === "fixed") {
    content = <>
      <FormCard config={specs.fixed} busy={busy} onSubmit={(body) => perform(specs.fixed.path, "POST", body)} />
      <section className="panel"><div className="section-head"><div><span className="kicker">YOUR SAVINGS</span><h2>Fixed deposits</h2></div></div>
        {fixedDeposits.length ? fixedDeposits.map((item) => <div className="deposit-row" key={item.id}>
          <div><strong>{money(item.principal)}</strong><small>{item.termMonths} months · {item.ratePercent}% demo rate</small></div>
          <span className={"status " + item.status}>{item.status}</span><small>Matures {date(item.maturityAt)}</small>
          {item.status === "locked" && new Date(item.maturityAt).getTime() <= Date.now() && <button className="secondary" onClick={() => perform("/savings/fixed-deposits/" + item.id + "/claim", "POST")}>Claim</button>}
        </div>) : <div className="empty"><strong>No fixed deposits yet</strong><small>Open one above to see it here.</small></div>}
      </section>
    </>;
  } else if (view === "loans") {
    content = <div className="columns"><FormCard config={specs.loans} busy={busy} onSubmit={(body) => perform(specs.loans.path, "POST", body)} />
      <section className="panel"><div className="section-head"><div><span className="kicker">LOAN REQUESTS</span><h2>Your requests</h2></div></div>
        {loans.length ? loans.map((loan) => <div className="deposit-row" key={loan.id}><div><strong>{money(loan.amount)}</strong><small>{loan.purpose}</small></div><span className={"status " + loan.status}>{loan.status}</span></div>) : <div className="empty"><strong>No requests yet</strong><small>Your submitted demo requests appear here.</small></div>}
      </section>
    </div>;
  } else if (view === "activity") {
    content = <section className="panel"><div className="section-head"><div><span className="kicker">ACCOUNT HISTORY</span><h2>All activity</h2></div></div><Activity rows={transactions} /></section>;
  } else if (view === "admin") {
    content = <section className="panel"><div className="section-head"><div><span className="kicker">ADMIN WORKSPACE</span><h2>Pending loan requests</h2></div><span className="count">{pendingLoans.length} pending</span></div>
      {pendingLoans.length ? pendingLoans.map((loan) => <div className="admin-row" key={loan.id}>
        <div><strong>{loan.user?.name || "Demo user"}</strong><small>{loan.user?.email} · {loan.purpose}</small></div><strong>{money(loan.amount)}</strong>
        <div className="button-row"><button className="primary small" disabled={busy} onClick={() => reviewLoan(loan.id, "approve")}>Approve</button><button className="secondary small" disabled={busy} onClick={() => reviewLoan(loan.id, "decline")}>Decline</button></div>
      </div>) : <div className="empty"><strong>All caught up</strong><small>New requests will appear here.</small></div>}
    </section>;
  } else {
    content = <FormCard config={specs[view]} busy={busy} onSubmit={(body) => perform(specs[view].path, "POST", body)} />;
  }

  return <div className="app">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">C</span> Cedar</div><span className="side-label">YOUR SPACE</span>
      <nav>{nav.map(([id, label, icon]) => <button key={id} className={"nav-item " + (view === id ? "selected" : "")} onClick={() => { setView(id); setNotice(null); }}><span className="nav-icon">{icon}</span><span>{label}</span>{id === "admin" && pendingLoans.length > 0 && <b>{pendingLoans.length}</b>}</button>)}</nav>
      <div className="sidebar-bottom"><span className="demo-mode"><i /> Demo mode</span><div className="profile"><span className="avatar">{(account?.name || "U").slice(0, 1).toUpperCase()}</span><div><strong>{account?.name || "Demo user"}</strong><small>{isAdmin ? "Administrator" : "Personal account"}</small></div><button className="logout" onClick={signOut} title="Sign out">↪</button></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="brand mobile-brand"><span className="brand-mark">C</span> Cedar</div><div className="crumb">Workspace <span>/</span> <strong>{titles[view]}</strong></div><span className="environment"><i /> Demo environment</span></header>
      <div className="page">
        <div className="page-title"><div><span className="kicker">{view === "home" ? "YOUR FINANCIAL SPACE" : "CEDAR DEMO"}</span><h1>{view === "home" ? "Hello, " + (account?.name?.split(" ")[0] || "there") : titles[view]}</h1><p>{view === "home" ? "Here is a clear view of your demo account." : "Manage this feature with simulated demo balances."}</p></div><button className="secondary refresh" onClick={() => refresh(token)}>↻ Refresh</button></div>
        <div className="demo-banner"><i />Demo app: balances, payments, rates, and transfers are simulated.</div>
        {notice && <div className={"alert " + (notice.type === "error" ? "alert-error" : "alert-success")}><span>{notice.type === "error" ? "!" : "✓"}</span>{notice.text}<button onClick={() => setNotice(null)}>×</button></div>}
        <div className="content">{content}</div>
        <footer>Cedar is a demo app. No real money moves.</footer>
      </div>
    </main>
  </div>;
}

export default App;
