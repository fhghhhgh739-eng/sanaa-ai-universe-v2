import type { Metadata } from 'next';
import './style.css';
export const metadata: Metadata = { title: 'SANAA AI ULTIMATE', description: 'Unified private AI workspace for learning, memory, research and development' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="ar" dir="rtl"><body>{children}</body></html>; }
