"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1";

interface Branch {
  id: string;
  name: string;
}

interface Batch {
  id: string;
  expiryDate: string;
  quantityOnHand: number;
  reservedQuantity: number;
  product?: { name?: string };
  branch?: { name?: string };
}

interface Invoice {
  id: string;
  number: string;
  total: number | string;
  status: string;
  createdAt: string;
  customer?: { name?: string };
}

interface Notification {
  id: string;
  title: string;
  body: string;
  createdAt?: string;
}

interface DashboardData {
  branches: Branch[];
  batches: Batch[];
  invoices: Invoice[];
  notifications: Notification[];
}

const emptyData: DashboardData = {
  branches: [],
  batches: [],
  invoices: [],
  notifications: [],
};

function formatAmount(value: number | string) {
  const amount = Number(value);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

async function getData<T>(path: string, token: string): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    let message = `Request failed (${response.status}).`;
    if (data && typeof data === "object" && "error" in data) {
      const apiError = data.error;
      if (
        apiError &&
        typeof apiError === "object" &&
        "message" in apiError &&
        typeof apiError.message === "string"
      ) {
        message = apiError.message;
      }
    }
    throw new Error(message);
  }
  return data as T;
}

export default function Dashboard() {
  const [token, setToken] = useState("");
  const [account, setAccount] = useState("");
  const [authReady, setAuthReady] = useState(false);
  const [data, setData] = useState<DashboardData>(emptyData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const storedToken = localStorage.getItem("ledgerpulse.access");
    if (!storedToken) {
      window.location.replace("/login");
      return;
    }
    setToken(storedToken);
    setAccount(localStorage.getItem("ledgerpulse.user") ?? "");
    setAuthReady(true);
  }, []);

  useEffect(() => {
    if (!token) return;
    let active = true;
    setLoading(true);
    setError("");

    Promise.all([
      getData<Branch[]>("/data/branches", token),
      getData<Batch[]>("/data/batches?expiringDays=90", token),
      getData<Invoice[]>("/data/invoices", token),
      getData<Notification[]>("/data/notifications", token),
    ])
      .then(([branches, batches, invoices, notifications]) => {
        if (active) setData({ branches, batches, invoices, notifications });
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : "Unable to load workspace data.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token, attempt]);

  const issuedValue = useMemo(
    () => data.invoices
      .filter((invoice) => invoice.status === "ISSUED")
      .reduce((sum, invoice) => sum + (Number(invoice.total) || 0), 0),
    [data.invoices],
  );

  function signOut() {
    localStorage.removeItem("ledgerpulse.access");
    localStorage.removeItem("ledgerpulse.refresh");
    localStorage.removeItem("ledgerpulse.user");
    window.location.assign("/login");
  }

  if (!authReady) {
    return (
      <main className="dashboard-loading" aria-live="polite">
        <div className="loading-card">
          <span className="loading-spinner" aria-hidden="true" />
          Checking your workspace…
        </div>
      </main>
    );
  }

  return (
    <main className="dashboard-page">
      <header className="dashboard-topbar">
        <div className="dashboard-topbar-inner page-width">
          <Link className="brand" href="/" aria-label="LedgerPulse GST home">
            <span className="brand-mark" aria-hidden="true">LP</span>
            <span>LedgerPulse GST</span>
          </Link>
          <nav className="dashboard-nav" aria-label="Workspace sections">
            <a aria-current="page" href="#overview">Overview</a>
            <a href="#invoices">Invoices</a>
            <a href="#inventory">Inventory</a>
            <a href="#activity">Activity</a>
          </nav>
          <div className="account-actions">
            {account && <span className="account-name">{account}</span>}
            <button className="button button-secondary button-small" onClick={signOut} type="button">
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="dashboard-main page-width" id="overview">
        <div className="dashboard-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-dot" aria-hidden="true" /> Workspace overview</div>
            <h1>Good to see you.</h1>
            <p>Here’s what’s happening across your business.</p>
          </div>
          <div className="dashboard-date">{formatDate(new Date().toISOString())}</div>
        </div>

        {error && (
          <div className="dashboard-error" role="alert">
            <p>{error} Check your connection and API settings, then try again.</p>
            <button
              className="button button-secondary button-small"
              disabled={loading}
              onClick={() => setAttempt((value) => value + 1)}
              type="button"
            >
              {loading ? "Retrying…" : "Retry"}
            </button>
          </div>
        )}

        <section className="kpi-grid" aria-label="Workspace summary">
          <article className="kpi-card">
            <div className="kpi-top"><span className="kpi-label">Branches</span><span className="kpi-icon" aria-hidden="true">BR</span></div>
            <div className="kpi-value">{loading ? "—" : data.branches.length}</div>
            <div className="kpi-caption">Connected to this workspace</div>
          </article>
          <article className="kpi-card">
            <div className="kpi-top"><span className="kpi-label">Batches to review</span><span className="kpi-icon" aria-hidden="true">FE</span></div>
            <div className="kpi-value">{loading ? "—" : data.batches.length}</div>
            <div className="kpi-caption">Expiring within 90 days</div>
          </article>
          <article className="kpi-card">
            <div className="kpi-top"><span className="kpi-label">Invoices</span><span className="kpi-icon" aria-hidden="true">IN</span></div>
            <div className="kpi-value">{loading ? "—" : data.invoices.length}</div>
            <div className="kpi-caption">Issued and recorded</div>
          </article>
          <article className="kpi-card">
            <div className="kpi-top"><span className="kpi-label">Issued value</span><span className="kpi-icon" aria-hidden="true">₹</span></div>
            <div className="kpi-value">{loading ? "—" : formatAmount(issuedValue)}</div>
            <div className="kpi-caption">Total of issued invoices</div>
          </article>
        </section>

        <div className="dashboard-grid">
          <section className="panel" id="invoices">
            <div className="panel-heading">
              <div>
                <h2>Recent invoices</h2>
                <p>Your latest billing activity</p>
              </div>
              <span className="panel-link">{data.invoices.length} total</span>
            </div>
            {data.invoices.length === 0 && !loading ? (
              <div className="empty-state">Invoices will appear here when they’re created.</div>
            ) : (
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr><th>Invoice</th><th>Date</th><th>Amount</th><th>Status</th><th>PDF</th></tr>
                  </thead>
                  <tbody>
                    {(loading ? [] : data.invoices.slice(0, 8)).map((invoice) => (
                      <tr key={invoice.id}>
                        <td>
                          <span className="invoice-number">{invoice.number}</span>
                          {invoice.customer?.name && <span className="invoice-customer">{invoice.customer.name}</span>}
                        </td>
                        <td>{formatDate(invoice.createdAt)}</td>
                        <td>{formatAmount(invoice.total)}</td>
                        <td><span className={`status-pill status-${invoice.status.toLowerCase()}`}>{invoice.status}</span></td>
                        <td>
                          <a
                            className="pdf-link"
                            href={`${API}/data/invoices/${encodeURIComponent(invoice.id)}/pdf`}
                            rel="noreferrer"
                            target="_blank"
                          >
                            Open
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {loading && <div className="empty-state">Loading invoice records…</div>}
              </div>
            )}
          </section>

          <section className="panel" id="activity">
            <div className="panel-heading">
              <div>
                <h2>Notifications</h2>
                <p>Updates for your workspace</p>
              </div>
            </div>
            {data.notifications.length === 0 && !loading ? (
              <div className="empty-state">You’re all caught up. New updates will appear here.</div>
            ) : (
              <div className="activity-list">
                {(loading ? [] : data.notifications.slice(0, 5)).map((notification) => (
                  <article className="activity-item" key={notification.id}>
                    <span className="activity-icon" aria-hidden="true">!</span>
                    <div>
                      <strong>{notification.title}</strong>
                      <p>{notification.body}</p>
                      {notification.createdAt && <time>{formatDate(notification.createdAt)}</time>}
                    </div>
                  </article>
                ))}
                {loading && <div className="empty-state">Loading notifications…</div>}
              </div>
            )}
          </section>
        </div>

        <section className="panel inventory-panel" id="inventory">
          <div className="panel-heading">
            <div>
              <h2>Expiry watch</h2>
              <p>Batch-level stock approaching its expiry date</p>
            </div>
            <span className="panel-link">{data.batches.length} batches</span>
          </div>
          {data.batches.length === 0 && !loading ? (
            <div className="empty-state">No batches need review right now.</div>
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr><th>Product</th><th>Branch</th><th>Expiry date</th><th>Available stock</th><th>Review</th></tr>
                </thead>
                <tbody>
                  {(loading ? [] : data.batches.slice(0, 8)).map((batch) => (
                    <tr key={batch.id}>
                      <td className="invoice-number">{batch.product?.name ?? "Product"}</td>
                      <td>{batch.branch?.name ?? "Branch"}</td>
                      <td>{formatDate(batch.expiryDate)}</td>
                      <td>{Math.max(0, batch.quantityOnHand - batch.reservedQuantity)}</td>
                      <td><span className="status-pill status-credited">Review</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {loading && <div className="empty-state">Loading batch records…</div>}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
