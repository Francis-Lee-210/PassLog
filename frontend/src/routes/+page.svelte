<script>
  // import { PUBLIC_IMAGES_URL } from "$env/static/public";
  // import MessageView from "$lib/components/MessageView.svelte";
  import LoginModal from "$lib/components/login_signup/LoginModal.svelte";
  import SignUpModal from "$lib/components/login_signup/SignUpModal.svelte";

  import { goto } from "$app/navigation";
  export let data;

  let showLoginModal = false;
  let showSignUpModal = false;
  
  // 打开登录弹窗
  function openLoginModal() {
    showLoginModal = true;
  }
  
  // 关闭登录弹窗
  function closeLoginModal() {
    showLoginModal = false;
  }
  
  // 打开注册弹窗
  function openSignUpModal() {
    goto('/register');
  }
  
  // 关闭注册弹窗
  function closeSignUpModal() {
    showSignUpModal = false;
  }

</script>

<svelte:head>
  <title>Home</title>
</svelte:head>

<div class="welcome_container">
  <div class="welcome_content">
    <h1 class="welcome_title">Welcome</h1>
    <h1 class="welcome_title">To</h1>
    <h1 class="welcome_title">PassLog</h1>
  </div>

  <div class="action_container">
    {#if data.user}
      <div class="user_welcome">
        <h1 class="username">@{data.user.username}</h1>
      </div>
    {:else}
      <div class="login_container">
        <div class="loginButton_container">
          <button class="loginButton" on:click={openLoginModal} on:keydown={(e)=>e.key === 'Enter' && openLoginModal}>Login</button>
        </div>
        <div class="signupButton_container">
          <button class="signupButton" on:click={openSignUpModal} on:keydown={(e)=>e.key === 'Enter' && openSignUpModal()}>Sign Up</button>
        </div>
      </div>
    {/if}
  </div>
</div>

<LoginModal bind:isOpen={showLoginModal} on:close={closeLoginModal} />
<SignUpModal bind:isOpen={showSignUpModal} on:close={closeSignUpModal} />

<!-- These images are stored on our Express server. -->
<!-- <img src={`${PUBLIC_IMAGES_URL}/Dragonite.png`} alt="Dragonite" style="width: 320px" />
$IMAGE -->

<!-- <h2>Messages from server</h2>
{#each data.messages as message (message.id)}
  <MessageView {message} />
{/each} -->

<style>
  @import url('https://fonts.googleapis.com/css2?family=Rock+Salt&display=swap');

  :global(body) {
    background: linear-gradient(135deg, var(--login-button-purple), var(--signup-button-red));
    min-height: 100vh;
    margin: 0;
    padding: 0;
  }

  .welcome_container {
    width: 100%;
    margin-top: 150px;
  }

  .welcome_content {
    text-align: center;
  }

  .welcome_title {
    font-size: 4rem;;
    margin: 2rem 0;
    line-height: 1.3;
    color: #eaeaf3;
    font-family: 'Rock Salt', cursive;
    font-weight: 800;
    font-style: normal;
  }

  .action_container {
    display: flex;
    justify-content: center;
    align-items: center;
    margin-top: 5rem;
    width: 100%;
  }

  .username {
    font-size: 2.3rem;
    color: var(--login-button-purple);
    line-height: 1.3;
    margin: 0 0 1rem 0;
    font-weight: 800;
    font-family: 'Rock Salt', cursive;
    font-style: normal;
  }

  .login_container {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 4rem;
    margin-top: 5rem;
    width: 100%;
  }

  .loginButton_container, .signupButton_container {
    display: flex;
    justify-content: center;
    align-items: center;
  }

  .loginButton{
    cursor: pointer;
    width: 184px;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    font-size: 1.125rem;
    font-weight: 800;
    color: #FFFFFF;
    background: #644dff;
    border: 2px solid #4836bb;
    border-radius: 0.75rem;
    box-shadow: 0 8px 0 #4836bb;
    transform: skew(-10deg);
    transition: all 0.1s ease;
    filter: drop-shadow(0 15px 20px #654dff63);
  }

  .loginButton:active {
    letter-spacing: 0px;
    transform: skew(-10deg) translateY(8px);
    box-shadow: 0 0 0 #654dff63;
  }

  .signupButton{
    cursor: pointer;
    width: 184px;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    font-size: 1.125rem;
    font-weight: 800;
    color: #FFFFFF;
    background: #ff6b6b;
    border: 2px solid #bb4848;
    border-radius: 0.75rem;
    box-shadow: 0 8px 0 #bb4848;
    transform: skew(-10deg);
    transition: all 0.1s ease;
    filter: drop-shadow(0 15px 20px #ff6b6b63);
  }

  .signupButton:active {
    letter-spacing: 0px;
    transform: skew(-10deg) translateY(8px);
    box-shadow: 0 0 0 #ff6b6b63;
  }

  @media (max-width: 1024px) {
    .welcome_title {
      font-size: 3rem;
      margin: 1.5rem 0;
    }

    .username {
      font-size: 2rem;
    }

    .login_container {
      gap: 3rem;
      margin-top: 4rem;
    }
  }

  @media (max-width: 768px) {
    .welcome_container {
      margin-top: 100px;
    }

    .welcome_title {
      font-size: 2.5rem;
      margin: 1rem 0;
    }

    .action_container {
      margin-top: 3rem;
    }

    .username {
      font-size: 1.6rem;
    }

    .login_container {
      flex-direction: column;
      gap: 2rem;
      margin-top: 3rem;
    }

    .loginButton, .signupButton {
      width: 200px;
      height: 50px;
      font-size: 1.1rem;
    }
  }

  @media (max-width: 480px) {
    .welcome_container {
      margin-top: 80px;
      padding: 0 15px;
    }

    .welcome_title {
      font-size: 2rem;
      margin: 0.8rem 0;
    }

    .action_container {
      margin-top: 4.5rem;
    }

    .username {
      font-size: 1.3rem;
      margin-top: 1.5rem;
    }

    .login_container {
      gap: 1.5rem;
      margin-top: 2rem;
    }

    .loginButton, .signupButton {
      width: 160px;
      height: 45px;
      font-size: 1rem;
      box-shadow: 0 6px 0 #4836bb;
    }

    .loginButton:active {
      transform: skew(-10deg) translateY(6px);
    }

    .signupButton {
      box-shadow: 0 6px 0 #bb4848;
    }

    .signupButton:active {
      transform: skew(-10deg) translateY(6px);
    }
  }

  @media (max-width: 360px) {
    .welcome_container {
      margin-top: 70px;
      padding: 0 10px;
    }

    .welcome_title {
      font-size: 1.8rem;
      margin: 0.7rem 0;
    }

    .action_container {
      margin-top: 5rem;
    }

    .username {
      font-size: 1.2rem;
      margin-top: 1.5rem;
    }

    .login_container {
      gap: 1.2rem;
      margin-top: 1.8rem;
    }

    .loginButton, .signupButton {
      width: 140px;
      height: 42px;
      font-size: 0.95rem;
      box-shadow: 0 5px 0 #4836bb;
    }

    .loginButton:active {
      transform: skew(-10deg) translateY(5px);
    }

    .signupButton {
      box-shadow: 0 5px 0 #bb4848;
    }

    .signupButton:active {
      transform: skew(-10deg) translateY(5px);
    }
  }
</style>