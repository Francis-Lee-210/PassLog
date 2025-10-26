<!-- 
  页面名称：个人资料页面
  功能说明：展示当前登录用户的个人信息，支持头像查看和上传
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
  
  const http = makeClient();
  
  let user = null;
  let isLoading = true;
  let error = '';
  
  // 【重要：请勿修改】获取用户信息
  // 功能：从后端API获取当前登录用户的详细信息
  // 注意：包含头像URL处理逻辑，确保能正确构建可访问的图片链接
  async function fetchUserProfile() {
    try {
      isLoading = true;
      error = '';
      
      // 使用预定义的API URL获取当前登录用户信息
      const response = await http.get(urls.users.currentUser);
      
      // 【重要：请勿修改】处理头像URL，确保它是完整的URL
      if (response.profile_pic_url) {
        // 如果头像URL已经是完整URL，则直接使用
        if (response.profile_pic_url.startsWith('http://') || response.profile_pic_url.startsWith('https://')) {
          response.profile_pic_url = response.profile_pic_url;
        } 
        // 如果头像URL以/开头，则添加API基础URL（不包含/api部分）
        else if (response.profile_pic_url.startsWith('/')) {
          const baseUrl = PUBLIC_API_BASE_URL?.replace('/api', '') || 'http://localhost:3000';
          response.profile_pic_url = baseUrl + response.profile_pic_url;
        } 
        // 如果是相对路径，则添加完整路径
        else {
          const baseUrl = PUBLIC_API_BASE_URL?.replace('/api', '') || 'http://localhost:3000';
          response.profile_pic_url = baseUrl + '/' + response.profile_pic_url;
        }
      }
      
      user = response;
      
      console.log('用户信息获取成功:', user);
    } catch (err) {
      console.error('获取用户信息失败:', err);
      
      if (err.status === 401) {
        // 未授权，跳转到登录页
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
  
  // 【重要：请勿修改】头像上传成功回调
  // 功能：处理头像上传成功后的逻辑，更新用户头像显示
  // 注意：包含头像URL处理逻辑，确保能正确构建可访问的图片链接
  function handleAvatarUploadSuccess(response) {
    if (response.profilePicUrl || response.avatarUrl) {
      const newAvatarUrl = response.profilePicUrl || response.avatarUrl;
      
      // 【重要：请勿修改】处理头像URL，确保它是完整的URL
      if (newAvatarUrl.startsWith('http://') || newAvatarUrl.startsWith('https://')) {
        user.profile_pic_url = newAvatarUrl;
      } 
      // 如果头像URL以/开头，则添加API基础URL（不包含/api部分）
      else if (newAvatarUrl.startsWith('/')) {
        const baseUrl = PUBLIC_API_BASE_URL?.replace('/api', '') || 'http://localhost:3000';
        user.profile_pic_url = baseUrl + newAvatarUrl;
      } 
      // 如果是相对路径，则添加完整路径
      else {
        const baseUrl = PUBLIC_API_BASE_URL?.replace('/api', '') || 'http://localhost:3000';
        user.profile_pic_url = baseUrl + '/' + newAvatarUrl;
      }
    }
    // 这里可以添加其他成功处理逻辑
  }
  
  // 【重要：请勿修改】页面加载时获取用户信息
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
  <div class="error-container">
    <p>{error}</p>
    {#if error !== '请先登录'}
      <p class="login-prompt">请先 <a href="/login">登录</a></p>
    {/if}
  </div>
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
      
      <div class="info-details">
        <p class="info-item"><strong>真实姓名:</strong> {user.real_name || '未设置'}</p>
        
        {#if user.birthday}
          <p class="info-item"><strong>出生日期:</strong> {new Date(user.birthday).toLocaleDateString('zh-CN')}</p>
        {/if}
        
        {#if user.bio}
          <p class="info-item"><strong>个人简介:</strong> {user.bio}</p>
        {:else}
          <p class="info-item info-item-empty"><strong>个人简介:</strong> 未设置</p>
        {/if}
      </div>
    </div>
    
    <!-- 头像管理区域 - 可修改样式 -->
    <div class="avatar-management-section">
      <h3 class="section-title">头像管理</h3>
      <!-- 头像上传组件 - 保留组件引用，可修改外层容器样式 -->
      <AvatarUpload 
        currentAvatar={user.profile_pic_url || ''} 
        userId={user.id || user.user_id} 
        onUploadSuccess={handleAvatarUploadSuccess}
      />
    </div>
    
    <!-- 操作按钮区域 - 可修改样式 -->
    <div class="action-buttons-section">
      <a href="/" class="back-button">返回首页</a>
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
  }
  
  .back-button {
    padding: 8px 16px;
    background-color: #4CAF50;
    color: white;
    text-decoration: none;
    border-radius: 4px;
    display: inline-block;
  }
  
  .back-button:hover {
    background-color: #45a049;
  }
</style>