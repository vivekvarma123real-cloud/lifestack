import type { Metadata, Viewport } from "next";

export const viewport:Viewport={width:"device-width",initialScale:1,viewportFit:"auto",interactiveWidget:"resizes-content"};
import "./globals.css";
import ThemeToggle from "../components/ThemeToggle";

export const metadata: Metadata = {
  title: "LifeStack",
  description: "Plan Goals. Build Habits. Transform Your Life.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.json"/>
        <meta name="theme-color" content="#06060f"/>
        <link rel="icon" type="image/png" sizes="32x32" href="/icons/mark-32.png"/>
        <link rel="apple-touch-icon" href="/apple-touch-icon.png"/>
        <meta name="apple-mobile-web-app-capable" content="yes"/>
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"/>
      </head>
      <body style={{ margin: 0, padding: 0, fontFamily: "'Inter', sans-serif", background: "var(--bg)" }}>
        <script dangerouslySetInnerHTML={{__html:`
          (function() {
            try {
              if (navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2) document.documentElement.dataset.lowPower = 'true';
              var saved = localStorage.getItem('ht-theme') || localStorage.getItem('lifestack-theme') || 'light';
              if (saved === 'dark') { 
                document.documentElement.classList.add('dark-theme'); 
                document.documentElement.removeAttribute('data-theme');
              } else {
                document.documentElement.setAttribute('data-theme', 'light');
              }
            } catch (e) {}
          })();
        `}}/>
        <script dangerouslySetInnerHTML={{__html:`const _ce=console.error.bind(console);console.error=(...a)=>{if(a[0]?.name==="AbortError"||String(a[0]).includes("Lock broken"))return;_ce(...a)};`}}/>
        <script dangerouslySetInnerHTML={{__html:`
          if ('serviceWorker' in navigator) {
            window.addEventListener('load', function() {
              navigator.serviceWorker.register('/sw.js').then(function(reg) {
                console.log('PWA ServiceWorker registered with scope: ', reg.scope);
              }, function(err) {
                console.log('PWA ServiceWorker registration failed: ', err);
              });
            });
          }
        `}}/>
        <ThemeToggle />
        {children}
      </body>
    </html>
  );
}
