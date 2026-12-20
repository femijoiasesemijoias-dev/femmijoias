declare global {
  interface Window {
    fbq: any;
  }
}

export const FB_PIXEL_ID = process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID || "123456789";

// Inicializa o Meta Pixel de forma segura no client-side
export const initPixel = () => {
  if (typeof window === "undefined") return;
  
  (function(f: any, b: any, e: any, v: any, n?: any, t?: any, s?: any) {
    if (f.fbq) return;
    n = f.fbq = function() {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = !0;
    n.version = '2.0';
    n.queue = [];
    t = b.createElement(e);
    t.async = !0;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

  window.fbq('init', FB_PIXEL_ID);
};

// Envia evento de PageView
export const pageview = () => {
  if (typeof window === "undefined" || !window.fbq) return;
  window.fbq('track', 'PageView');
};

// Envia eventos padrões do E-commerce (ex: AddToCart, InitiateCheckout, Purchase)
export const trackEvent = (name: string, options = {}) => {
  if (typeof window === "undefined" || !window.fbq) return;
  window.fbq('track', name, options);
};
