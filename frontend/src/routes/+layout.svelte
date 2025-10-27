<script>
  import "$lib/css/app.css";
  import SettingSidebar from "$lib/components/settings/SettingSidebar.svelte";

  import { page } from "$app/stores";
  $: path = $page.url.pathname;

  let sidebarOpen = false;

  function toggleSidebar() {
    sidebarOpen = !sidebarOpen;
  }

  function closeSidebar() {
    sidebarOpen = false;
  }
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
      <span style="--index: 6;">F</span>
      <span style="--index: 7;">O</span>
      <span style="--index: 8;">R</span>
      <span style="--index: 9;"> </span>
      <span style="--index: 10;">S</span>
      <span style="--index: 11;">E</span>
      <span style="--index: 12;">T</span>
      <span style="--index: 13;">T</span>
      <span style="--index: 14;">I</span>
      <span style="--index: 15;">N</span>
      <span style="--index: 16;">G</span>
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

<main class:blurred={sidebarOpen}>
  <slot />
</main>

<SettingSidebar bind:isSidebarOpen={sidebarOpen} on:close={closeSidebar} />

<!-- <footer>
  <div class="wrapper">
    <input type="checkbox" />
    <div class="moreButton"></div>
    <div class="profile"></div>
    <div class="darkmode"></div>
  </div>
</footer> -->

<style>
  :global(body) {
    margin: 0;
    padding: 0;
    font-family:system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
    background: #F2F4F3;
    min-height: 100vh;
  }

  main {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 100vh;
    width: 100%;
    padding: 0;
    margin: 0;
    position: relative;
    z-index: 1;
    box-sizing: border-box;
    transition: all 0.3s ease-in-out;
  }

  main.blurred {
    filter: blur(8px) saturate(1.2);
    transform: scale(0.98);
    transition: all 0.3s ease-in-out;
  }

  /* Setting Button CSS */
  header {
    position: fixed;
    top: 20px;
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

  /* More Button CSS */
  /* .wrapper {
    width: 90px;
    height: 90px;
    position: relative;
    border-radius: 90px;
    display: flex;
    justify-content: center;
    align-items: center;
  }

  .moreButton {
    background: var(--IGOR_PINK);
    width: 90px;
    height: 90px;
    position: relative;
    z-index: 3;
    border-radius: 90px;
    box-shadow: 0 10px 30px rgba(65, 72, 86, 0.05);
    display: flex;
    justify-content: center;
    align-items: center;
    -webkit-animation: plus-animation-reverse 0.5s ease-out forwards;
            animation: plus-animation-reverse 0.5s ease-out forwards;
  }

  .moreButton::before,
  .moreButton::after {
    content: "";
    position: absolute;
    display: block;
    background: #fff;
    border-radius: 4px;
  }

  .moreButton::before {
    width: 4px;
    height: 28px;
  }

  .moreButton::after {
    width: 28px;
    height: 4px;
  } */


</style>