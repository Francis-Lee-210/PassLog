<script>
  import { makeClient } from '$lib/js/http.js';
  import { goto } from '$app/navigation';
  
  const http = makeClient();
  
  // 导航链接
  const navLinks = [
    { name: '首页', path: '/', showWhenLoggedIn: true, showWhenLoggedOut: true },
    { name: '登录', path: '/login', showWhenLoggedIn: false, showWhenLoggedOut: true },
    { name: '注册', path: '/register', showWhenLoggedIn: false, showWhenLoggedOut: true },
    { name: '创建新文章', path: '/articles/new', showWhenLoggedIn: true, showWhenLoggedOut: false },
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
    // 先清除本地token（最关键的步骤）
    http.clearToken();
    
    try {
      // 尝试调用后端登出接口（可选）
      await http.post('/api/logout');
    } catch (err) {
      console.warn('登出接口调用失败，但已成功清除本地token:', err);
      // 即使接口调用失败，也继续执行重定向
    }
    
    // 强制页面重载以确保所有组件状态更新
    window.location.href = '/';
  }
</script>

<nav class="navigation">
  <div class="nav-container">
    <div class="logo">
      <a href="/">We Shall Pass</a>
    </div>
    <ul class="nav-links">
      {#each navLinks as link}
        {#if (isLoggedIn() && link.showWhenLoggedIn) || (!isLoggedIn() && link.showWhenLoggedOut)}
          <li class="nav-item">
            <a href={link.path} class="nav-link">{link.name}</a>
          </li>
        {/if}
      {/each}
      
      {#if isLoggedIn()}
        <li class="nav-item">
          <button class="logout-button" on:click={handleLogout}>登出</button>
        </li>
      {/if}
    </ul>
  </div>
</nav>

<style>
  .navigation {
    background-color: #fff;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    margin-bottom: 20px;
  }
  
  .nav-container {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  
  .logo a {
    text-decoration: none;
    color: #333;
    font-size: 1.5rem;
    font-weight: bold;
    padding: 15px 0;
  }
  
  .nav-links {
    list-style-type: none;
    padding: 0;
    margin: 0;
    display: flex;
    gap: 20px;
  }
  
  .nav-item {
    display: inline;
  }
  
  .nav-link {
    text-decoration: none;
    color: #333;
    padding: 15px 0;
    font-weight: 500;
    transition: color 0.3s;
  }
  
  .nav-link:hover {
    color: #4CAF50;
  }
  
  .logout-button {
    background: none;
    border: none;
    color: #333;
    padding: 15px 0;
    font-weight: 500;
    cursor: pointer;
    transition: color 0.3s;
  }
  
  .logout-button:hover {
    color: #f44336;
    background: none;
  }
</style>