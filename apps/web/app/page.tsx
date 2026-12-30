import Link from "next/link";

const features = [
  {
    title: "Inventory with FEFO",
    body: "Keep expiry dates and batch-level stock visible before they become a problem.",
  },
  {
    title: "GST-ready billing",
    body: "Create tax-correct invoices with a clear record of every stock movement.",
  },
  {
    title: "One workspace",
    body: "Give each branch and team member the access they need, without losing oversight.",
  },
];

export default function Home() {
  return (
    <main className="landing-page">
      <header className="landing-nav page-width">
        <Link className="brand" href="/" aria-label="LedgerPulse GST home">
          <span className="brand-mark" aria-hidden="true">LP</span>
          <span>LedgerPulse GST</span>
        </Link>
        <Link className="button button-secondary" href="/login">
          Sign in
        </Link>
      </header>

      <section className="landing-hero page-width">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            Billing and inventory, in sync
          </div>
          <h1>
            Run your business with <span>more clarity.</span>
          </h1>
          <p>
            A calmer way to manage stock, invoices, and GST across your shop,
            pharmacy, or distribution business.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" href="/login">
              Sign in to your workspace <span aria-hidden="true">→</span>
            </Link>
            <a className="button button-secondary" href="#features">
              Explore features
            </a>
          </div>
          <p className="hero-note">
            Built for Indian businesses that need accurate stock and tax records.
          </p>
        </div>

        <div className="preview-card" aria-label="Sample workspace preview">
          <div className="preview-top">
            <div>
              <small>WORKSPACE PREVIEW</small>
              <strong>Inventory overview</strong>
            </div>
            <span className="preview-status">All branches</span>
          </div>
          <div className="preview-metrics">
            <div className="preview-metric">
              <span>Stock batches</span>
              <strong>Trackable</strong>
            </div>
            <div className="preview-metric">
              <span>GST invoices</span>
              <strong>In one place</strong>
            </div>
          </div>
          <div className="preview-label-row">
            <strong>Stock at a glance</strong>
            <span>Expiry-aware</span>
          </div>
          <div className="preview-stock-list">
            <div className="preview-stock-row">
              <div className="stock-product">
                <span className="stock-icon" aria-hidden="true">01</span>
                <span>Batch tracking</span>
              </div>
              <span className="preview-muted">FEFO</span>
            </div>
            <div className="preview-stock-row">
              <div className="stock-product">
                <span className="stock-icon" aria-hidden="true">02</span>
                <span>Branch visibility</span>
              </div>
              <span className="preview-muted">Live records</span>
            </div>
          </div>
          <div className="preview-invoice">
            <div className="preview-invoice-row">
              <strong>Invoice workflow</strong>
              <span className="preview-status">GST ready</span>
            </div>
            <div className="preview-label-row" style={{ marginTop: 9 }}>
              Stock, taxes, and audit history stay connected.
            </div>
          </div>
        </div>
      </section>

      <section className="features page-width" id="features" aria-label="Platform features">
        {features.map((feature) => (
          <article className="feature-card" key={feature.title}>
            <strong>{feature.title}</strong>
            <p>{feature.body}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
