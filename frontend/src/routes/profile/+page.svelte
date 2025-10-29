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
  import { PUBLIC_API_BASE_URL, PUBLIC_IMAGES_URL } from '$env/static/public';
  
  const http = makeClient();
  
  let user = null;
  let isLoading = true;
  let error = '';
  let editing = false;
  let editForm = {
    username: '',
    real_name: '',
    birthday: '',
    bio: ''
  };
  
  // 【重要：请勿修改】获取用户信息
  // 功能：从后端API获取当前登录用户的详细信息
  // 注意：包含头像URL处理逻辑，确保能正确构建可访问的图片链接
  async function fetchUserProfile() {
    try {
      isLoading = true;
      error = '';
      
      // 使用预定义的API URL获取当前登录用户信息
      const response = await http.get(urls.users.currentUser);
      
      // 处理API响应格式，提取用户数据
      const userData = response.user || response;
      
      // 处理头像URL，确保它是完整的URL
      if (!userData.profile_pic_url) {
        // 如果没有头像URL，使用默认头像
        userData.profile_pic_url = '/default-avatar.svg';
      } else {
        // 确保URL格式正确
        let processedUrl = userData.profile_pic_url;
        
        // 如果URL已经是以http开头的完整URL，直接使用
        if (processedUrl.startsWith('http://') || processedUrl.startsWith('https://')) {
          userData.profile_pic_url = processedUrl;
        } else {
          // 确保URL以/开头
          if (!processedUrl.startsWith('/')) {
            processedUrl = '/' + processedUrl;
          }
          
          // 对于uploads/profile开头的路径，确保格式正确
          if (processedUrl.includes('uploads/profile')) {
            // 确保路径以/uploads开头
            if (!processedUrl.startsWith('/uploads')) {
              processedUrl = '/uploads/profile' + processedUrl.substring(processedUrl.lastIndexOf('/'));
            }
          }
          
          userData.profile_pic_url = processedUrl;
        }
      }
      
      user = userData;
      
      // 初始化编辑表单
      editForm = {
        username: user.username || '',
        real_name: user.real_name || '',
        birthday: user.birthday || '',
        bio: user.bio || ''
      };
      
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
      
      // 处理头像URL，确保它是完整的URL
      if (!newAvatarUrl) {
        // 如果没有头像URL，使用默认头像
        user.profile_pic_url = '/default-avatar.svg';
      } else {
        // 确保URL格式正确
        let processedUrl = newAvatarUrl;
        
        // 如果URL已经是以http开头的完整URL，直接使用
        if (processedUrl.startsWith('http://') || processedUrl.startsWith('https://')) {
          user.profile_pic_url = processedUrl;
        } else {
          // 确保URL以/开头
          if (!processedUrl.startsWith('/')) {
            processedUrl = '/' + processedUrl;
          }
          
          // 对于uploads/profile开头的路径，确保格式正确
          if (processedUrl.includes('uploads/profile')) {
            // 确保路径以/uploads开头
            if (!processedUrl.startsWith('/uploads')) {
              processedUrl = '/uploads/profile' + processedUrl.substring(processedUrl.lastIndexOf('/'));
            }
          }
          
          user.profile_pic_url = processedUrl;
        }
      }
    }
    // 这里可以添加其他成功处理逻辑
  }
  
  // 【重要：请勿修改】页面加载时获取用户信息
  onMount(() => {
    fetchUserProfile();
  });
  
  // 开始编辑个人资料
  function startEditing() {
    editing = true;
  }
  
  // 取消编辑
  function cancelEditing() {
    editing = false;
    // 重置编辑表单
    editForm = {
      username: user.username || '',
      real_name: user.real_name || '',
      birthday: user.birthday || '',
      bio: user.bio || ''
    };
  }
  
  // 保存个人资料
  async function saveProfile() {
    try {
      // 创建FormData以支持文件上传
      const formData = new FormData();
      
      // 添加文本字段
      formData.append('username', editForm.username);
      formData.append('real_name', editForm.real_name);
      formData.append('birthday', editForm.birthday);
      formData.append('bio', editForm.bio);
      
      // 发送更新请求
      const response = await http.put(urls.users.update || '/api/users', formData);
      
      // 更新本地用户信息
      user = response;
      
      // 处理头像URL，确保它是完整的URL
      if (!user.profile_pic_url) {
        // 如果没有头像URL，使用默认头像
        user.profile_pic_url = '/default-avatar.svg';
      } else {
        // 确保URL格式正确
        let processedUrl = user.profile_pic_url;
        
        // 如果URL已经是以http开头的完整URL，直接使用
        if (processedUrl.startsWith('http://') || processedUrl.startsWith('https://')) {
          user.profile_pic_url = processedUrl;
        } else {
          // 确保URL以/开头
          if (!processedUrl.startsWith('/')) {
            processedUrl = '/' + processedUrl;
          }
          
          // 对于uploads/profile开头的路径，确保格式正确
          if (processedUrl.includes('uploads/profile')) {
            // 确保路径以/uploads开头
            if (!processedUrl.startsWith('/uploads')) {
              processedUrl = '/uploads/profile' + processedUrl.substring(processedUrl.lastIndexOf('/'));
            }
          }
          
          user.profile_pic_url = processedUrl;
        }
      }
      
      editing = false;
      alert('个人资料更新成功');
    } catch (err) {
      console.error('更新个人资料失败:', err);
      alert('更新个人资料失败: ' + (err.message || '未知错误'));
    }
  }
  
  // 退出登录
  async function handleLogout() {
    try {
      await http.post(urls.auth.logout || '/api/logout');
      goto('/login');
    } catch (err) {
      console.error('退出登录失败:', err);
      // 即使失败也跳转到登录页
      goto('/login');
    }
  }
  
  // 删除账号
  async function deleteAccount() {
    // 二次确认
    if (!confirm('警告：删除您的账号将永久移除所有文章和评论。此操作无法撤销。您确定要删除账号吗？')) {
      return;
    }
    
    // 最终确认
    if (!confirm('最终警告：这将完全删除您的账号和所有相关数据。无法恢复这些信息。您仍要继续吗？')) {
      return;
    }
    
    try {
      await http.delete(urls.users.delete || '/api/users');
      alert('账号已成功删除');
      goto('/login');
    } catch (err) {
      console.error('删除账号失败:', err);
      alert('删除账号失败: ' + (err.message || '未知错误'));
    }
  }
</script>

<svelte:head>
  <title>账号设置</title>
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
    <h1 class="profile-title">账号设置</h1>
    
    <!-- 用户头像区域 - 可修改样式 -->
    <div class="avatar-section">
      {#if user.profile_pic_url}
        <img 
          class="user-avatar" 
          src={user.profile_pic_url} 
          alt="{user.username}的头像" 
          on:error={(e) => {
            console.error('头像加载失败:', e);
            // 加载失败时使用默认头像
            e.target.src = '/default-avatar.svg';
            e.target.style.display = 'block';
          }}
        />
      {:else}
        <div class="avatar-placeholder">
          <span class="avatar-initial">{user.username ? user.username.charAt(0).toUpperCase() : '?'}</span>
        </div>
      {/if}
    </div>
    
    <!-- 用户基本信息区域 - 可修改样式 -->
    <div class="user-info-section">
      <h2 class="username-display">用户名: {user.username}</h2>
      
      {#if !editing}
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
        
        <button class="edit-button" on:click={startEditing}>编辑个人资料</button>
      {:else}
        <div class="edit-form">
          <div class="form-item">
            <label for="username">用户名:</label>
            <input type="text" id="username" bind:value={editForm.username} />
          </div>
          
          <div class="form-item">
            <label for="real_name">真实姓名:</label>
            <input type="text" id="real_name" bind:value={editForm.real_name} />
          </div>
          
          <div class="form-item">
            <label for="birthday">出生日期:</label>
            <input type="date" id="birthday" bind:value={editForm.birthday} />
          </div>
          
          <div class="form-item">
            <label for="bio">个人简介:</label>
            <textarea id="bio" bind:value={editForm.bio} rows="4"></textarea>
          </div>
          
          <div class="form-actions">
            <button class="save-button" on:click={saveProfile}>保存更改</button>
            <button class="cancel-button" on:click={cancelEditing}>取消</button>
          </div>
        </div>
      {/if}
    </div>
    
    <!-- 头像管理区域 - 可修改样式 -->
    {#if !editing}
      <div class="avatar-management-section">
        <h3 class="section-title">头像管理</h3>
        <!-- 头像上传组件 - 保留组件引用，可修改外层容器样式 -->
        <AvatarUpload 
          currentAvatar={user.profile_pic_url || ''} 
          userId={user.id || user.user_id} 
          onUploadSuccess={handleAvatarUploadSuccess}
        />
      </div>
    {/if}
    
    <!-- 删除账号区域 -->
    {#if !editing}
      <div class="delete-account-section">
        <h3 class="section-title danger-title">危险区域</h3>
        <p class="danger-warning">删除您的账号将永久移除所有文章和评论。此操作无法撤销。</p>
        <button class="delete-account-button" on:click={deleteAccount}>删除账号</button>
      </div>
    {/if}
    
    <!-- 操作按钮区域 - 可修改样式 -->
    <div class="action-buttons-section">
      {#if !editing}
        <a href="/articles/my" class="my-articles-button">我的文章</a>
        <a href="/" class="back-button">返回首页</a>
        <button class="logout-button" on:click={handleLogout}>退出登录</button>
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
  }
  
  .back-button, .my-articles-button, .edit-button, .save-button, .cancel-button, .logout-button, .delete-account-button {
    padding: 8px 16px;
    margin: 5px;
    text-decoration: none;
    border-radius: 4px;
    display: inline-block;
    cursor: pointer;
    border: none;
  }
  
  .back-button {
    background-color: #4CAF50;
    color: white;
  }
  
  .back-button:hover {
    background-color: #45a049;
  }
  
  .my-articles-button {
    background-color: #2196F3;
    color: white;
  }
  
  .my-articles-button:hover {
    background-color: #0b7dda;
  }
  
  .edit-button {
    background-color: #FF9800;
    color: white;
  }
  
  .edit-button:hover {
    background-color: #e68900;
  }
  
  .save-button {
    background-color: #4CAF50;
    color: white;
  }
  
  .save-button:hover {
    background-color: #45a049;
  }
  
  .cancel-button {
    background-color: #f44336;
    color: white;
  }
  
  .cancel-button:hover {
    background-color: #d32f2f;
  }
  
  .logout-button {
    background-color: #757575;
    color: white;
  }
  
  .logout-button:hover {
    background-color: #616161;
  }
  
  /* 编辑表单样式 */
  .edit-form {
    margin-top: 20px;
  }
  
  .form-item {
    margin-bottom: 15px;
  }
  
  .form-item label {
    display: block;
    margin-bottom: 5px;
    font-weight: bold;
  }
  
  .form-item input, .form-item textarea {
    width: 100%;
    padding: 8px;
    border: 1px solid #ddd;
    border-radius: 4px;
  }
  
  .form-actions {
    text-align: center;
    margin-top: 20px;
  }
  
  /* 删除账号区域样式 */
  .delete-account-section {
    margin-top: 40px;
    padding: 20px;
    background-color: #ffebee;
    border-radius: 8px;
    border: 1px solid #ffcdd2;
  }
  
  .danger-title {
    color: #c62828;
    margin-top: 0;
  }
  
  .danger-warning {
    color: #b71c1c;
    font-weight: bold;
  }
  
  .delete-account-button {
    background-color: #f44336;
    color: white;
    font-weight: bold;
  }
  
  .delete-account-button:hover {
    background-color: #d32f2f;
  }
</style>