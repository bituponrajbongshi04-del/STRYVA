import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | ZYVORYN",
  description: "How ZYVORYN collects, uses, protects and handles account and connected YouTube data.",
};

const updated = "11 December 2026";

export default function PrivacyPage() {
  return <main className="legal-shell">
    <header className="legal-top"><a className="legal-brand" href="/"><img src="/zyvoryn-mark.svg" alt="" /> ZYVORYN</a><a href="/">Back to ZYVORYN</a></header>
    <article className="legal-content">
      <p className="legal-kicker">TRUST & TRANSPARENCY</p>
      <h1>Privacy Policy</h1>
      <p className="legal-lead">This policy explains how ZYVORYN handles information when you use the ZYVORYN creator workspace, sign in with Google, or connect a YouTube channel.</p>
      <p className="legal-updated">Last updated: {updated}</p>
      <h2>1. Who operates ZYVORYN</h2>
      <p>ZYVORYN is an independent creator-workspace project. For privacy questions, data requests or support, contact <a href="mailto:paysaathi.support@gmail.com">paysaathi.support@gmail.com</a>.</p>
      <h2>2. Information we collect</h2>
      <ul>
        <li><b>Account information:</b> information returned when you sign in with Google, such as your account identifier, email address, display name and profile image, where provided.</li>
        <li><b>Workspace information:</b> stream drafts, descriptions, visibility and schedule details you choose to save, plus optional profile details.</li>
        <li><b>YouTube connection information:</b> if you separately choose Connect YouTube, we access the YouTube channel information permitted by the consent screen, including channel ID, channel title, handle when available and channel-level statistics exposed by the YouTube API. If you separately enable YouTube Live, ZYVORYN can create/manage your live broadcasts and access the active live chat needed to display or send messages on your behalf.</li>
        <li><b>Technical information:</b> limited request, security and diagnostic information needed to operate, protect and troubleshoot the service.</li>
      </ul>
      <h2>3. How we use information</h2>
      <p>We use information to authenticate you, provide your private workspace, save your stream drafts, connect the YouTube channel you choose, display permitted channel information, maintain security and respond to support requests. We do not sell personal information or use Google user data for advertising.</p>
      <h2>4. Google and YouTube data</h2>
      <p>Google sign-in and YouTube connection are separate choices. Signing in does not grant Gmail access or YouTube channel access. Connecting YouTube for channel identity and totals requests read-only YouTube access. A separate, optional YouTube Live consent requests the YouTube management permission needed to create and manage live broadcasts and interact with the active live chat. You can decline this additional permission and continue using the read-only connection. ZYVORYN does not request Gmail mailbox access.</p>
      <p>When a YouTube connection is saved, OAuth tokens are handled on the server and encrypted before storage. They are not intentionally exposed to browser storage or other users. A live stream destination key returned by YouTube is shown only to the signed-in account owner and held in the current page session for copying to the encoder; ZYVORYN does not save that stream key in the account database. Live chat messages are retrieved only for the owner’s active broadcast, and a message is sent only when the owner submits it. We use Google/YouTube data only to provide the feature the user authorized, to maintain that connection, and for security and support. We do not sell Google user data, use it for targeted advertising, or share it except as needed to provide the service, comply with law, or protect the service and its users.</p>
      <p>ZYVORYN's use and transfer of information received from Google APIs adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">Google API Services User Data Policy</a>, including its Limited Use requirements.</p>
      <h2>5. Private profiles and visibility</h2>
      <p>ZYVORYN workspace profiles and saved stream information are private to the account owner. A connected YouTube handle may be stored as the identity for that private account, but ZYVORYN does not provide a public user directory or make private workspace profiles publicly searchable.</p>
      <h2>6. Service providers and sharing</h2>
      <p>ZYVORYN uses infrastructure providers, including Supabase for authentication and database services and Vercel for website hosting and application delivery. These providers process information on behalf of the service to operate it. We do not sell or rent personal information. Information may also be disclosed when legally required or when reasonably necessary to protect rights, safety and service integrity.</p>
      <h2>7. Storage, security and retention</h2>
      <p>We use access controls, database row-level security, encrypted handling of YouTube tokens and HTTPS-based connections where supported. No internet service can guarantee absolute security. We retain account and workspace information while needed to provide the service, meet legitimate operational and legal needs, resolve disputes and enforce our terms. Diagnostic records may be retained for a limited period for security and troubleshooting.</p>
      <h2>8. Your choices and deletion requests</h2>
      <p>You can choose whether to connect YouTube and can disconnect it from the Integrations area when that feature is available in your account. You can also revoke ZYVORYN's Google access from your <a href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer">Google Account connections</a>. To request access, correction or deletion of your ZYVORYN account information, email <a href="mailto:paysaathi.support@gmail.com?subject=ZYVORYN%20privacy%20request">paysaathi.support@gmail.com</a> from the account email and describe your request. We may need to verify account ownership before acting.</p>
      <h2>9. Children's privacy</h2>
      <p>ZYVORYN is not designed for children under 13, and we do not knowingly collect personal information from children under 13.</p>
      <h2>10. Changes to this policy</h2>
      <p>We may update this policy as ZYVORYN's features or legal requirements change. The updated date at the top indicates the latest revision. Material changes will be communicated through the service where appropriate.</p>
      <h2>11. Contact</h2>
      <p>For privacy questions or requests, contact <a href="mailto:paysaathi.support@gmail.com">paysaathi.support@gmail.com</a>.</p>
      <div className="legal-links"><a href="/terms">Terms of Service</a><a href="/support">Support</a><a href="/">Home</a></div>
    </article>
    <footer className="legal-footer">ZYVORYN · Made for creators. Built to go further.</footer>
  </main>;
}
