<script>
  import { makeClient } from '$lib/js/http.js';
  import { goto } from '$app/navigation';
  
  const http = makeClient();
  
  // 简单的导航链接
  const navLinks = [
    { name: '首页', path: '/', showWhenLoggedIn: true, showWhenLoggedOut: true },
    { name: '登录', path: '/login', showWhenLoggedIn: false, showWhenLoggedOut: true },
    { name: '注册', path: '/register', showWhenLoggedIn: false, showWhenLoggedOut: true },
    { name: '个人资料', path: '/profile', showWhenLoggedIn: true, showWhenLoggedOut: false }
  ];
  
  // 检查是否已登录
  function isLoggedIn() {
    try {
      return !!localStorage.getItem('token');
    } catch {
      return false;
    }
  }
  
  // 登出功能
  async function handleLogout() {
    try {
      // 调用后端登出接口
      await http.post('/api/logout');
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      // 清除本地token
      http.clearToken();
      // 重定向到首页
      goto('/');
    }
  }
</script>

<nav>
  <ul>
    {#each navLinks as link}
      {#if (isLoggedIn() && link.showWhenLoggedIn) || (!isLoggedIn() && link.showWhenLoggedOut)}
        <li>
          <a href={link.path}>{link.name}</a>
        </li>
      {/if}
    {/each}
    
    {#if isLoggedIn()}
      <li>
        <button on:click={handleLogout}>登出</button>
      </li>
    {/if}
  </ul>
</nav>

<style>
  nav {
    margin-bottom: 20px;
    padding: 10px 0;
    border-bottom: 1px solid #ddd;
  }
  
  ul {
    list-style-type: none;
    padding: 0;
    margin: 0;
    display: flex;
    gap: 15px;
  }
  
  li {
    display: inline;
  }
  
  a {
    text-decoration: none;
    color: #333;
    padding: 5px 10px;
  }
  
  a:hover {
    color: #0070f3;
  }
  
  button {
    background: none;
    border: 1px solid #ddd;
    padding: 5px 10px;
    cursor: pointer;
  }
  
  button:hover {
    background-color: #f0f0f0;
  }
</style>