import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | ZYVORYN",
  description: "Terms for using the ZYVORYN creator workspace.",
};

export default function TermsPage() {
  return <main className="legal-shell">
    <header className="legal-top"><a className="legal-brand" href="/"><img src="/zyvoryn-mark.svg" alt="" /> ZYVORYN</a><a href="/">Back to ZYVORYN</a></header>
    <article className="legal-content">
      <p className="legal-kicker">SERVICE TERMS</p>
      <h1>Terms of Service</h1>
      <p className="legal-lead">These terms apply when you access or use ZYVORYN. By using the service, you agree to these terms.</p>
      <p className="legal-updated">Effective: 11 December 2026</p>
      <h2>1. About ZYVORYN</h2>
      <p>ZYVORYN is a creator workspace for preparing and managing streaming workflows. Features are being developed and may change. Some areas may be unavailable or marked as requiring a provider or integration.</p>
      <h2>2. Eligibility and account security</h2>
      <p>You must be legally able to enter into these terms. Keep your sign-in credentials and devices secure, provide accurate information and notify us if you believe your account has been accessed without permission. You are responsible for activity performed through your account, except where applicable law says otherwise.</p>
      <h2>3. Acceptable use</h2>
      <p>You must not use ZYVORYN to break the law, violate another person's rights, distribute malware, interfere with the service, bypass security controls, or access another person's account or data. You must have the rights and permissions needed for any content, audio, video or materials you use.</p>
      <h2>4. Connected services</h2>
      <p>Google sign-in and YouTube connection are optional and governed by Google's applicable terms and policies. When you connect a third-party service, you authorize the access described on that service's consent screen. YouTube channel read access and YouTube Live management are separate permissions; Live management is optional and may create broadcasts or send chat messages only when you request those actions. You can revoke third-party access through the relevant provider. ZYVORYN is not responsible for third-party services, their availability or their independent terms.</p>
      <h2>5. Content and workspace data</h2>
      <p>You retain ownership of content and materials you submit. You give ZYVORYN only the limited permission needed to store, process and display that material to provide the service. Your ZYVORYN workspace profile and saved drafts are private to your account; do not assume that content you publish through a connected third-party platform will remain private on that platform.</p>
      <h2>6. Feature availability and live broadcasting</h2>
      <p>ZYVORYN's browser studio may provide local camera or screen preview and local recording. These functions do not, by themselves, transmit a live broadcast. YouTube live broadcasting and chat require the relevant YouTube permissions, a compatible encoder, network access and an eligible channel. Creating a YouTube event does not itself start a broadcast; the encoder must connect and YouTube must confirm the broadcast state. You are responsible for the stream title, visibility, content, stream key security and compliance with YouTube rules. Never share your RTMP/RTMPS stream key. We will not represent a stream as live unless a connected provider confirms that state.</p>
      <h2>7. No guarantee; changes and interruptions</h2>
      <p>ZYVORYN is provided on an evolving, as-available basis. We may modify, suspend or discontinue features, perform maintenance or limit access to protect the service. To the extent permitted by law, we do not guarantee uninterrupted operation, error-free performance or that every planned feature will become available.</p>
      <h2>8. Suspension and termination</h2>
      <p>We may restrict or suspend access if reasonably necessary to protect users, comply with law, address misuse or maintain service security. You may stop using ZYVORYN at any time. For account-data deletion requests, contact <a href="mailto:paysaathi.support@gmail.com">paysaathi.support@gmail.com</a>.</p>
      <h2>9. Liability</h2>
      <p>To the extent permitted by applicable law, ZYVORYN and its operators are not liable for indirect, incidental, special or consequential losses, loss of profits, loss of data, or interruptions arising from use of the service. Nothing in these terms excludes liability that cannot legally be excluded or limits your mandatory consumer rights.</p>
      <h2>10. Changes to these terms</h2>
      <p>We may update these terms as the service develops. Continued use after updated terms are posted means you accept the revised terms, to the extent permitted by law.</p>
      <h2>11. Contact</h2>
      <p>Questions about these terms can be sent to <a href="mailto:paysaathi.support@gmail.com">paysaathi.support@gmail.com</a>.</p>
      <div className="legal-links"><a href="/privacy">Privacy Policy</a><a href="/support">Support</a><a href="/">Home</a></div>
    </article>
    <footer className="legal-footer">ZYVORYN · Made for creators. Built to go further.</footer>
  </main>;
}
