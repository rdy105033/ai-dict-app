import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '學測 AI 辭典 & 單字卡',
    short_name: '學測AI辭典',
    description: '結合 AI 學測解析、情境克漏字與 FSRS 記憶演算法的雙語學習工具',
    start_url: '/',
    display: 'standalone',
    background_color: '#F2F6FA',
    theme_color: '#F2F6FA',
    orientation: 'portrait',
    icons: [
      {
        src: '/icon',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  };
}