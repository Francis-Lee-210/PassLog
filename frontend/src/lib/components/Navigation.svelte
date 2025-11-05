<script>
  import { onMount } from 'svelte';
  import { makeClient } from '$lib/js/http.js';
  import NotificationDropdown from './NotificationDropdown.svelte';
  
  const http = makeClient();
  
  // 简单的导航链接
  const navLinks = [
    { name: 'Home', path: '/', showWhenLoggedIn: true, showWhenLoggedOut: true },
    { name: 'Login', path: '/login', showWhenLoggedIn: false, showWhenLoggedOut: true },
    { name: 'Register', path: '/register', showWhenLoggedIn: false, showWhenLoggedOut: true },
    { name: 'Profile', path: '/profile', showWhenLoggedIn: true, showWhenLoggedOut: false }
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
    // 先清除本地token（最关键的步骤）
    http.clearToken();
    
    try {
      // 尝试调用后端登出接口（可选）
      await http.post('/api/logout');
    } catch (err) {
      console.warn('Logout API call failed, but local token cleared successfully:', err);
      // 即使接口调用失败，也继续执行重定向
    }
    
    // 强制页面重载以确保所有组件状态更新
    window.location.href = '/';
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
      <li class="notification-container">
        <NotificationDropdown />
      </li>
      <li>
        <button on:click={handleLogout}>Logout</button>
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
    position: relative;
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
  
  /* 通知容器样式 */
  .notification-container {
    position: relative;
    display: inline-block;
    z-index: 9999;
  }
</style>