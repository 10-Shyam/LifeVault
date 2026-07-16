import type { Metadata } from 'next';
import '@/styles/globals.css';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';

export const metadata: Metadata = {
  title: 'LifeVault | Your Health. Secured. Anytime. Anywhere.',
  description: 'LifeVault is a secure Emergency Medical QR System that allows patients to safely store their medical information and instantly share it with verified doctors during emergencies.',
  keywords: ['Emergency QR', 'Medical Records', 'Healthcare Vault', 'Emergency Contact Card', 'Doctor access audits', 'HIPAA compliant'],
  icons: {
    icon: '/favicon.ico',
  }
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect width=%22100%25%22 height=%22100%25%22 fill=%22%230F4C81%22 rx=%2220%22/><path d=%22M50 20V80M20 50H80%22 stroke=%22%232CB1BC%22 stroke-width=%2215%22 stroke-linecap=%22round%22/></svg>" />
      </head>
      <body>
        <Navbar />
        <main className="main-content">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
