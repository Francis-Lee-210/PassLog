// HTTP wrapper (auto-adds Authorization)
const TOKEN_KEY = 'token';

export function makeClient(fetchFn) {
  const f = fetchFn ?? fetch; // Pass in SSR load, use global fetch in components

  const getToken = () => {
    try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
  };

  async function request(url, opts = {}) {
    // Create new headers object
    const headers = new Headers();

    // Add token (if exists)
    const token = getToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    // For JSON requests, set Content-Type
    if (opts.method === 'POST' || opts.method === 'PUT') {
      headers.set('Content-Type', 'application/json');
    }

    // Merge passed-in headers
    if (opts.headers) {
      opts.headers.forEach((value, key) => {
        headers.set(key, value);
      });
    }

    // Send request
    const res = await f(url, { ...opts, headers });

    // Handle response
    const ct = res.headers.get('content-type') || '';
    const data = ct.includes('application/json') ? await res.json() : await res.text();

    if (!res.ok) {
      // Backend returns unified {code,message}
      const err = typeof data === 'object' ? data : { code: 'HTTP_ERROR', message: String(data) };
      err.status = res.status;
      throw err;
    }
    return data;
  }

  return {
    get: (url) => request(url, { cache: 'no-store' }),
    post: (url, body) => {
      // Handle directly in post method, ensure correct Content-Type and serialize data
      const headers = new Headers();
      headers.set('Content-Type', 'application/json');
      return request(url, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(body)
      });
    },
    put: (url, body) => {
      const headers = new Headers();
      headers.set('Content-Type', 'application/json');
      return request(url, {
        method: 'PUT',
        headers: headers,
        body: JSON.stringify(body)
      });
    },
    del: (url) => request(url, { method: 'DELETE' }),
    upload: (url, formData) => {
      // Note: multipart cannot manually set Content-Type, let browser auto-add boundary
      const headers = new Headers();
      const token = getToken();
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return f(url, { method: 'POST', body: formData, headers }).then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const err = typeof data === 'object' ? data : { code: 'HTTP_ERROR', message: String(data) };
          err.status = res.status;
          throw err;
        }
        return data;
      });
    },
    setToken: (t) => localStorage.setItem(TOKEN_KEY, t),
    clearToken: () => localStorage.removeItem(TOKEN_KEY),
  };
}