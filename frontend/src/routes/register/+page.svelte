<script>
  import { onMount } from 'svelte';
  import { makeClient } from '$lib/js/http.js';
  import urls from '$lib/js/api-urls.js';
  import { goto } from '$app/navigation';
  import Navigation from '$lib/components/Navigation.svelte';
  
  // 导入表单验证工具
  import {
    checkPasswordStrength,
    validatePasswords,
    validateRequiredFields,
    sanitizeInput,
    saveFormState,
    restoreFormState,
    clearFormState
  } from '$lib/js/form-validators.js';
  
  const http = makeClient();
  const FORM_ID = 'user_register_form';
  
  // 表单数据
  let username = '';
  let password = '';
  let confirmPassword = '';
  let real_name = '';
  let birthday = '';
  let bio = '';
  let avatarFile = null;
  let avatarPreview = '';
  
  // 状态和错误
  let error = '';
  let success = '';
  let isLoading = false;
  let isSubmitting = false; // 用于防止重复提交
  let usernameStatus = ''; // 'checking', 'available', 'taken', ''
  let passwordMatch = true;
  let avatarError = '';
  let passwordStrength = { strength: 0, message: '', color: '#ccc', feedback: [], isValid: false };
  
  // 组件挂载时尝试恢复表单状态
  onMount(() => {
    const savedState = restoreFormState(FORM_ID);
    if (savedState) {
      username = savedState.username || '';
      real_name = savedState.real_name || '';
      birthday = savedState.birthday || '';
      bio = savedState.bio || '';
    }
    
    // 为用户名输入框设置焦点
    document.getElementById('username')?.focus();
  });
  
  // 监听表单字段变化，保存状态
  function handleFormChange() {
    saveFormState(FORM_ID, {
      username,
      real_name,
      birthday,
      bio
    });
  }
  
  // 检查用户名唯一性
  async function checkUsername() {
    if (!username.trim()) {
      usernameStatus = '';
      return;
    }
    
    try {
      usernameStatus = 'checking';
      await http.get(urls.users.checkUsername(username));
      usernameStatus = 'available';
    } catch (err) {
      usernameStatus = 'taken';
    }
  }
  
  // 处理密码输入，更新密码强度和匹配状态
  function handlePasswordInput() {
    passwordStrength = checkPasswordStrength(password);
    passwordMatch = validatePasswords(password, confirmPassword);
    handleFormChange();
  }
  
  // 处理确认密码输入，更新匹配状态
  function handleConfirmPasswordInput() {
    passwordMatch = validatePasswords(password, confirmPassword);
  }
  
  // 处理其他表单字段输入
  function handleInputChange() {
    handleFormChange();
  }
  
  // 处理头像文件选择和验证
  function handleAvatarChange(event) {
    const file = event.target.files[0];
    if (!file) {
      avatarFile = null;
      avatarPreview = '';
      avatarError = '';
      return;
    }
    
    // 验证文件类型
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      avatarError = '请选择JPG、PNG或WEBP格式的图片';
      avatarFile = null;
      avatarPreview = '';
      return;
    }
    
    // 验证文件大小（限制为10MB）
    if (file.size > 10 * 1024 * 1024) {
      avatarError = '文件大小不能超过10MB';
      avatarFile = null;
      avatarPreview = '';
      return;
    }
    
    // 设置文件并创建预览
    avatarFile = file;
    avatarError = '';
    
    const reader = new FileReader();
    reader.onload = (e) => {
      avatarPreview = e.target.result;
    };
    reader.readAsDataURL(file);
  }
  
  // 清除头像选择
  function clearAvatar() {
    avatarFile = null;
    avatarPreview = '';
    avatarError = '';
    // 重置文件输入框
    document.getElementById('avatar').value = '';
  }
  
  // 处理表单验证错误，自动聚焦到第一个错误字段
  function focusOnFirstError() {
    // 按照表单字段顺序检查错误
    if (usernameStatus === 'taken') {
      document.getElementById('username')?.focus();
    } else if (!passwordStrength.isValid) {
      document.getElementById('password')?.focus();
    } else if (!passwordMatch) {
      document.getElementById('confirmPassword')?.focus();
    } else if (!username.trim()) {
      document.getElementById('username')?.focus();
    } else if (!real_name.trim()) {
      document.getElementById('real_name')?.focus();
    } else if (!birthday) {
      document.getElementById('birthday')?.focus();
    }
  }
  
  // 提交注册表单
  async function handleRegister() {
    // 防止重复提交
    if (isSubmitting) {
      return;
    }
    
    // 清理输入字段
    const sanitizedUsername = sanitizeInput(username);
    const sanitizedRealName = sanitizeInput(real_name);
    const sanitizedBio = sanitizeInput(bio);
    
    // 验证必填字段
    const requiredValidation = validateRequiredFields(
      { username: sanitizedUsername, password, confirmPassword: confirmPassword, real_name: sanitizedRealName, birthday },
      ['username', 'password', 'confirmPassword', 'real_name', 'birthday']
    );
    
    if (!requiredValidation.isValid) {
      error = requiredValidation.errorMessage;
      focusOnFirstError();
      return;
    }
    
    // 验证密码强度
    if (!passwordStrength.isValid) {
      error = '密码强度不足，请按照提示增强密码安全性';
      focusOnFirstError();
      return;
    }
    
    if (!passwordMatch) {
      error = '两次输入的密码不匹配';
      focusOnFirstError();
      return;
    }
    
    if (usernameStatus === 'taken') {
      error = '用户名已被使用，请选择其他用户名';
      focusOnFirstError();
      return;
    }
    
    if (avatarError) {
      error = avatarError;
      return;
    }
    
    try {
      isLoading = true;
      isSubmitting = true; // 设置提交状态，防止重复提交
      error = '';
      success = '';
      
      // 创建FormData来处理文件上传
      const formData = new FormData();
      formData.append('username', sanitizedUsername);
      formData.append('password', password);
      formData.append('real_name', sanitizedRealName);
      formData.append('birthday', birthday);
      if (sanitizedBio) formData.append('bio', sanitizedBio);
      if (avatarFile) formData.append('profilePic', avatarFile);
      
      // 调试信息
      console.log('准备发送注册数据，包含头像文件:', avatarFile ? avatarFile.name : '无头像');
      console.log('API URL:', urls.auth.register);
      
      // 使用upload方法发送FormData
      const response = await http.upload(urls.auth.register, formData);
      console.log('注册请求成功，响应:', response);
      
      // 注册成功后直接登录
      if (response.token) {
        // 保存令牌到本地存储
        localStorage.setItem('token', response.token);
        // 清除保存的表单状态
        clearFormState(FORM_ID);
        
        success = '注册成功！正在跳转...';
        
        // 延迟跳转，让用户看到成功消息
        setTimeout(() => {
          goto('/profile');
        }, 1500);
      } else {
        // 如果没有返回token，跳转到登录页
        success = '注册成功！请登录';
        setTimeout(() => {
          goto('/login');
        }, 2000);
      }
      
    } catch (err) {
      console.error('Registration error:', err);
      
      // 增强错误处理
      if (err.response) {
        // 服务器返回错误
        if (err.response.status === 409) {
          error = '用户名已存在，请选择其他用户名';
          usernameStatus = 'taken';
        } else if (err.response.status === 400) {
          error = '请求参数错误，请检查输入';
        } else if (err.response.status === 500) {
          error = '服务器错误，请稍后重试';
        } else {
          error = `注册失败: ${err.message || '未知错误'}`;
        }
      } else if (err.request) {
        // 网络错误
        error = '网络连接错误，请检查网络连接后重试';
      } else {
        // 其他错误
        error = `注册失败: ${err.message || '未知错误'}`;
      }
      
      focusOnFirstError();
    } finally {
      isLoading = false;
      isSubmitting = false; // 重置提交状态
    }
  }
</script>

<svelte:head>
  <title>注册</title>
</svelte:head>

<Navigation />

<div class="register-container">
  <h1 class="register-title">用户注册</h1>
  
  <form on:submit|preventDefault={handleRegister} enctype="multipart/form-data" class="register-form">
    <div class="form-group">
      <label for="username">用户名 *</label>
      <input
        type="text"
        id="username"
        bind:value={username}
        on:blur={checkUsername}
        on:input={handleInputChange}
        placeholder="请输入用户名"
        disabled={isSubmitting}
        autofocus
        class="form-input"
      />
      {#if usernameStatus === 'checking'}
        <div class="status-message checking">检查中...</div>
      {:else if usernameStatus === 'available'}
        <div class="status-message success">用户名可用</div>
      {:else if usernameStatus === 'taken'}
        <div class="status-message error">用户名已被使用</div>
      {/if}
    </div>
    
    <div class="form-group">
      <label for="password">密码 *</label>
      <input
        type="password"
        id="password"
        bind:value={password}
        on:input={handlePasswordInput}
        placeholder="请输入密码（至少8位，包含大小写字母、数字和特殊字符）"
        disabled={isSubmitting}
        class="form-input"
      />
      
      <!-- 密码强度指示器 -->
      {#if passwordStrength.strength > 0}
        <div class="password-strength-container">
          <div class="strength-label" style="color: {passwordStrength.color};">
            {passwordStrength.message}
          </div>
          
          <!-- 密码强度进度条 -->
          <div class="strength-bar">
            <div 
              class="strength-progress"
              style={`width: ${passwordStrength.strength * 20}%; background-color: ${passwordStrength.color};`}
            ></div>
          </div>
          
          <!-- 密码强度反馈 -->
          <div class="strength-feedback">
            {#each passwordStrength.feedback as item}
              <div class={item.startsWith('✓') ? 'feedback-success' : 'feedback-error'}>
                {item}
              </div>
            {/each}
          </div>
        </div>
      {/if}
    </div>
    
    <div class="form-group">
      <label for="confirmPassword">确认密码 *</label>
      <input
        type="password"
        id="confirmPassword"
        bind:value={confirmPassword}
        on:input={handleConfirmPasswordInput}
        placeholder="请再次输入密码"
        disabled={isSubmitting}
        class="form-input"
      />
      {#if confirmPassword && !passwordMatch}
        <div class="status-message error">密码不匹配</div>
      {/if}
    </div>
    
    <div class="form-group">
      <label for="real_name">真实姓名 *</label>
      <input
        type="text"
        id="real_name"
        bind:value={real_name}
        on:input={handleInputChange}
        placeholder="请输入真实姓名"
        disabled={isSubmitting}
        class="form-input"
      />
    </div>
    
    <div class="form-group">
      <label for="birthday">出生日期 *</label>
      <input
        type="date"
        id="birthday"
        bind:value={birthday}
        on:input={handleInputChange}
        disabled={isSubmitting}
        class="form-input"
      />
    </div>
    
    <div class="form-group">
      <label for="bio">个人简介</label>
      <textarea
        id="bio"
        bind:value={bio}
        on:input={handleInputChange}
        placeholder="请输入个人简介"
        rows="3"
        disabled={isSubmitting}
        class="form-input"
      ></textarea>
    </div>
    
    <div class="form-group">
      <label for="avatar">头像</label>
      <input
        type="file"
        id="avatar"
        accept="image/jpeg,image/png,image/webp"
        on:change={handleAvatarChange}
        disabled={isSubmitting}
        class="file-input"
      />
      
      <!-- 头像预览 -->
      {#if avatarPreview}
        <div class="avatar-preview">
          <img src={avatarPreview} alt="头像预览" class="preview-image" />
        </div>
      {/if}
      
      <!-- 文件名显示 -->
      {#if avatarFile}
        <div class="file-info">
          已选择文件: {avatarFile.name}
          <button type="button" on:click={clearAvatar} disabled={isSubmitting} class="remove-button">
            移除
          </button>
        </div>
      {/if}
      
      <!-- 头像错误信息 -->
      {#if avatarError}
        <div class="status-message error">{avatarError}</div>
      {/if}
      
      <!-- 提示信息 -->
      <div class="file-hint">
        支持JPG、PNG、WEBP格式，文件大小不超过10MB
      </div>
    </div>
    
    {#if error}
      <div class="message-container error">
        {error}
      </div>
    {/if}
    
    {#if success}
      <div class="message-container success">
        {success}
      </div>
    {/if}
    
    <button 
      type="submit" 
      disabled={isSubmitting} 
      class="register-button"
    >
      {#if isLoading}
        <span class="loading-spinner">
          <svg class="spinner" width="16" height="16" viewBox="0 0 24 24" fill="none">
            <circle class="spinner-path" cx="12" cy="12" r="10" stroke="currentColor" />
          </svg>
          注册中...
        </span>
      {:else}
        注册
      {/if}
    </button>
    
    <div class="login-link">
      已有账号？<a href="/login">立即登录</a>
    </div>
  </form>
</div>

<style>
  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
  
  .register-container {
    max-width: 500px;
    margin: 40px auto;
    padding: 20px;
    background-color: #f9f9f9;
    border-radius: 8px;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  }
  
  .register-title {
    text-align: center;
    color: #333;
    margin-bottom: 20px;
  }
  
  .register-form {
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
  
  .file-input {
    padding: 5px;
  }
  
  .status-message {
    margin-top: 5px;
    font-size: 0.9em;
  }
  
  .status-message.success {
    color: #4CAF50;
  }
  
  .status-message.error {
    color: #F44336;
  }
  
  .status-message.checking {
    color: #FF9800;
  }
  
  .password-strength-container {
    margin-top: 5px;
  }
  
  .strength-label {
    font-weight: bold;
  }
  
  .strength-bar {
    width: 100%;
    height: 6px;
    background-color: #eee;
    margin: 5px 0;
    border-radius: 3px;
  }
  
  .strength-progress {
    height: 100%;
    border-radius: 3px;
  }
  
  .strength-feedback {
    font-size: 0.8em;
  }
  
  .feedback-success {
    color: #4CAF50;
  }
  
  .feedback-error {
    color: #F44336;
  }
  
  .avatar-preview {
    margin-top: 10px;
  }
  
  .preview-image {
    max-width: 150px;
    max-height: 150px;
    border-radius: 50%;
    border: 1px solid #ddd;
  }
  
  .file-info {
    margin-top: 5px;
    font-size: 0.9em;
    display: flex;
    align-items: center;
    gap: 10px;
  }
  
  .remove-button {
    padding: 2px 8px;
    background-color: #f44336;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 0.8em;
  }
  
  .remove-button:hover {
    background-color: #d32f2f;
  }
  
  .file-hint {
    font-size: 0.8em;
    color: #666;
    margin-top: 5px;
  }
  
  .message-container {
    margin-top: 10px;
    padding: 10px;
    border-radius: 4px;
    text-align: center;
  }
  
  .message-container.error {
    background-color: #ffebee;
    color: #F44336;
  }
  
  .message-container.success {
    background-color: #e8f5e9;
    color: #4CAF50;
  }
  
  .register-button {
    padding: 10px;
    background-color: #4CAF50;
    color: white;
    border: none;
    border-radius: 4px;
    font-size: 16px;
    cursor: pointer;
    margin-top: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  
  .register-button:hover {
    background-color: #45a049;
  }
  
  .register-button:disabled {
    background-color: #cccccc;
    cursor: not-allowed;
  }
  
  .loading-spinner {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  
  .spinner {
    animation: spin 1s linear infinite;
  }
  
  .spinner-path {
    stroke-width: 4;
    stroke-dasharray: 40;
    stroke-dashoffset: 20;
  }
  
  .login-link {
    text-align: center;
    margin-top: 15px;
  }
  
  .login-link a {
    color: #2196F3;
    text-decoration: none;
  }
  
  .login-link a:hover {
    text-decoration: underline;
  }
</style>
