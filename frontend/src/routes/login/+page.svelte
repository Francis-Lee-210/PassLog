<script>
  import { makeClient } from '$lib/js/http.js';
  import urls from '$lib/js/api-urls.js';
  import { goto } from '$app/navigation';
  import Navigation from '$lib/components/Navigation.svelte';
  
  const http = makeClient();
  
  let username = '';
  let password = '';
  let error = '';
  let isLoading = false;
  let usernameError = '';
  let passwordError = '';
  
  // 处理输入变化，清除对应字段的错误提示
  function handleInputChange(field) {
    if (field === 'username') {
      usernameError = '';
      // 如果两个字段都没有错误，清除总错误
      if (!passwordError) {
        error = '';
      }
    } else if (field === 'password') {
      passwordError = '';
      // 如果两个字段都没有错误，清除总错误
      if (!usernameError) {
        error = '';
      }
    }
  }
  
  // 自动聚焦到有错误的字段
  function focusOnErrorField() {
    if (usernameError) {
      document.getElementById('username')?.focus();
    } else if (passwordError) {
      document.getElementById('password')?.focus();
    }
  }
  
  async function handleLogin() {
    // 重置错误状态
    error = '';
    usernameError = '';
    passwordError = '';
    
    // 基本验证
    if (!username) {
      usernameError = '请输入用户名';
    }
    
    if (!password) {
      passwordError = '请输入密码';
    }
    
    if (!username || !password) {
      if (!error) {
        error = '请填写所有必填字段';
      }
      focusOnErrorField();
      return;
    }
    
    try {
      isLoading = true;
      
      const response = await http.post(urls.auth.login, {
        username,
        password
      });
      
      if (response.token) {
        http.setToken(response.token);
        goto('/');
      }
    } catch (err) {
      console.error('Login error:', err);
      
      // 根据错误类型提供更具体的提示
      // 注意：HTTP客户端直接在错误对象上设置了status属性
      if (err.status === 401) {
        // 用户名或密码错误，使用更友好的提示
        error = '用户名或密码错误，请重试';
        passwordError = '密码不正确，请重新输入';
        // 清空密码字段
        password = '';
      } else if (err.status === 422) {
        error = '请完整填写用户名和密码';
      } else if (err.status === 500) {
        error = '服务器错误，请稍后再试';
      } else if (err.message) {
        // 使用服务器返回的错误消息
        error = `登录失败: ${err.message}`;
      } else {
        // 网络错误或其他错误
        error = '登录失败，请稍后再试';
      }
      
      focusOnErrorField();
    } finally {
      isLoading = false;
    }
  }
</script>

<<<<<<< HEAD
<svelte:head>
  <title>登录</title>
</svelte:head>

<Navigation />

<h1>登录</h1>

<form on:submit|preventDefault={handleLogin}>
  <div>
    <label for="username">用户名</label>
    <input
      type="text"
      id="username"
      bind:value={username}
      on:input={() => handleInputChange('username')}
      placeholder="请输入用户名"
      disabled={isLoading}
    />
    {#if usernameError}
      <div style="color: red; font-size: 0.9em;">{usernameError}</div>
    {/if}
  </div>
  
  <div>
    <label for="password">密码</label>
    <input
      type="password"
      id="password"
      bind:value={password}
      on:input={() => handleInputChange('password')}
      placeholder="请输入密码"
      disabled={isLoading}
    />
    {#if passwordError}
      <div style="color: red; font-size: 0.9em;">{passwordError}</div>
    {/if}
  </div>
  
  {#if error}
    <div style="color: red; margin-top: 10px; padding: 8px; background-color: #ffebee; border-radius: 4px;">
      {error}
    </div>
  {/if}
  
  <button type="submit" disabled={isLoading} style="margin-top: 15px;">
    {isLoading ? '登录中...' : '登录'}
  </button>
</form>

<p>还没有账号？<a href="/register">立即注册</a></p>
=======
<!-- 登录页面 -->
<svelte:head><title>Login</title></svelte:head>

<h1>Login</h1>

<form on:submit|preventDefault={handleLogin}>
  <input bind:value={username} placeholder="Username" required />
  <input bind:value={password} type="password" placeholder="Password" required />
  <button type="submit">Login</button>
</form>

{#if msg}<p style="color:red">{msg}</p>{/if}

<style>
  form {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    max-width: 300px;
  }
</style>
>>>>>>> feat/articles-crud-jessie
