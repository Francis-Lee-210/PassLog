// HTTP 封装（自动加 Authorization）
const TOKEN_KEY = 'token';

export function makeClient(fetchFn) {
  const f = fetchFn ?? fetch; // SSR 的 load 里传入，组件里用全局 fetch

  const getToken = () => {
    try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
  };

  async function request(url, opts = {}) {
    // 创建新的headers对象
    const headers = new Headers();
    
    // 添加token（如果存在）
    const token = getToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    
    // 对于JSON请求，设置Content-Type
    if (opts.method === 'POST' || opts.method === 'PUT') {
      headers.set('Content-Type', 'application/json');
    }
    
    // 合并传入的headers
    if (opts.headers) {
      opts.headers.forEach((value, key) => {
        headers.set(key, value);
      });
    }

    // 发送请求
    const res = await f(url, { ...opts, headers });
    
    // 处理响应
    const ct = res.headers.get('content-type') || '';
    const data = ct.includes('application/json') ? await res.json() : await res.text();

    if (!res.ok) {
      // 后端统一 {code,message}
      const err = typeof data === 'object' ? data : { code: 'HTTP_ERROR', message: String(data) };
      err.status = res.status;
      throw err;
    }
    return data;
  }

  return {
    get: (url) => request(url, { cache: 'no-store' }),
    post: (url, body) => {
      // 直接在post方法中处理，确保正确设置Content-Type和序列化数据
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
      // 注意：multipart 不能手动设置 Content-Type，让浏览器自动带 boundary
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