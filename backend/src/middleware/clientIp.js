// Who's actually asking? In prod the app only listens on 127.0.0.1 behind Caddy, and Caddy overwrites the
// header (X-Real-IP) with the real client IP (Cloudflare's CF-Connecting-IP, trusted only from Cloudflare's ranges),
// so the header can't be spoofed. Without a configured header we use the socket address (dev, tests).
export function createClientIpResolver(headerName = null) {
  const header = headerName ? headerName.toLowerCase() : null;

  return function clientIp(req) {
    if (header) {
      const value = req.get(header);
      if (value) return value.split(',')[0].trim();
    }
    return req.socket?.remoteAddress ?? 'unknown';
  };
}
