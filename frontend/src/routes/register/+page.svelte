<script>
  import { onMount } from 'svelte';
  import { makeClient } from '$lib/js/http.js';
  import urls from '$lib/js/api-urls.js';
  import { goto } from '$app/navigation';
  import Navigation from '$lib/components/Navigation.svelte';
  import AvatarUpload from '$lib/components/AvatarUpload.svelte';
  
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
  
  // AvatarUpload组件相关变量
  let avatarUploadComponent;
  let newAvatarFile = null;
  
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
  
  // 处理头像上传成功
  function handleAvatarUploadSuccess(file) {
    console.log('Profile picture uploaded successfully:', file.name);
    avatarFile = file;
    avatarPreview = URL.createObjectURL(file);
    avatarError = '';
    newAvatarFile = file;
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
      error = 'Password is too weak. Please follow the guidelines to improve security.';
      focusOnFirstError();
      return;
    }
    
    if (!passwordMatch) {
      error = 'Passwords do not match';
      focusOnFirstError();
      return;
    }
    
    if (usernameStatus === 'taken') {
      error = 'Username is already taken. Please choose another';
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
      console.log('Getting ready to send registration details, including the avatar file:', avatarFile ? avatarFile.name : 'No profile picture uploaded');
      console.log('API URL:', urls.auth.register);
      
      // 使用upload方法发送FormData
      const response = await http.upload(urls.auth.register, formData);
      console.log('Registration successful:', response);
      
      // 注册成功后直接登录
      if (response.token) {
        // 保存令牌到本地存储
        localStorage.setItem('token', response.token);
        // 清除保存的表单状态
        clearFormState(FORM_ID);
        
        success = 'Registration successful! Redirecting...';
        
        // 延迟跳转，让用户看到成功消息
        setTimeout(() => {
          goto('/');
        }, 1500);
      } else {
        // 如果没有返回token，跳转到登录页
        success = 'Registration successful! Please log in.';
        setTimeout(() => {
          goto('/');
        }, 2000);
      }
      
    } catch (err) {
      console.error('Registration error:', err);
      
      // 增强错误处理
      if (err.response) {
        // 服务器返回错误
        if (err.response.status === 409) {
          error = '用Username already exists. Please choose another.';
          usernameStatus = 'taken';
        } else if (err.response.status === 400) {
          error = 'Invalid request parameters. Please check your input.';
        } else if (err.response.status === 500) {
          error = 'Server error. Please try again later.';
        } else {
          error = `Registration failed: ${err.message || 'Unknown error.'}`;
        }
      } else if (err.request) {
        // 网络错误
        error = 'Network connection error. Please check your connection and try again.';
      } else {
        // 其他错误
        error = `Registration failed: ${err.message || 'Unknown error.'}`;
      }
      
      focusOnFirstError();
    } finally {
      isLoading = false;
      isSubmitting = false; // 重置提交状态
    }
  }
</script>

<svelte:head>
  <title>Register</title>
</svelte:head>

<div class="register-container">
  <div class="register-card">
    <h1>Sign up</h1>

    <form on:submit|preventDefault={handleRegister} enctype="multipart/form-data">
      <div class="form-group">
        <label for="username">Username *</label>
        <input
          type="text"
          id="username"
          class="form-input"
          class:error={usernameStatus === 'taken'}
          bind:value={username}
          on:blur={checkUsername}
          on:input={handleInputChange}
          placeholder="Please enter your username"
          disabled={isSubmitting}
          autofocus
        />
        {#if usernameStatus === 'checking'}
          <div class="status-message checking">Checking</div>
        {:else if usernameStatus === 'available'}
          <div class="status-message success">Username is available</div>
        {:else if usernameStatus === 'taken'}
          <div class="status-message error">Username is already taken</div>
        {/if}
      </div>
      
      <div class="form-group">
        <label for="password">Password *</label>
        <input
          type="password"
          id="password"
          class="form-input"
          class:error={!passwordStrength.isValid && password}
          bind:value={password}
          on:input={handlePasswordInput}
          placeholder="Please enter your password(At least 8 characters, including uppercase, lowercase, number, special character)"
          disabled={isSubmitting}
        />
        
        <!-- 密码强度指示器 -->
        {#if passwordStrength.strength > 0}
          <div class="password-strength">
            <div class="strength-text" style="color: {passwordStrength.color};">
              {passwordStrength.message}
            </div>
            
            <!-- 密码强度进度条 -->
            <div class="strength-bar-container">
              <div 
                class="strength-bar"
                style={`width: ${passwordStrength.strength * 20}%; background-color: ${passwordStrength.color};`}
              ></div>
            </div>
            
            <!-- 密码强度反馈 -->
            <div class="strength-feedback">
              {#each passwordStrength.feedback as item}
                <div class={item.startsWith('✓') ? 'feedback-item success' : 'feedback-item error'}>
                  {item}
                </div>
              {/each}
            </div>
          </div>
        {/if}
      </div>
      
      <div class="form-group">
        <label for="confirmPassword">Confirm Password *</label>
        <input
          type="password"
          id="confirmPassword"
          class="form-input"
          class:error={confirmPassword && !passwordMatch}
          bind:value={confirmPassword}
          on:input={handleConfirmPasswordInput}
          placeholder="Please confirm your password"
          disabled={isSubmitting}
        />
        {#if confirmPassword && !passwordMatch}
          <div class="status-message error">Passwords don't match</div>
        {/if}
      </div>
      
      <div class="form-group">
        <label for="real_name">Real Name *</label>
        <input
          type="text"
          id="real_name"
          class="form-input"
          bind:value={real_name}
          on:input={handleInputChange}
          placeholder="Please enter your real name"
          disabled={isSubmitting}
        />
      </div>
      
      <div class="form-group">
        <label for="birthday">Date of Birth *</label>
        <input
          type="date"
          id="birthday"
          class="form-input"
          bind:value={birthday}
          on:input={handleInputChange}
          disabled={isSubmitting}
        />
      </div>
      
      <div class="form-group">
        <label for="bio">Personal Bio</label>
        <textarea
          id="bio"
          class="form-textarea"
          bind:value={bio}
          on:input={handleInputChange}
          placeholder="Please enter a brief bio about yourself"
          rows="3"
          disabled={isSubmitting}
        ></textarea>
      </div>
      
      <div class="form-group">
        <label for="avatar">Profile Picture</label>
        <!-- 使用AvatarUpload组件 -->
        <div class="avatar-upload-container">
          <AvatarUpload
            bind:this={avatarUploadComponent}
            on:uploadSuccess={handleAvatarUploadSuccess}
            placeholderText="Upload profile picture"
            disabled={isSubmitting}
          />
          
          <!-- 头像预览 -->
          {#if avatarPreview}
            <div class="avatar-preview">
              <img src={avatarPreview} alt="Preview avatar" />
            </div>
          {/if}
        </div>
        
        <!-- 文件名显示 -->
        {#if avatarFile}
          <div class="file-info">
            Choosen file: {avatarFile.name}
            <button type="button" class="remove-button" on:click={clearAvatar} disabled={isSubmitting}>
              Remove
            </button>
          </div>
        {/if}
        
        <!-- 头像错误信息 -->
        {#if avatarError}
          <div class="status-message error">{avatarError}</div>
        {/if}
        
        <!-- 提示信息 -->
        <div class="help-text">
          Supported formats: JPG, PNG, WEBP. Max file size: 10 MB.
        </div>
      </div>
      
      {#if error}
        <div class="alert error">
          {error}
        </div>
      {/if}
      
      {#if success}
        <div class="alert success">
          {success}
        </div>
      {/if}
      
      <div class="button-container">
        <button 
          type="submit" 
          class="submit-button"
          disabled={isSubmitting}
        >
          {#if isLoading}
            <span class="loading-indicator">
              <svg class="spinner" width="16" height="16" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" />
              </svg>
              Registering...
            </span>
          {:else}
            Register
          {/if}
        </button>
      </div>
    </form>

    <div class="login-link">
      Already have an account<a href="/">Login now</a>
    </div>
  </div>
</div>

<style>
  .register-container {
    display: flex;
    justify-content: center;
    padding: 20px;
    margin-top: 20px;
  }
  
  .register-card {
    width: 100%;
    min-width: 1200px;
    max-width: 1200px;
    padding: 25px;
    background: white;
    border-radius: 8px;
    border: 2px solid #323232;
    box-shadow: 4px 4px #323232;
  }
  
  h1 {
    text-align: center;
    margin-bottom: 25px;
    color: #323232;
  }
  
  .form-group {
    margin-bottom: 20px;
    width: 100%;
  }
  
  label {
    display: block;
    margin-bottom: 6px;
    font-weight: 600;
    color: #323232;
  }
  
  .form-input, .form-textarea {
    width: 100%;
    padding: 10px;
    border-radius: 5px;
    border: 2px solid #323232;
    background-color: white;
    font-size: 16px;
    color: #323232;
    box-sizing: border-box;
  }
  
  .form-input:focus, .form-textarea:focus {
    border-color: #644dff;
    outline: none;
  }
  
  .form-input.error {
    border-color: #f44336;
    background-color: #ffebee;
  }
  
  .form-input:disabled, .form-textarea:disabled {
    background-color: #f5f5f5;
    color: #999;
    cursor: not-allowed;
  }
  
  .status-message {
    margin-top: 5px;
    font-size: 14px;
  }
  
  .status-message.checking {
    color: #666;
  }
  
  .status-message.success {
    color: #4CAF50;
  }
  
  .status-message.error {
    color: #f44336;
  }
  
  .password-strength {
    margin-top: 8px;
  }
  
  .strength-text {
    font-weight: bold;
    font-size: 14px;
  }
  
  .strength-bar-container {
    width: 100%;
    height: 6px;
    background-color: #eee;
    margin: 5px 0;
    border-radius: 3px;
  }
  
  .strength-bar {
    height: 100%;
    border-radius: 3px;
    transition: width 0.3s, background-color 0.3s;
  }
  
  .strength-feedback {
    font-size: 13px;
  }
  
  .feedback-item {
    margin-top: 2px;
  }
  
  .feedback-item.success {
    color: #4CAF50;
  }
  
  .feedback-item.error {
    color: #F44336;
  }
  
  .avatar-upload-container {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 15px;
    margin-bottom: 10px;
  }
  
  .avatar-preview {
    width: 100px;
    height: 100px;
  }
  
  .avatar-preview img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 50%;
    border: 2px solid #323232;
  }
  
  .file-info {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 10px;
    font-size: 14px;
  }
  
  .remove-button {
    background-color: #f0f0f0;
    border: 1px solid #ddd;
    border-radius: 4px;
    padding: 4px 8px;
    font-size: 12px;
    cursor: pointer;
  }
  
  .remove-button:hover {
    background-color: #e0e0e0;
  }
  
  .help-text {
    font-size: 13px;
    color: #666;
  }
  
  .alert {
    margin: 15px 0;
    padding: 12px;
    border-radius: 4px;
  }
  
  .alert.error {
    background-color: #ffebee;
    color: #f44336;
    border: 1px solid #f44336;
  }
  
  .alert.success {
    background-color: #e8f5e9;
    color: #4CAF50;
    border: 1px solid #4CAF50;
  }
  
  .button-container {
    display: flex;
    justify-content: center;
    margin-top: 20px;
  }
  
  .submit-button {
    width: 180px;
    height: 45px;
    border-radius: 5px;
    border: 2px solid #323232;
    background-color: #644dff;
    box-shadow: 4px 4px #323232;
    font-size: 17px;
    font-weight: 600;
    color: white;
    cursor: pointer;
    transition: all 0.1s ease;
  }
  
  .submit-button:hover {
    background-color: #5040e0;
  }
  
  .submit-button:active {
    box-shadow: 0px 0px #323232;
    transform: translate(3px, 3px);
  }
  
  .submit-button:disabled {
    background-color: #cccccc;
    color: #666;
    cursor: not-allowed;
    box-shadow: 2px 2px #999;
  }
  
  .loading-indicator {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  
  .spinner {
    animation: spin 1s linear infinite;
  }
  
  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
  
  .login-link {
    text-align: center;
    margin-top: 20px;
    font-size: 16px;
  }
  
  .login-link a {
    color: #644dff;
    text-decoration: none;
    font-weight: 600;
    margin-left: 10px;
  }
  
  .login-link a:hover {
    text-decoration: underline;
  }
</style>
