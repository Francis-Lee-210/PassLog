<!-- 
  组件名称：AvatarUpload
  功能说明：提供用户头像上传功能，包括文件选择、预览和上传
  作者：开发者名字
  协作说明：UI开发人员请只修改HTML结构和CSS样式部分，保留script中的交互逻辑
  重要提示：修改时请保留所有class名称，仅调整样式属性
-->

<script>
  import { createEventDispatcher } from 'svelte';
  import { makeClient } from '$lib/js/http.js';
  import urls from '$lib/js/api-urls.js';
  import { PUBLIC_API_BASE_URL } from '$env/static/public';

  const dispatch = createEventDispatcher();

  // 【重要：请勿修改】组件属性
  export let currentAvatar = '';
  export let userId = '';
  export let onUploadSuccess = () => {};
  
  // 新增：导出选中的文件，供父组件使用
  export let selectedFile = null;
  
  const http = makeClient();
  
  // 【重要：请勿修改】组件状态
  let previewUrl = '';
  let isUploading = false;
  let uploadError = '';
  let uploadSuccess = false;
  
  // 【重要：请勿修改】处理头像URL，确保它是完整的URL
  // 功能：统一处理不同格式的头像URL（完整URL、以/开头的路径、相对路径）
  function processAvatarUrl(url) {
    if (!url) return '';
    
    // 如果已经是完整URL，则直接使用
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    
    // 如果以/开头，则添加API基础URL（不包含/api部分）
    if (url.startsWith('/')) {
      const baseUrl = PUBLIC_API_BASE_URL?.replace('/api', '') || 'http://localhost:3000';
      return baseUrl + url;
    }
    
    // 如果是相对路径，则添加完整路径
    const baseUrl = PUBLIC_API_BASE_URL?.replace('/api', '') || 'http://localhost:3000';
    return baseUrl + '/' + url;
  }
  
  // 【重要：请勿修改】文件选择处理函数
  // 功能：处理用户选择的头像文件，生成预览图
  function handleFileSelect(event) {
    const file = event.target.files[0];

    if (!file) {
      selectedFile = null;
      previewUrl = '';
      return;
    }

    // 验证文件类型
    if (!file.type.match('image.*')) {
      uploadError = 'Please select an image file';
      selectedFile = null;
      previewUrl = '';
      setTimeout(() => {
        uploadError = '';
      }, 3000);
      return;
    }

    // 验证文件大小（10MB限制）
    if (file.size > 10 * 1024 * 1024) {
      uploadError = 'File size cannot exceed 10MB';
      selectedFile = null;
      previewUrl = '';
      setTimeout(() => {
        uploadError = '';
      }, 3000);
      return;
    }

    selectedFile = file;
    uploadError = '';
    uploadSuccess = false;

    // 生成预览图
    const reader = new FileReader();
    reader.onload = (e) => {
      previewUrl = e.target.result;
    };
    reader.readAsDataURL(file);

    // 立即触发事件，通知父组件文件已选择
    dispatch('uploadSuccess', file);
    onUploadSuccess(file);
  }
  
  // 【重要：请勿修改】上传头像处理函数
  // 功能：不再立即上传，而是触发父组件的回调，告知有新的头像文件需要在保存时上传
  function handleUpload() {
    if (!selectedFile) {
      uploadError = 'Please select an image to upload first';
      setTimeout(() => {
        uploadError = '';
      }, 3000);
      return;
    }
    
    // 不立即上传，而是触发回调告知父组件有新头像
    uploadSuccess = true;
    
    // 调用父组件的回调，传递选中的文件信息
    onUploadSuccess({ hasNewAvatar: true, file: selectedFile });
    
    // 3秒后清除成功提示
    setTimeout(() => {
      uploadSuccess = false;
    }, 3000);
  }
  
  // 新增：实际的上传方法，供父组件调用
  export async function uploadAvatar() {
    if (!selectedFile) {
      return null;
    }
    
    try {
      isUploading = true;
      uploadError = '';
      
      // 创建FormData对象
      const formData = new FormData();
      formData.append('profilePic', selectedFile);
      if (userId) {
        formData.append('userId', userId);
      }
      
      // 发送文件上传请求
      const response = await http.upload(
        urls.users.uploadProfilePic,
        formData
      );
      
      // 处理上传成功的响应
      if (response.profilePicUrl || response.avatarUrl) {
        // 更新当前头像URL
        currentAvatar = processAvatarUrl(response.profilePicUrl || response.avatarUrl);
        
        // 重置状态
        selectedFile = null;
        previewUrl = '';
        
        return response;
      }
      return null;
    } catch (err) {
      console.error('Avatar upload failed:', err);
      uploadError = err.message || 'Avatar upload failed, please try again';
      throw err;
    } finally {
      isUploading = false;
    }
  }
  
  // 【重要：请勿修改】取消上传
  // 功能：取消当前选择的文件并重置预览
  function cancelUpload() {
    selectedFile = null;
    previewUrl = '';
    uploadError = '';
    uploadSuccess = false;
    
    // 清空文件输入
    const fileInput = document.getElementById('avatar-upload-input');
    if (fileInput) {
      fileInput.value = '';
    }
  }
</script>

<!-- 头像上传组件容器 - 可修改样式 -->
<div class="avatar-upload-container">
  <!-- 头像预览区域 - 可修改样式 -->
  <div class="avatar-preview-container">
    {#if previewUrl}
      <!-- 预览图显示 - 可修改样式 -->
      <div class="preview-section">
        <img
          class="avatar-preview"
          src={previewUrl}
          alt="Preview avatar"
          on:error={(e) => {
            console.error('Failed to load preview image:', e);
            e.target.style.display = 'none';
          }}
        />
        <p class="preview-label">Preview</p>
      </div>
    {:else if currentAvatar}
      <!-- 当前头像显示 - 可修改样式 -->
      <div class="current-avatar-section">
        <img
          class="current-avatar"
          src={processAvatarUrl(currentAvatar)}
          alt="Current avatar"
          on:error={(e) => {
            console.error('Failed to load current avatar:', e);
            e.target.style.display = 'none';
          }}
        />
        <p class="current-avatar-label">Current Avatar</p>
      </div>
    {:else}
      <!-- 无头像占位符 - 可修改样式 -->
      <div class="no-avatar-placeholder">
        <p class="placeholder-text">No Avatar</p>
      </div>
    {/if}
  </div>
  
  <!-- 文件选择区域 - 可修改样式 -->
  <div class="file-selection-container">
    <!-- 隐藏的文件输入 - 保留功能，不要删除 -->
    <input 
      id="avatar-upload-input"
      type="file" 
      accept="image/*" 
      on:change={handleFileSelect}
      class="file-input"
    />
    
    <!-- 文件选择按钮 - 可修改样式 -->
    <button
      type="button"
      class="select-file-button"
      on:click={() => document.getElementById('avatar-upload-input')?.click()}
      disabled={isUploading}
    >
      Select Image
    </button>

    <!-- 上传按钮 - 可修改样式 -->
    {#if selectedFile}
      <button
        type="button"
        class="upload-button"
        on:click={handleUpload}
        disabled={isUploading}
      >
        {#if isUploading}
          Uploading...
        {:else}
          Upload Avatar
        {/if}
      </button>

      <!-- 取消按钮 - 可修改样式 -->
      <button
        type="button"
        class="cancel-button"
        on:click={cancelUpload}
        disabled={isUploading}
      >
        Cancel
      </button>
    {/if}
  </div>
  
  <!-- 消息提示区域 - 可修改样式 -->
  <div class="message-section">
    <!-- 错误消息 - 可修改样式 -->
    {#if uploadError}
      <div class="error-message">
        <p>{uploadError}</p>
      </div>
    {/if}
    
    <!-- 成功消息 - 可修改样式 -->
    {#if uploadSuccess}
      <div class="success-message">
        <p>Avatar uploaded successfully!</p>
      </div>
    {/if}

    <!-- 提示文本 - 可修改样式 -->
    <div class="hint-text">
      <p>Supports JPG, PNG, GIF formats. Maximum file size: 10MB</p>
    </div>
  </div>
</div>

<style>
  /* 【可安全修改】容器样式 */
  .avatar-upload-container {
    margin-top: 15px;
    padding: 15px;
    border-radius: 8px;
    background-color: #fff;
    border: 1px solid #e0e0e0;
  }
  
  /* 【可安全修改】预览区域样式 */
  .avatar-preview-container {
    display: flex;
    justify-content: center;
    margin-bottom: 15px;
    min-height: 100px;
  }
  
  .preview-section,
  .current-avatar-section {
    text-align: center;
  }
  
  .avatar-preview,
  .current-avatar {
    width: 100px;
    height: 100px;
    border-radius: 50%;
    object-fit: cover;
    border: 2px solid #ddd;
  }
  
  .preview-label,
  .current-avatar-label {
    margin-top: 5px;
    font-size: 14px;
    color: #666;
  }
  
  .no-avatar-placeholder {
    width: 100px;
    height: 100px;
    border-radius: 50%;
    background-color: #f5f5f5;
    display: flex;
    justify-content: center;
    align-items: center;
    border: 2px dashed #ddd;
  }
  
  .placeholder-text {
    color: #999;
    font-size: 14px;
  }
  
  /* 【可安全修改】文件选择区域样式 */
  .file-selection-container {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-bottom: 15px;
  }
  
  .file-input {
    display: none;
  }
  
  .select-file-button {
    padding: 8px 16px;
    background-color: #2196F3;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
  }
  
  .select-file-button:hover:not(:disabled) {
    background-color: #1976D2;
  }
  
  .upload-button {
    padding: 8px 16px;
    background-color: #4CAF50;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
  }
  
  .upload-button:hover:not(:disabled) {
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
  
  .cancel-button:hover:not(:disabled) {
    background-color: #d32f2f;
  }
  
  .select-file-button:disabled,
  .upload-button:disabled,
  .cancel-button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  
  /* 【可安全修改】消息区域样式 */
  .message-section {
    margin-top: 10px;
  }
  
  .error-message {
    padding: 8px;
    background-color: #ffebee;
    border-left: 4px solid #f44336;
    color: #c62828;
    margin-bottom: 8px;
    border-radius: 4px;
  }
  
  .success-message {
    padding: 8px;
    background-color: #e8f5e9;
    border-left: 4px solid #4CAF50;
    color: #2e7d32;
    margin-bottom: 8px;
    border-radius: 4px;
  }
  
  .hint-text {
    font-size: 12px;
    color: #757575;
  }
</style>