import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Our fridge', short_name: 'Our fridge', description: 'The family list of jobs around the house.',
    start_url: '/', display: 'standalone', background_color: '#BFE0DD', theme_color: '#D9EFEC',
    icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
  };
}
