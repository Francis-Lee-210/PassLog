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

<svelte:head>
  <title>登录</title>
</svelte:head>

<Navigation />

<div class="login-container">
  <h1 class="login-title">登录</h1>
  
  <form on:submit|preventDefault={handleLogin} class="login-form">
    <div class="form-group">
      <label for="username">用户名</label>
      <input
        type="text"
        id="username"
        bind:value={username}
        on:input={() => handleInputChange('username')}
        placeholder="请输入用户名"
        disabled={isLoading}
        class="form-input"
      />
      {#if usernameError}
        <div class="error-message">{usernameError}</div>
      {/if}
    </div>
    
    <div class="form-group">
      <label for="password">密码</label>
      <input
        type="password"
        id="password"
        bind:value={password}
        on:input={() => handleInputChange('password')}
        placeholder="请输入密码"
        disabled={isLoading}
        class="form-input"
      />
      {#if passwordError}
        <div class="error-message">{passwordError}</div>
      {/if}
    </div>
    
    {#if error}
      <div class="error-container">
        {error}
      </div>
    {/if}
  
    <button 
      type="submit" 
      disabled={isLoading}
      class="login-button"
    >
      {isLoading ? '登录中...' : '登录'}
    </button>
    
    <div class="register-link">
      还没有账号？<a href="/register">立即注册</a>
    </div>
  </form>
</div>

<style>
  .login-container {
    max-width: 400px;
    margin: 40px auto;
    padding: 20px;
    background-color: #f9f9f9;
    border-radius: 8px;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  }
  
  .login-title {
    text-align: center;
    color: #333;
    margin-bottom: 20px;
  }
  
  .login-form {
    display: flex;
    flex-direction: column;
    gap: 15px;
  }
  
  .form-group {
    display: flex;
    flex-direction: column;
  }
  
  .form-group label {
    margin-bottom: 5px;
    font-weight: bold;
    color: #555;
  }
  
  .form-input {
    padding: 10px;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 16px;
  }
  
  .form-input:focus {
    outline: none;
    border-color: #2196F3;
  }
  
  .error-message {
    color: red;
    font-size: 0.9em;
    margin-top: 5px;
  }
  
  .error-container {
    color: red;
    margin-top: 10px;
    padding: 8px;
    background-color: #ffebee;
    border-radius: 4px;
    text-align: center;
  }
  
  .login-button {
    padding: 10px;
    background-color: #4CAF50;
    color: white;
    border: none;
    border-radius: 4px;
    font-size: 16px;
    cursor: pointer;
    margin-top: 10px;
  }
  
  .login-button:hover {
    background-color: #45a049;
  }
  
  .login-button:disabled {
    background-color: #cccccc;
    cursor: not-allowed;
  }
  
  .register-link {
    text-align: center;
    margin-top: 15px;
  }
  
  .register-link a {
    color: #2196F3;
    text-decoration: none;
  }
  
  .register-link a:hover {
    text-decoration: underline;
  }
</style>
