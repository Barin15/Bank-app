import { useMemo, useState } from "react";

function formatAmount(value) {
  return Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(value) {
  return value
    ? new Date(value).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";
}

function LoanRows({ requests, busy, onReview }) {
  if (!requests.length) {
    return (
      <div className="admin-empty-state">
        <span className="admin-empty-icon">✓</span>
        <strong>All caught up</strong>
        <p>There are no pending demo loan applications right now.</p>
      </div>
    );
  }

  return (
    <div className="loan-table">
      <div className="loan-table-head">
        <span>APPLICANT</span>
        <span>REQUEST DETAILS</span>
        <span>AMOUNT</span>
        <span>SUBMITTED</span>
        <span>DECISION</span>
      </div>
      {requests.map((loan) => (
        <article className="loan-table-row" key={loan.id}>
          <div className="loan-applicant">
            <span className="loan-avatar">
              {(loan.user?.name || "U").slice(0, 1).toUpperCase()}
            </span>
            <div>
              <strong>{loan.user?.name || "Demo user"}</strong>
              <small>{loan.user?.email || "No email provided"}</small>
            </div>
          </div>
          <div className="loan-purpose">
            <strong>{loan.purpose || "No reason provided"}</strong>
            <small>Account {loan.user?.accountNumber || "not available"}</small>
          </div>
          <div className="loan-amount">
            <strong>{formatAmount(loan.amount)}</strong>
            <small>Demo units</small>
          </div>
          <div className="loan-date">{formatDate(loan.createdAt)}</div>
          <div className="loan-decision">
            <button
              className="decision-button approve"
              disabled={busy}
              onClick={() => onReview(loan.id, "approve")}
            >
              Approve
            </button>
            <button
              className="decision-button decline"
              disabled={busy}
              onClick={() => onReview(loan.id, "decline")}
            >
              Decline
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}

function UserRows({ users, busy, onToggleSuspension }) {
  if (!users.length) {
    return <div className="admin-empty-state"><strong>No customer accounts yet</strong><p>Registered users will appear here.</p></div>;
  }

  return <div className="user-table">
    <div className="user-table-head"><span>ACCOUNT HOLDER</span><span>ACCOUNT NUMBER</span><span>STATUS</span><span>ACTION</span></div>
    {users.map((user) => <article className="user-table-row" key={user.id}>
      <div className="loan-applicant">
        <span className="loan-avatar">{(user.name || "U").slice(0, 1).toUpperCase()}</span>
        <div><strong>{user.name}</strong><small>{user.email}</small></div>
      </div>
      <span className="user-account-number">{user.accountNumber}</span>
      <span className={"user-status " + (user.suspended ? "suspended" : "active")}>{user.suspended ? "Suspended" : "Active"}</span>
      <button
        className={"user-toggle-button " + (user.suspended ? "restore" : "suspend")}
        disabled={busy}
        onClick={() => onToggleSuspension(user.id, !user.suspended)}
      >{user.suspended ? "Restore account" : "Suspend account"}</button>
    </article>)}
  </div>;
}

export default function AdminConsole({
  account,
  requests,
  users,
  busy,
  onReview,
  onToggleSuspension,
  onRefresh,
  onSignOut,
  notice,
  onDismiss,
}) {
  const [section, setSection] = useState("overview");
  const [search, setSearch] = useState("");

  const requestedTotal = useMemo(
    () => requests.reduce((sum, loan) => sum + Number(loan.amount || 0), 0),
    [requests]
  );

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return requests;
    return requests.filter((loan) =>
      [
        loan.user?.name,
        loan.user?.email,
        loan.user?.accountNumber,
        loan.purpose,
      ]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query))
    );
  }, [requests, search]);

  const firstName = account?.name?.split(" ")[0] || "Admin";

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span className="admin-brand-mark">C</span>
          <span className="admin-brand-name">Cedar</span>
        </div>
        <div className="admin-workspace-label">ADMIN WORKSPACE</div>
        <nav className="admin-nav" aria-label="Admin navigation">
          <button
            className={section === "overview" ? "active" : ""}
            onClick={() => setSection("overview")}
          >
            <span className="admin-nav-icon">⌂</span>
            Overview
          </button>
          <button
            className={section === "queue" ? "active" : ""}
            onClick={() => setSection("queue")}
          >
            <span className="admin-nav-icon">▤</span>
            Loan review
            {requests.length > 0 && <b>{requests.length}</b>}
          </button>
          <button
            className={section === "users" ? "active" : ""}
            onClick={() => setSection("users")}
          >
            <span className="admin-nav-icon">♙</span>
            User accounts
          </button>
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-demo-label"><span /> Demo environment</div>
          <div className="admin-profile">
            <span className="admin-profile-avatar">
              {(account?.name || "A").slice(0, 1).toUpperCase()}
            </span>
            <span className="admin-profile-text">
              <strong>{account?.name || "Administrator"}</strong>
              <small>Administrator</small>
            </span>
            <button onClick={onSignOut} title="Sign out" aria-label="Sign out">
              ↪
            </button>
          </div>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-breadcrumb">
            Workspace <span>/</span> <strong>{section === "overview" ? "Overview" : section === "queue" ? "Loan review" : "User accounts"}</strong>
          </div>
          <div className="admin-top-actions">
            <span className="admin-live"><i /> Demo mode</span>
            <span className="admin-top-avatar">
              {(account?.name || "A").slice(0, 1).toUpperCase()}
            </span>
          </div>
        </header>

        <div className="admin-page">
          {section === "overview" ? (
            <>
              <section className="admin-hero">
                <div className="admin-hero-copy">
                  <span className="admin-hero-eyebrow">OPERATIONS OVERVIEW</span>
                  <h1>Welcome back, {firstName}</h1>
                  <p>Review incoming demo loan requests and manage decisions from one place.</p>
                  <button className="admin-hero-button" onClick={() => setSection("queue")}>
                    Open loan queue <span>→</span>
                  </button>
                </div>
                <div className="admin-pending-card">
                  <span className="pending-card-icon">⌁</span>
                  <small>WAITING FOR REVIEW</small>
                  <strong>{requests.length}</strong>
                  <span>{requests.length === 1 ? "application" : "applications"}</span>
                </div>
                <div className="admin-hero-orb orb-a" />
                <div className="admin-hero-orb orb-b" />
              </section>

              <div className="admin-metrics">
                <article className="admin-metric-card">
                  <span className="metric-icon amber">◷</span>
                  <div><small>Pending decisions</small><strong>{requests.length}</strong></div>
                  <em>{requests.length ? "Needs attention" : "Queue is clear"}</em>
                </article>
                <article className="admin-metric-card">
                  <span className="metric-icon blue">▤</span>
                  <div><small>Total requested</small><strong>{formatAmount(requestedTotal)}</strong></div>
                  <em>Demo units in pending requests</em>
                </article>
                <article className="admin-metric-card">
                  <span className="metric-icon green">✓</span>
                  <div><small>Workspace access</small><strong>Admin</strong></div>
                  <em>Loan review enabled</em>
                </article>
              </div>

              <section className="admin-card">
                <div className="admin-card-heading">
                  <div>
                    <span className="admin-section-eyebrow">REVIEW QUEUE</span>
                    <h2>Latest applications</h2>
                  </div>
                  <button className="admin-text-button" onClick={() => setSection("queue")}>
                    View all <span>→</span>
                  </button>
                </div>
                <LoanRows
                  requests={requests.slice(0, 4)}
                  busy={busy}
                  onReview={onReview}
                />
              </section>
            </>
          ) : section === "queue" ? (
            <>
              <div className="admin-page-heading">
                <div>
                  <span className="admin-section-eyebrow">APPLICATION MANAGEMENT</span>
                  <h1>Loan review queue</h1>
                  <p>Review each request before approving or declining it.</p>
                </div>
                <button className="admin-refresh-button" onClick={onRefresh}>↻ Refresh</button>
              </div>

              <section className="admin-card">
                <div className="admin-card-heading queue-heading">
                  <div>
                    <span className="admin-section-eyebrow">PENDING APPLICATIONS</span>
                    <h2>{requests.length} waiting for review</h2>
                  </div>
                  <label className="admin-search">
                    <span>⌕</span>
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search applicants"
                    />
                  </label>
                </div>
                <LoanRows requests={filteredRequests} busy={busy} onReview={onReview} />
              </section>
            </>
          ) : (
            <>
              <div className="admin-page-heading">
                <div>
                  <span className="admin-section-eyebrow">ACCOUNT MANAGEMENT</span>
                  <h1>User accounts</h1>
                  <p>Suspend or restore access to a customer’s demo account.</p>
                </div>
                <button className="admin-refresh-button" onClick={onRefresh}>↻ Refresh</button>
              </div>
              <section className="admin-card">
                <div className="admin-card-heading queue-heading">
                  <div>
                    <span className="admin-section-eyebrow">CUSTOMERS</span>
                    <h2>{users.length} {users.length === 1 ? "account" : "accounts"}</h2>
                  </div>
                  <label className="admin-search">
                    <span>⌕</span>
                    <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search users" />
                  </label>
                </div>
                <UserRows
                  users={users.filter((user) => [user.name, user.email, user.accountNumber].some((value) => value?.toLowerCase().includes(search.trim().toLowerCase())))}
                  busy={busy}
                  onToggleSuspension={onToggleSuspension}
                />
              </section>
            </>
          )}

          {notice && (
            <div className={"admin-notice " + (notice.type === "error" ? "error" : "success")}>
              <span>{notice.type === "error" ? "!" : "✓"}</span>
              {notice.text}
              <button onClick={onDismiss} aria-label="Dismiss">×</button>
            </div>
          )}

          <div className="admin-footnote">
            <span>DEMO ONLY</span>
            Approved requests update simulated balances. No real funds move.
          </div>
        </div>
      </main>
    </div>
  );
}
