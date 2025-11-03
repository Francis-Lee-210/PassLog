<!-- 
  页面名称：个人资料页面
  功能说明：展示当前登录用户的个人信息，支持编辑个人资料和上传头像
  作者：开发者名字
  协作说明：UI开发人员请只修改HTML结构和CSS样式部分，保留script中的交互逻辑
  重要提示：修改时请保留所有class名称，仅调整样式属性
-->

<script>
  import { onMount } from 'svelte';
  import { makeClient } from '$lib/js/http.js';
  import urls from '$lib/js/api-urls.js';
  import AvatarUpload from '$lib/components/AvatarUpload.svelte';
  import Navigation from '$lib/components/Navigation.svelte';
  import { goto } from '$app/navigation';
  import { PUBLIC_API_BASE_URL } from '$env/static/public';
  import LoginPrompt from '$lib/components/LoginPrompt.svelte';
  
  const http = makeClient();
  
  let user = null;
  let isLoading = true;
  let error = '';
  let isEditing = false;
  let editForm = {};
  let saveError = '';
  let saveSuccess = false;
  
  // 新增：用于引用AvatarUpload组件的实例
  let avatarUploadComponent = null;
  // 新增：标记是否有新的头像需要上传
  let hasNewAvatar = false;
  
  async function fetchUserProfile() {
    try {
      isLoading = true;
      error = '';
      
      const response = await http.get(urls.users.currentUser);
      
      if (response.profile_pic_url) {
        if (response.profile_pic_url.startsWith('http://') || response.profile_pic_url.startsWith('https://')) {
          response.profile_pic_url = response.profile_pic_url;
        } else if (response.profile_pic_url.startsWith('/')) {
          const baseUrl = PUBLIC_API_BASE_URL?.replace('/api', '') || 'http://localhost:3000';
          response.profile_pic_url = baseUrl + response.profile_pic_url;
        } else {
          const baseUrl = PUBLIC_API_BASE_URL?.replace('/api', '') || 'http://localhost:3000';
          response.profile_pic_url = baseUrl + '/' + response.profile_pic_url;
        }
      }
      
      user = response;
      
      editForm = {
        real_name: user.real_name || '',
        birthday: user.birthday || '',
        bio: user.bio || ''
      };
      
      console.log('用户信息获取成功:', user);
    } catch (err) {
      console.error('获取用户信息失败:', err);
      
      if (err.status === 401) {
        error = '请先登录';
        setTimeout(() => {
          goto('/login');
        }, 1500);
      } else {
        error = err.message || '获取用户信息失败';
      }
    } finally {
      isLoading = false;
    }
  }
  
  function handleAvatarUploadSuccess(response) {
    // 适应新的回调参数格式
    if (response.hasNewAvatar) {
      hasNewAvatar = true;
      // 不需要立即更新头像URL，等待保存时一起处理
    } else if (response.profilePicUrl || response.avatarUrl) {
      // 兼容保存时上传的情况
      const newAvatarUrl = response.profilePicUrl || response.avatarUrl;
      
      if (newAvatarUrl.startsWith('http://') || newAvatarUrl.startsWith('https://')) {
        user.profile_pic_url = newAvatarUrl;
      } else if (newAvatarUrl.startsWith('/')) {
        const baseUrl = PUBLIC_API_BASE_URL?.replace('/api', '') || 'http://localhost:3000';
        user.profile_pic_url = baseUrl + newAvatarUrl;
      } else {
        const baseUrl = PUBLIC_API_BASE_URL?.replace('/api', '') || 'http://localhost:3000';
        user.profile_pic_url = baseUrl + '/' + newAvatarUrl;
      }
    }
  }
  
  function startEditing() {
    saveError = '';
    saveSuccess = false;
    hasNewAvatar = false;
    
    editForm = {
      real_name: user.real_name || '',
      birthday: user.birthday || '',
      bio: user.bio || ''
    };
    
    isEditing = true;
  }
  
  function cancelEditing() {
    isEditing = false;
    saveError = '';
    saveSuccess = false;
    hasNewAvatar = false;
    // 重置头像上传组件状态
    if (avatarUploadComponent && avatarUploadComponent.selectedFile) {
      avatarUploadComponent.selectedFile = null;
      // 触发组件内部的取消逻辑
      const cancelUploadMethod = avatarUploadComponent.cancelUpload;
      if (typeof cancelUploadMethod === 'function') {
        cancelUploadMethod();
      }
    }
  }
  
  async function saveProfile() {
    try {
      saveError = '';
      saveSuccess = false;
      
      // 步骤1：如果有新头像，先上传头像
      let avatarResponse = null;
      if (hasNewAvatar && avatarUploadComponent && avatarUploadComponent.uploadAvatar) {
        avatarResponse = await avatarUploadComponent.uploadAvatar();
      }
      
      // 步骤2：保存用户资料
      // 创建安全的更新数据对象，确保没有undefined值
      const updateData = {
        real_name: editForm.real_name || '',
        birthday: editForm.birthday || '',
        bio: editForm.bio || ''
      };
      
      const response = await http.put(urls.users.updateProfile, updateData);
      
      // 步骤3：安全地更新用户数据
      if (response) {
        user.real_name = response.real_name || '';
        user.birthday = response.birthday || '';
        user.bio = response.bio || '';
      }
      
      // 步骤4：处理头像上传响应
      if (avatarResponse) {
        handleAvatarUploadSuccess(avatarResponse);
      }
      
      // 重置状态
      hasNewAvatar = false;
      saveSuccess = true;
      isEditing = false;
      
      setTimeout(() => {
        saveSuccess = false;
      }, 3000);
    } catch (err) {
      console.error('保存个人资料失败:', err);
      // 安全地获取错误信息
      saveError = (err && err.message) ? String(err.message) : '保存个人资料失败，请重试';
      
      setTimeout(() => {
        saveError = '';
      }, 3000);
    }
  }
  
  onMount(() => {
    fetchUserProfile();
  });
</script>

<svelte:head>
  <title>个人资料</title>
</svelte:head>

<!-- 导航栏组件 - 可修改样式，保留组件引用 -->
<Navigation />

<!-- 加载状态 - 可修改样式 -->
{#if isLoading}
  <div class="loading-container">
    <p>加载中...</p>
  </div>
{:else if error}
  <!-- 错误提示 - 可修改样式 -->
  {#if error === '请先登录'}
    <LoginPrompt message={error} />
  {:else}
    <div class="error-container">
      <p>{error}</p>
      <LoginPrompt message="请先登录" />
    </div>
  {/if}
{:else if user}
  <!-- 个人资料主容器 - 可修改样式 -->
  <div class="profile-container">
    <h1 class="profile-title">个人资料</h1>
    
    <!-- 用户头像区域 - 可修改样式 -->
    <div class="avatar-section">
      {#if user.profile_pic_url}
        <img 
          class="user-avatar" 
          src={user.profile_pic_url} 
          alt="{user.username}的头像" 
          on:error={(e) => {
            console.error('头像加载失败:', e);
            e.target.style.display = 'none';
          }}
        />
      {:else}
        <div class="avatar-placeholder">
          <span class="avatar-initial">{user.username.charAt(0).toUpperCase()}</span>
        </div>
      {/if}
    </div>
    
    <!-- 用户基本信息区域 - 可修改样式 -->
    <div class="user-info-section">
      <h2 class="username-display">用户名: {user.username}</h2>
      
      {#if isEditing}
        <!-- 编辑模式下的表单 -->
        <div class="edit-form">
          <div class="form-group">
            <label for="real_name">真实姓名:</label>
            <input 
              type="text" 
              id="real_name" 
              bind:value={editForm.real_name} 
              placeholder="请输入真实姓名"
              class="form-input"
            />
          </div>
          
          <div class="form-group">
            <label for="birthday">出生日期:</label>
            <input 
              type="date" 
              id="birthday" 
              bind:value={editForm.birthday} 
              class="form-input"
            />
          </div>
          
          <div class="form-group">
            <label for="bio">个人简介:</label>
            <textarea 
              id="bio" 
              bind:value={editForm.bio} 
              placeholder="请输入个人简介"
              rows="4"
              class="form-textarea"
            ></textarea>
          </div>
          
          <!-- 头像管理区域 - 编辑模式下显示 -->
          <div>
            <h3>修改头像</h3>
            <!-- 头像上传组件 - 只在编辑模式显示 -->
            <AvatarUpload 
              bind:this={avatarUploadComponent}
              currentAvatar={user.profile_pic_url || ''} 
              userId={user.id || user.user_id} 
              onUploadSuccess={handleAvatarUploadSuccess}
            />
          </div>
          
          <!-- 保存/取消按钮 -->
          <div class="edit-action-buttons">
            <button type="button" class="save-button" on:click={saveProfile}>
              保存修改
            </button>
            <button type="button" class="cancel-button" on:click={cancelEditing}>
              取消
            </button>
          </div>
          
          <!-- 保存状态提示 -->
          {#if saveError}
            <div class="save-error-message">
              <p>{saveError}</p>
            </div>
          {/if}
          
          {#if saveSuccess}
            <div class="save-success-message">
              <p>个人资料保存成功！</p>
            </div>
          {/if}
        </div>
      {:else}
        <!-- 显示模式下的信息 -->
        <div class="info-details">
          <p class="info-item"><strong>真实姓名:</strong> {user.real_name || '未设置'}</p>
          
          {#if user.birthday}
            <p class="info-item"><strong>出生日期:</strong> {new Date(user.birthday).toLocaleDateString('zh-CN')}</p>
          {:else}
            <p class="info-item info-item-empty"><strong>出生日期:</strong> 未设置</p>
          {/if}
          
          {#if user.bio}
            <p class="info-item"><strong>个人简介:</strong> {user.bio}</p>
          {:else}
            <p class="info-item info-item-empty"><strong>个人简介:</strong> 未设置</p>
          {/if}
        </div>
        
        <!-- 操作按钮区域 - 显示模式下 -->
        <div class="action-buttons-section">
          <button type="button" class="edit-button" on:click={startEditing}>
            修改个人资料
          </button>
          <a href="/" class="back-button">返回首页</a>
        </div>
      {/if}
    </div>
  </div>
{/if}

<style>
  /* 【可安全修改】基础布局样式 */
  .loading-container,
  .error-container {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    height: 50vh;
    padding: 20px;
  }
  
  .error-container {
    color: red;
  }
  
  .login-prompt {
    margin-top: 10px;
  }
  
  .profile-container {
    max-width: 600px;
    margin: 0 auto;
    padding: 20px;
    background-color: #f9f9f9;
    border-radius: 8px;
  }
  
  /* 【可安全修改】标题样式 */
  .profile-title {
    text-align: center;
    color: #333;
  }
  
  /* 【可安全修改】头像区域样式 */
  .avatar-section {
    display: flex;
    justify-content: center;
    margin-bottom: 20px;
  }
  
  .user-avatar {
    width: 120px;
    height: 120px;
    border-radius: 50%;
    object-fit: cover;
    border: 2px solid #ddd;
  }
  
  .avatar-placeholder {
    width: 120px;
    height: 120px;
    border-radius: 50%;
    background-color: #e0e0e0;
    display: flex;
    justify-content: center;
    align-items: center;
    border: 2px solid #ddd;
  }
  
  .avatar-initial {
    font-size: 48px;
    color: #999;
  }
  
  /* 【可安全修改】用户信息区域样式 */
  .user-info-section {
    margin-bottom: 20px;
  }
  
  .username-display {
    color: #444;
  }
  
  .info-details {
    margin-top: 15px;
  }
  
  .info-item {
    margin: 8px 0;
  }
  
  .info-item-empty {
    color: #777;
  }
  
  /* 【可安全修改】头像管理区域样式 */
  .avatar-management-section {
    margin-top: 30px;
  }
  
  .section-title {
    color: #555;
    border-bottom: 1px solid #ddd;
    padding-bottom: 8px;
  }
  
  /* 【可安全修改】操作按钮区域样式 */
  .action-buttons-section {
    margin-top: 30px;
    text-align: center;
    display: flex;
    gap: 15px;
    justify-content: center;
    flex-wrap: wrap;
  }
  
  .back-button {
    padding: 8px 16px;
    background-color: #4CAF50;
    color: white;
    text-decoration: none;
    border-radius: 4px;
    display: inline-block;
    border: none;
    cursor: pointer;
  }
  
  .back-button:hover {
    background-color: #45a049;
  }
  
  /* 新增：编辑按钮样式 */
  .edit-button {
    padding: 8px 16px;
    background-color: #2196F3;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
  }
  
  .edit-button:hover {
    background-color: #1976D2;
  }
  
  /* 新增：编辑表单样式 */
  .edit-form {
    margin-top: 20px;
  }
  
  .form-group {
    margin-bottom: 15px;
  }
  
  .form-group label {
    display: block;
    margin-bottom: 5px;
    font-weight: bold;
    color: #555;
  }
  
  .form-input,
  .form-textarea {
    width: 100%;
    padding: 8px 12px;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 14px;
  }
  
  .form-input:focus,
  .form-textarea:focus {
    outline: none;
    border-color: #2196F3;
    box-shadow: 0 0 0 2px rgba(33, 150, 243, 0.2);
  }
  
  .form-textarea {
    resize: vertical;
  }
  
  /* 新增：编辑操作按钮样式 */
  .edit-action-buttons {
    margin-top: 20px;
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }
  
  .save-button {
    padding: 8px 16px;
    background-color: #4CAF50;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
  }
  
  .save-button:hover {
    background-color: #45a049;
  }
  
  .cancel-button {
    padding: 8px 16px;
    background-color: #f44336;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
  }
  
  .cancel-button:hover {
    background-color: #d32f2f;
  }
  
  /* 新增：保存状态提示样式 */
  .save-error-message {
    margin-top: 15px;
    padding: 10px;
    background-color: #ffebee;
    border-left: 4px solid #f44336;
    color: #c62828;
    border-radius: 4px;
  }
  
  .save-success-message {
    margin-top: 15px;
    padding: 10px;
    background-color: #e8f5e9;
    border-left: 4px solid #4CAF50;
    color: #2e7d32;
    border-radius: 4px;
  }
  
  /* 确保在编辑模式下头像管理区域有适当的样式 */
  .edit-form .avatar-management-section {
    margin-top: 25px;
    padding-top: 15px;
    border-top: 1px solid #eee;
  }
</style>