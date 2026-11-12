import '@/frontend/styles/globals.css';
import type { Metadata } from 'next';
import Navbar from '@/frontend/components/layout/Navbar';
import Footer from '@/frontend/components/layout/Footer';

export const metadata: Metadata = {
  title: 'Harohalli Industrial Association (HIA) | Building a Stronger Harohalli Industrial Community',
  description: 'Official portal of Harohalli Industrial Association (HIA) representing 450+ manufacturing, automotive, engineering, and logistics industries in KIADB Harohalli Industrial Area, Ramanagara District, Karnataka.',
  keywords: 'Harohalli Industrial Association, HIA, KIADB Harohalli, Ramanagara Industries, Industrial safety, MSME Karnataka',

  icons: {
    icon: '/hia-logo.jpeg',
    shortcut: '/hia-logo.jpeg',
    apple: '/hia-logo.jpeg',
  },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-white text-slate-800 antialiased">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
