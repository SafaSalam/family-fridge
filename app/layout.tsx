import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/figtree';
import '@fontsource-variable/grandstander';
import './globals.css';

export const metadata: Metadata = {
  title: 'Our fridge',
  description: 'The family list of jobs around the house.',
  appleWebApp: { capable: true, title: 'Our fridge', statusBarStyle: 'default' },
  icons: { icon: '/icon-192.png', apple: '/apple-icon.png' },
  referrer: 'same-origin',
};
export const viewport: Viewport = { themeColor: '#D9EFEC', viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
