// Minimal in-memory cookie jar for Banner's Set-Cookie drama.
export class CookieJar {
  constructor(initialCookies = {}) {
    this.cookies = new Map(Object.entries(initialCookies));
  }

  absorb(res) {
    for (const rawHeader of res.headers.getSetCookie?.() ?? []) {
      const [pair] = rawHeader.split(';');
      const eqIdx = pair.indexOf('=');
      if (eqIdx === -1) continue;
      const name = pair.slice(0, eqIdx).trim();
      const value = pair.slice(eqIdx + 1).trim();
      if (name) this.cookies.set(name, value);
    }
  }

  toCookieHeader() {
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }

  toObject() {
    return Object.fromEntries(this.cookies.entries());
  }

  get(name) {
    return this.cookies.get(name) ?? null;
  }
}

export function serializeCookies(cookieMap = {}) {
  return Object.entries(cookieMap)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

export function absorbResponseCookies(session, res) {
  if (!session?.cookies || !res?.headers?.getSetCookie) return;
  const jar = new CookieJar(session.cookies);
  jar.absorb(res);
  session.cookies = jar.toObject();
  session.jsessionId = jar.get('JSESSIONID');
}
