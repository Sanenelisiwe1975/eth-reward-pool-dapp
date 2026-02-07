import type { Metadata } from 'next';
import { Providers } from './providers';
import './globals.css';

export const metadata: Metadata = {
  title: 'ETH Reward Pool',
  description: 'Decentralized reward pool with automated distribution',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <div className="grain"></div>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
