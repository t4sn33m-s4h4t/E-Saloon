import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'E-Saloon — Skip the wait at the salon | Dhaka',
  description: 'Salon queue system for Dhaka. Salons register with location and pricelist, customers take a serial, see their approx wait time and a live timer. Pay offline at the salon.',
  icons: { icon: '/favicon.svg' },
  metadataBase: new URL('https://e-saloon.vercel.app'),
  openGraph: {
    title: 'E-Saloon — Skip the wait at the salon | Dhaka',
    description: 'Salon queue system for Dhaka. Salons register with location and pricelist, customers take a serial, see their approx wait time and a live timer. Pay offline at the salon.',
    url: 'https://e-saloon.vercel.app',
    siteName: 'E-Saloon',
    type: 'website',
    images: [
      {
        url: 'https://raw.githubusercontent.com/t4sn33m-s4h4t/E-Saloon/main/screenshot.png',
        width: 1280,
        height: 800,
        alt: 'E-Saloon — salon queue system for Dhaka',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'E-Saloon — Skip the wait at the salon | Dhaka',
    description: 'Salon queue system for Dhaka. Salons register with location and pricelist, customers take a serial, see their approx wait time and a live timer. Pay offline at the salon.',
    images: ['https://raw.githubusercontent.com/t4sn33m-s4h4t/E-Saloon/main/screenshot.png'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <a className="logo" href="/">✂ E-Saloon <span>ঢাকা</span></a>
          <nav>
            <a href="/">Find a Salon</a>
            <a href="/my-serial">My Serial</a>
            <a href="/register">Register Salon</a>
            <a href="/dashboard">Salon Dashboard</a>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <p>E-Saloon — skip the wait at the salon · Dhaka, Bangladesh · Pay offline at the salon</p>
          <p>সেলুনে অপেক্ষা নয় — সিরিয়াল নিন, সময় দেখুন, তারপর যান।</p>
        </footer>
      </body>
    </html>
  );
}
