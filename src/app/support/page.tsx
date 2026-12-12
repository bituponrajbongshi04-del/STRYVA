import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Support | ZYVORYN",
  description: "Contact ZYVORYN support for account, Google sign-in and YouTube connection help.",
};

export default function SupportPage() {
  return <main className="legal-shell">
    <header className="legal-top"><a className="legal-brand" href="/"><img src="/zyvoryn-mark.svg" alt="" /> ZYVORYN</a><a href="/">Back to ZYVORYN</a></header>
    <article className="legal-content support-content">
      <p className="legal-kicker">WE'RE HERE TO HELP</p>
      <h1>ZYVORYN Support</h1>
      <p className="legal-lead">Need help with your account, Google sign-in, YouTube connection or creator workspace? Send us an email and include enough detail for us to investigate.</p>
      <section className="support-card">
        <span>SUPPORT EMAIL</span>
        <a className="support-email" href="mailto:paysaathi.support@gmail.com">paysaathi.support@gmail.com</a>
        <p>For account-specific requests, write from the email address associated with your ZYVORYN account. Never send passwords, OAuth client secrets, verification codes or access tokens.</p>
        <a className="support-cta" href="mailto:paysaathi.support@gmail.com?subject=ZYVORYN%20Support%20Request">Email ZYVORYN Support ↗</a>
      </section>
      <h2>What to include</h2>
      <ul><li>The email address used to sign in (do not include passwords).</li><li>Which page or feature you were using.</li><li>The exact error message and approximate time it occurred.</li><li>A screenshot with private information hidden, if it helps explain the issue.</li></ul>
      <h2>Important security note</h2>
      <p>ZYVORYN support will never need your Google password, one-time password, OAuth client secret or YouTube access token. Do not share these with anyone.</p>
      <div className="legal-links"><a href="/privacy">Privacy Policy</a><a href="/terms">Terms of Service</a><a href="/">Home</a></div>
    </article>
    <footer className="legal-footer">ZYVORYN · Made for creators. Built to go further.</footer>
  </main>;
}
