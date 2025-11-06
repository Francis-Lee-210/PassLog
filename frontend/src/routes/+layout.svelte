<script>
  import { onMount, onDestroy } from 'svelte';
  import "$lib/css/app.css";
  import SettingSidebar from "$lib/components/settings/SettingSidebar.svelte";
  import NotificationDropdown from "$lib/components/others/NotificationDropdown.svelte";

  import { page } from "$app/stores";
  $: path = $page.url.pathname;

  let sidebarOpen = false;
  let isLoggedIn = false;
  let notificationKey = 0; // Force remount when login status changes

  function toggleSidebar() {
    sidebarOpen = !sidebarOpen;
  }

  function closeSidebar() {
    sidebarOpen = false;
  }

  // Check login status
  function checkLoginStatus() {
    try {
      const hasToken = !!localStorage.getItem('token');
      if (hasToken !== isLoggedIn) {
        isLoggedIn = hasToken;
        // Force remount NotificationDropdown when login status changes
        notificationKey++;
      }
      return hasToken;
    } catch {
      return false;
    }
  }

  // Poll for login status changes
  let loginCheckInterval;

  onMount(() => {
    // Initial check
    checkLoginStatus();

    // Check login status every 2 seconds
    loginCheckInterval = setInterval(() => {
      checkLoginStatus();
    }, 2000);
  });

  onDestroy(() => {
    if (loginCheckInterval) {
      clearInterval(loginCheckInterval);
    }
  });
</script>

<header>
  <button class="button" on:click={toggleSidebar}>
    <p class="button__text">
      <span style="--index: 0;">C</span>
      <span style="--index: 1;">L</span>
      <span style="--index: 2;">I</span>
      <span style="--index: 3;">C</span>
      <span style="--index: 4;">K</span>
      <span style="--index: 5;"> </span>
      <span style="--index: 6;"> </span>
      <span style="--index: 7;">F</span>
      <span style="--index: 8;">O</span>
      <span style="--index: 9;">R</span>
      <span style="--index: 10;"> </span>
      <span style="--index: 11;"> </span>
      <span style="--index: 12;">M</span>
      <span style="--index: 13;">O</span>
      <span style="--index: 14;">R</span>
      <span style="--index: 15;">E</span>
    </p>

    <div class="button__circle">
      <svg
        viewBox="0 0 14 15"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        class="button__icon"
        width="14"
      >
        <path
          d="M13.376 11.552l-.264-10.44-10.44-.24.024 2.28 6.96-.048L.2 12.56l1.488 1.488 9.432-9.432-.048 6.912 2.304.024z"
          fill="currentColor"
        ></path>
      </svg>

      <svg
        viewBox="0 0 14 15"
        fill="none"
        width="14"
        xmlns="http://www.w3.org/2000/svg"
        class="button__icon button__icon--copy"
      >
        <path
          d="M13.376 11.552l-.264-10.44-10.44-.24.024 2.28 6.96-.048L.2 12.56l1.488 1.488 9.432-9.432-.048 6.912 2.304.024z"
          fill="currentColor"
        ></path>
      </svg>
    </div>
  </button>
</header>

<!-- Navbar -->
<nav class="navbar" class:blurred={sidebarOpen}>
  <div class="navbar__container">
    <div class="navbar__brand">
      <a href="/" class="brand__link">
        <span class="brand__text">WE SHALL PASS</span>
      </a>
    </div>

    <div class="navbar__menu">
      <a href="/" class="nav__link" class:active={path === '/'}>
        <svg class="nav__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
          <polyline points="9,22 9,12 15,12 15,22"></polyline>
        </svg>
        <span>Home</span>
      </a>

      <a href="/ArticleAbstracts" class="nav__link" class:active={path === '/ArticleAbstracts'}>
        <svg class="nav__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
          <polyline points="14,2 14,8 20,8"></polyline>
          <line x1="16" y1="13" x2="8" y2="13"></line>
          <line x1="16" y1="17" x2="8" y2="17"></line>
          <polyline points="10,9 9,9 8,9"></polyline>
        </svg>
        <span>Articles</span>
      </a>

      <a href="/articles/my" class="nav__link" class:active={path === '/articles/my'}>
        <svg class="nav__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
          <polyline points="14,2 14,8 20,8"></polyline>
          <line x1="16" y1="13" x2="8" y2="13"></line>
          <line x1="16" y1="17" x2="8" y2="17"></line>
          <circle cx="12" cy="11" r="1"></circle>
        </svg>
        <span>My Articles</span>
      </a>

      <a href="/articles/new" class="nav__link" class:active={path === '/articles/new'}>
        <svg class="nav__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
          <polyline points="14,2 14,8 20,8"></polyline>
          <line x1="12" y1="11" x2="12" y2="17"></line>
          <line x1="9" y1="14" x2="15" y2="14"></line>
        </svg>
        <span>New Article</span>
      </a>

      <a href="/favorites" class="nav__link" class:active={path === '/favorites'}>
        <svg class="nav__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
        </svg>
        <span>Favorites</span>
      </a>

      <a href="/profile" class="nav__link" class:active={path === '/profile'}>
        <svg class="nav__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
          <circle cx="12" cy="7" r="4"></circle>
        </svg>
        <span>Profile</span>
      </a>

      <!-- Notification Dropdown - Only show when logged in -->
      {#if isLoggedIn}
        <div class="notification-wrapper">
          <NotificationDropdown key={notificationKey} />
        </div>
      {/if}
    </div>
  </div>
</nav>

<main class:blurred={sidebarOpen}>
  <slot />
</main>

{#if sidebarOpen}
  <SettingSidebar bind:isSidebarOpen={sidebarOpen} on:close={closeSidebar} />
{/if}

<style>
  :global(html) {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  :global(body) {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    font-family:system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
    background: linear-gradient(135deg, var(--login-button-purple), var(--signup-button-red));
    background-attachment: fixed;
    min-height: 100vh;
  }

  :global(*) {
    box-sizing: border-box;
  }

  main {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: calc(100vh - 80vh);
    width: 100%;
    padding: 0;
    margin-top: 80px;
    position: relative;
    z-index: 1;
    transition: all 0.3s ease-in-out;
  }

  main.blurred {
    filter: blur(8px) saturate(1.2);
    transform: scale(0.98);
    transition: all 0.3s ease-in-out;
  }

  /* Navbar */
  .navbar {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    width: 100%;
    height: 80px;
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    border-bottom: 1px solid rgba(0, 0, 0, 0.1);
    z-index: 900;
    transition: all 0.3s ease-in-out;
  }

  .navbar.blurred {
    filter: blur(8px) saturate(1.2);
    transform: scale(0.98);
    transition: all 0.3s ease-in-out;
  }

  .navbar__container {
    width: 100%;
    max-width: 100%;
    height: 100%;
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    padding: 0 1rem;
  }

  .navbar__brand {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    justify-self: start;
  }

  .brand__link {
    text-decoration: none;
    color: var(--ink-black);
    font-weight: bold;
    font-size: 1.5rem;
    transition: all 0.3s ease;
    white-space: nowrap;
  }

  .brand__link:hover {
    color: var(--IGOR_PINK);
    transform: scale(1.05);
  }

  .brand__text {
    background: linear-gradient(45deg, var(--login-button-purple), var(--signup-button-red));
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    font-weight: 800;
    letter-spacing: 1px;
    white-space: nowrap;
  }

  .navbar__menu {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    flex-wrap: nowrap;
    grid-column: 2;
  }

  .notification-wrapper {
    position: relative;
    display: flex;
    align-items: center;
    flex-shrink: 0;
  }

  /* Remove shadow from notification button in navbar and disable transform */
  .notification-wrapper :global(.notification-button) {
    box-shadow: none !important;
    transform: none !important;
  }

  .notification-wrapper :global(.notification-button:hover) {
    box-shadow: none !important;
    transform: none !important;
  }

  .notification-wrapper :global(.notification-button:active) {
    box-shadow: none !important;
    transform: none !important;
  }

  /* Increase z-index for dropdown */
  .notification-wrapper :global(.notification-dropdown) {
    z-index: 1100 !important;
  }

  .nav__link {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem 1rem;
    text-decoration: none;
    color: #666;
    font-weight: 500;
    border-radius: 12px;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    position: relative;
    overflow: hidden;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .nav__link span {
    white-space: nowrap;
  }

  .nav__link::before {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.4), transparent);
    transition: left 0.5s;
  }

  .nav__link:hover::before {
    left: 100%;
  }

  .nav__link:hover {
    background: var(--login-button-purple);
    color: white;
    box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
  }

  .nav__link.active {
    background: var(--signup-button-red);
    color: white;
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
  }

  .nav__link.active:hover {
    background: var(--signup-button-red);
    color: white;
  }

  .nav__icon {
    width: 20px;
    height: 20px;
    stroke-width: 2;
    flex-shrink: 0;
  }

  /* Setting Button CSS */
  header {
    position: fixed;
    top: 100px;
    right: 20px;
    z-index: 1000;
  }

  .button {
    cursor: pointer;
    border: none;
    background: var(--IGOR_PINK);
    color: #fff;
    width: 100px;
    height: 100px;
    border-radius: 50%;
    overflow: hidden;
    position: relative;
    display: grid;
    place-content: center;
    transition:
      background 0.8s ease-in-out,
      transform 200ms;
    font-weight: 600;
  }

  .button__text {
    position: absolute;
    inset: 0;
    animation: text-rotation 8s linear infinite;
  }

  .button__text span {
    position: absolute;
    left: 50%;
    top: 50%;
    transform: 
      translate(-50%, -50%)
      rotate(calc(20deg * var(--index)))
      translateY(-35px);
    transform-origin: center;
  }

  .button__circle {
    position: relative;
    width: 40px;
    height: 40px;
    overflow: hidden;
    background: #fff;
    color: var(--IGOR_PINK);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .button__icon--copy {
    position: absolute;
    transform: translate(-150%, 150%);
  }

  .button:hover {
    background: #000;
    transform: scale(1.05);
  }

  .button__icon {
    transition: color 0.8s ease-in-out;
  }

  .button:hover .button__icon {
    color: #000;
  }

  .button:hover .button__icon:first-child {
    transition: transform 1s ease-in-out;
    transform: translate(150%, -150%);
  }

  .button:hover .button__icon--copy {
    transition: transform 1s ease-in-out 0.1s;
    transform: translate(0);
  }

  @keyframes text-rotation {
    to {
      rotate: 360deg;
    }
  }

  @media (max-width: 1024px) {
    .navbar__menu {
      gap: 0.6rem;
    }

    .nav__link {
      padding: 0.6rem 0.8rem;
      font-size: 0.9rem;
    }

    .nav__icon {
      width: 18px;
      height: 18px;
    }

    .brand__link {
      font-size: 1.3rem;
    }

    .button {
      width: 80px;
      height: 80px;
    }

    .button__circle {
      width: 32px;
      height: 32px;
    }

    .button__text {
      font-size: 0.75rem;
    }

    .button__text span {
      transform:
        translate(-50%, -50%)
        rotate(calc(20deg * var(--index)))
        translateY(-30px);
    }
  }

  @media (max-width: 950px) {
    .navbar__menu {
      gap: 0.4rem;
    }

    .nav__link {
      padding: 0.55rem 0.7rem;
      font-size: 0.85rem;
    }

    .nav__icon {
      width: 19px;
      height: 19px;
    }

    .brand__link {
      font-size: 1.2rem;
    }
  }

  @media (max-width: 900px) {
    .navbar__brand {
      display: none;
    }

    .navbar__container {
      display: flex;
      justify-content: center;
      align-items: center;
      position: relative;
    }

    .navbar__menu {
      gap: 0.4rem;
    }

    .nav__link {
      padding: 0.65rem;
      gap: 0;
      border-radius: 50%;
      min-width: 44px;
      min-height: 44px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .nav__link span {
      display: none;
    }

    .nav__link:hover {
      transform: scale(1.1);
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.15);
    }

    .nav__link.active {
      transform: scale(1.05);
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.25);
    }

    .nav__link.active:hover {
      transform: scale(1.1);
    }

    .nav__icon {
      width: 24px;
      height: 24px;
      stroke-width: 2.5;
    }

    .button {
      width: 75px;
      height: 75px;
    }

    .button__circle {
      width: 30px;
      height: 30px;
    }

    .button__text {
      font-size: 0.7rem;
    }

    .button__text span {
      transform:
        translate(-50%, -50%)
        rotate(calc(20deg * var(--index)))
        translateY(-28px);
    }
  }

  @media (max-width: 768px) {
    main {
      margin-top: 70px;
    }

    .navbar {
      height: 70px;
    }

    .navbar__container {
      padding: 0 0.5rem;
    }

    .navbar__menu {
      gap: 0.35rem;
    }

    .nav__link {
      padding: 0.6rem;
      min-width: 42px;
      min-height: 42px;
    }

    .nav__link:hover {
      transform: scale(1.08);
    }

    .nav__link.active:hover {
      transform: scale(1.08);
    }

    .nav__icon {
      width: 23px;
      height: 23px;
    }

    .brand__link {
      font-size: 1.1rem;
    }

    .button {
      width: 70px;
      height: 70px;
    }

    .button__circle {
      width: 28px;
      height: 28px;
    }

    .button__text {
      font-size: 0.65rem;
    }

    .button__text span {
      transform:
        translate(-50%, -50%)
        rotate(calc(20deg * var(--index)))
        translateY(-26px);
    }

    .notification-wrapper {
      position: relative;
      margin-left: 0;
    }
  }

  @media (max-width: 640px) {
    .navbar__menu {
      gap: 0.3rem;
    }

    .nav__link {
      padding: 0.55rem;
      min-width: 40px;
      min-height: 40px;
    }

    .nav__link:hover {
      transform: scale(1.06);
    }

    .nav__link.active:hover {
      transform: scale(1.06);
    }

    .nav__icon {
      width: 21px;
      height: 21px;
    }

    .button {
      width: 60px;
      height: 60px;
    }

    .button__circle {
      width: 24px;
      height: 24px;
    }

    .button__text {
      font-size: 0.6rem;
    }

    .button__text span {
      transform:
        translate(-50%, -50%)
        rotate(calc(20deg * var(--index)))
        translateY(-22px);
    }

    .brand__link {
      font-size: 1rem;
    }
  }

  @media (max-width: 480px) {
    .navbar__container {
      padding: 0 0.3rem;
    }

    .navbar__menu {
      gap: 0.25rem;
    }

    .nav__link {
      padding: 0.5rem;
      min-width: 38px;
      min-height: 38px;
    }

    .nav__link:hover {
      transform: scale(1.05);
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.15);
    }

    .nav__link.active {
      transform: scale(1.02);
    }

    .nav__link.active:hover {
      transform: scale(1.05);
    }

    .nav__icon {
      width: 20px;
      height: 20px;
      stroke-width: 2.5;
    }

    .brand__link {
      font-size: 0.9rem;
    }

    .button {
      width: 50px;
      height: 50px;
    }

    .button__circle {
      width: 18px;
      height: 18px;
    }

    .button__text {
      font-size: 0.5rem;
    }

    .button__text span {
      transform:
        translate(-50%, -50%)
        rotate(calc(20deg * var(--index)))
        translateY(-18px);
    }
  }
</style>