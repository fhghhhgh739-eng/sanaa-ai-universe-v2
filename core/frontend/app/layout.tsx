import type { Metadata } from 'next';
import './style.css';
export const metadata: Metadata = { title: 'SANAA AI CORE', description: 'Private AI workspace' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="ar" dir="rtl"><body>{children}</body></html>; }
