import { useEffect } from 'react';

export function useDynamicTab({ weight, running, hxReady, isDeviceOnline }) {
  // Update judul tab browser secara live
  useEffect(() => {
    const w = Number(weight || 0).toFixed(1);
    if (!isDeviceOnline) {
      document.title = `[OFFLINE] AkuraTix`;
    } else if (!hxReady) {
      document.title = `[HX ERR] AkuraTix`;
    } else if (running) {
      document.title = `▶ ${w}g • AkuraTix`;
    } else {
      document.title = `${w}g • AkuraTix`;
    }
  }, [weight, running, hxReady, isDeviceOnline]);

  // Update warna titik status di favicon tab browser
  useEffect(() => {
    const dotColor = !isDeviceOnline || !hxReady
      ? '#f43f5e'
      : running
      ? '#22c55e'
      : '#FFC700';

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <rect x="2" y="2" width="60" height="60" rx="14" fill="#111111" stroke="#FFC700" stroke-width="4"/>
        <path d="M12 32 H19 M45 32 H52 M32 10 V16 M32 48 V54" stroke="#FFC700" stroke-width="2.5" stroke-linecap="round" opacity="0.6"/>
        <text x="32" y="40" text-anchor="middle" font-family="monospace" font-weight="900" font-size="24" fill="#FFC700">AX</text>
        <circle cx="51" cy="13" r="7" fill="${dotColor}" stroke="#111111" stroke-width="2"/>
      </svg>
    `.trim();

    const href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = href;
  }, [running, hxReady, isDeviceOnline]);
}