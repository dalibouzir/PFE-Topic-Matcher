import type { Metadata } from 'next';
import { Space_Grotesk } from 'next/font/google';
import './globals.css';

const font = Space_Grotesk({ subsets: ['latin'], variable: '--font-display' });

export const metadata: Metadata = {
  title: 'PFE Topic Matcher',
  description: 'Match PFE topics to your profile and generate a ready-to-send email.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${font.variable} bg-sand text-ink antialiased`}>
        {children}
      </body>
    </html>
  );
}
