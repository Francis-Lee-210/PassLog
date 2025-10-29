<!-- 
  组件名称：AvatarUpload
  功能说明：提供用户头像上传功能，包括文件选择、预览和上传
  作者：开发者名字
  协作说明：UI开发人员请只修改HTML结构和CSS样式部分，保留script中的交互逻辑
  重要提示：修改时请保留所有class名称，仅调整样式属性
-->

<script>
  import { makeClient } from '$lib/js/http.js';
  import urls from '$lib/js/api-urls.js';
  import { PUBLIC_API_BASE_URL, PUBLIC_IMAGES_URL } from '$env/static/public';
  
  // 【重要：请勿修改】组件属性
  export let currentAvatar = '';
  export let userId = '';
  export let onUploadSuccess = () => {};
  
  const http = makeClient();
  
  // 【重要：请勿修改】组件状态
  let selectedFile = null;
  let previewUrl = '';
  let isUploading = false;
  let uploadError = '';
  let uploadSuccess = false;
  
  // 【重要：请勿修改】处理头像URL，确保它是完整的URL
  // 功能：统一处理不同格式的头像URL（完整URL、以/开头的路径、相对路径）
  function processAvatarUrl(url) {
    // 如果没有头像URL，返回默认头像
    if (!url) return '/default-avatar.svg';
    
    // 确保URL格式正确
    let processedUrl = url;
    
    // 如果URL已经是以http开头的完整URL，直接使用
    if (processedUrl.startsWith('http://') || processedUrl.startsWith('https://')) {
      return processedUrl;
    }
    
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
    
    return processedUrl;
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
      uploadError = '请选择图片文件';
      selectedFile = null;
      previewUrl = '';
      setTimeout(() => {
        uploadError = '';
      }, 3000);
      return;
    }
    
    // 验证文件大小（10MB限制）
    if (file.size > 10 * 1024 * 1024) {
      uploadError = '文件大小不能超过10MB';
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
  }
  
  // 【重要：请勿修改】上传头像处理函数
  // 功能：将选择的头像文件上传到后端服务器
  async function handleUpload() {
    if (!selectedFile) {
      uploadError = '请先选择要上传的图片';
      setTimeout(() => {
        uploadError = '';
      }, 3000);
      return;
    }
    
    try {
      isUploading = true;
      uploadError = '';
      uploadSuccess = false;
      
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
        
        // 调用父组件的上传成功回调函数
        onUploadSuccess(response);
        
        // 重置状态
        selectedFile = null;
        previewUrl = '';
        uploadSuccess = true;
        
        // 3秒后清除成功提示
        setTimeout(() => {
          uploadSuccess = false;
        }, 3000);
      }
    } catch (err) {
      console.error('头像上传失败:', err);
      uploadError = err.message || '头像上传失败，请重试';
      
      // 3秒后清除错误提示
      setTimeout(() => {
        uploadError = '';
      }, 3000);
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
          alt="预览头像" 
          on:error={(e) => {
            console.error('预览图加载失败:', e);
            e.target.style.display = 'none';
          }}
        />
        <p class="preview-label">预览</p>
      </div>
    {:else if currentAvatar}
      <!-- 当前头像显示 - 可修改样式 -->
      <div class="current-avatar-section">
        <img 
          class="current-avatar" 
          src={processAvatarUrl(currentAvatar)} 
          alt="当前头像" 
          on:error={(e) => {
            console.error('当前头像加载失败:', e);
            // 加载失败时使用默认头像
            e.target.src = '/default-avatar.svg';
            e.target.style.display = 'block';
          }}
        />
        <p class="current-avatar-label">当前头像</p>
      </div>
    {:else}
      <!-- 无头像占位符 - 可修改样式 -->
      <div class="no-avatar-placeholder">
        <p class="placeholder-text">无头像</p>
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
      选择图片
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
          上传中...
        {:else}
          上传头像
        {/if}
      </button>
      
      <!-- 取消按钮 - 可修改样式 -->
      <button 
        type="button" 
        class="cancel-button"
        on:click={cancelUpload}
        disabled={isUploading}
      >
        取消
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
        <p>头像上传成功！</p>
      </div>
    {/if}
    
    <!-- 提示文本 - 可修改样式 -->
    <div class="hint-text">
      <p>支持jpg、png、gif格式，文件大小不超过10MB</p>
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