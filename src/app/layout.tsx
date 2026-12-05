import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#F2F6FA',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export const metadata: Metadata = {
  title: '學測 AI 辭典 & 單字卡',
  description: '結合 AI 學測解析、情境克漏字與 FSRS 記憶演算法的雙語學習工具',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: '學測AI辭典',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-Hant-TW">
      <body className="antialiased">{children}</body>
    </html>
  );
}