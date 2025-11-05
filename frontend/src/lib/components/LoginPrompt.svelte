<!-- 登录提示组件：用于统一显示需要登录的提示信息 -->
<script>
  // 提示消息内容
  export let message = "Please login first";
  // 按钮文本
  export let buttonText = "Login";
  // 登录页面URL
  export let loginUrl = "/login";
  // 点击处理函数（可选）
  export let onLoginClick;
</script>

<div class="login-prompt">
  <p class="login-prompt__message">{message}</p>
  {#if onLoginClick}
    <button class="login-prompt__button" on:click={onLoginClick}>
      {buttonText}
    </button>
  {:else}
    <a href={loginUrl} class="login-prompt__button">
      {buttonText}
    </a>
  {/if}
</div>

<style>
  .login-prompt {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 2rem;
    margin: 2rem auto;
    max-width: 400px;
    background-color: #f8f9fa;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    text-align: center;
  }

  .login-prompt__message {
    margin-bottom: 1.5rem;
    color: #333;
    font-size: 1.1rem;
    font-weight: 500;
  }

  .login-prompt__button {
    padding: 0.75rem 2rem;
    background-color: #007bff;
    color: white;
    border: none;
    border-radius: 4px;
    font-size: 1rem;
    font-weight: 500;
    cursor: pointer;
    transition: background-color 0.2s ease;
    text-decoration: none;
  }

  .login-prompt__button:hover {
    background-color: #0056b3;
  }

  .login-prompt__button:active {
    transform: translateY(1px);
  }
</style>