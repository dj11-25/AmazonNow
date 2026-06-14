import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "IntentCart — Shop Outcomes, Not Products",
  description: "AI-powered intent commerce. Describe what you need, get a complete basket in seconds.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen" style={{ background: 'var(--bg)', color: 'var(--text)' }}>
        <Navbar />
        <main>{children}</main>
        <footer style={{ borderTop: '1px solid var(--border)', marginTop: '80px', padding: '28px 20px', textAlign: 'center' }}>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            © 2026 IntentCart &nbsp;·&nbsp; Amazon HackOn 2026 &nbsp;·&nbsp;
            <span className="gradient-text" style={{ fontWeight: 600 }}> Shop outcomes, not products.</span>
          </p>
        </footer>
      </body>
    </html>
  );
}
