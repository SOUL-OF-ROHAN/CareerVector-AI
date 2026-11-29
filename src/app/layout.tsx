import type { Metadata } from 'next';
import './globals.css';
import { ToastProvider } from '@/components/ui/toast-provider';

export const metadata: Metadata = {
  title: 'CareerVector AI — Career Intelligence & Development Platform',
  description:
    'Transform career confusion into an explainable, adaptive, evidence-backed technology career journey.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#080D19] text-[#F8FAFC] antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
