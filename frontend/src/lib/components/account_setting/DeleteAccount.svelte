<script>
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { makeClient } from '$lib/js/http.js';
  import urls from '$lib/js/api-urls.js';
  import { PUBLIC_API_BASE_URL } from '$env/static/public';
  import { fade, scale } from 'svelte/transition';
  import ErrorToast from '$lib/components/others/ErrorToast.svelte';

  const http = makeClient();
  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");

  let user = null;
  let isLoading = true;
  let error = '';
  let showDeleteDialog = false;
  let countdown = 30;
  let countdownInterval = null;
  let isDeleting = false;
  let errorMessage = '';

  // Handle avatar URL
  function avatarUrl(url) {
    if (!url) return "/default-avatar.svg";
    if (url.startsWith("http://") || url.startsWith("https://")) {
      return url;
    }
    return `${BASE}${url.startsWith("/") ? "" : "/"}${url}`;
  }

  // Load current user info
  async function loadUser() {
    try {
      isLoading = true;
      error = '';
      user = await http.get(urls.users.currentUser);
    } catch (err) {
      console.error('Failed to load user:', err);
      if (err.status === 401) {
        error = 'Please login first';
        setTimeout(() => goto('/'), 1500);
      } else {
        error = err.message || 'Failed to load user information';
      }
    } finally {
      isLoading = false;
    }
  }

  // Open delete confirmation dialog
  function openDeleteDialog() {
    showDeleteDialog = true;
    countdown = 30;
    startCountdown();
  }

  // Start countdown timer
  function startCountdown() {
    if (countdownInterval) clearInterval(countdownInterval);

    countdownInterval = setInterval(() => {
      countdown -= 1;
      if (countdown <= 0) {
        clearInterval(countdownInterval);
        countdownInterval = null;
      }
    }, 1000);
  }

  // Close dialog and reset countdown
  function closeDeleteDialog() {
    showDeleteDialog = false;
    if (countdownInterval) {
      clearInterval(countdownInterval);
      countdownInterval = null;
    }
    countdown = 30;
  }

  // Handle account deletion
  async function confirmDelete() {
    if (countdown > 0) return; // Prevent deletion if countdown not finished

    try {
      isDeleting = true;
      errorMessage = '';
      await http.del(urls.users.deleteAccount);

      // Clear token and redirect
      http.clearToken();
      localStorage.removeItem('token');

      // Redirect to home page
      window.location.href = '/';
    } catch (err) {
      console.error('Failed to delete account:', err);
      errorMessage = err.message || 'Failed to delete account. Please try again.';
      isDeleting = false;
    }
  }

  // Cleanup on component destroy
  function cleanup() {
    if (countdownInterval) {
      clearInterval(countdownInterval);
      countdownInterval = null;
    }
  }

  onMount(() => {
    loadUser();
    return cleanup;
  });
</script>

<svelte:head>
  <title>Delete Account</title>
</svelte:head>

{#if isLoading}
  <div class="loading_container">
    <p>Loading...</p>
  </div>
{:else if error}
  <div class="error_container">
    <p>{error}</p>
  </div>
{:else if user}
  <div class="delete_account_container">
    <!-- User Info Card -->
    <div class="user_info_card">
      <h2 class="card_title">Account Information</h2>

      <div class="user_content">
        <div class="avatar_section">
          <img
            class="user_avatar"
            src={avatarUrl(user.profile_pic_url)}
            alt="{user.username}'s avatar"
          />
        </div>

        <div class="info_section">
          <div class="info_item">
            <span class="info_label">Username:</span>
            <span class="info_value">{user.username}</span>
          </div>

          <div class="info_item">
            <span class="info_label">Real Name:</span>
            <span class="info_value">{user.real_name || 'Not set'}</span>
          </div>

          <div class="info_item">
            <span class="info_label">Birthday:</span>
            <span class="info_value">
              {user.birthday ? new Date(user.birthday).toLocaleDateString('en-US') : 'Not set'}
            </span>
          </div>

          <div class="info_item bio_item">
            <span class="info_label">Bio:</span>
            <span class="info_value">{user.bio || 'Not set'}</span>
          </div>
        </div>
      </div>

      <!-- Warning Section -->
      <div class="warning_section">
        <svg class="warning_icon" viewBox="0 0 24 24">
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
          <line x1="12" y1="9" x2="12" y2="13"></line>
          <line x1="12" y1="17" x2="12.01" y2="17"></line>
        </svg>
        <div class="warning_text">
          <h3>Danger Zone</h3>
          <p>Deleting your account is permanent and cannot be undone. All your articles, comments, likes, and favorites will be permanently removed.</p>
        </div>
      </div>

      <!-- Delete Button -->
      <button class="delete_button" on:click={openDeleteDialog}>
        DELETE ACCOUNT
      </button>
    </div>
  </div>

  <!-- Custom Countdown Delete Dialog -->
  {#if showDeleteDialog}
    <div
      class="dialog_overlay"
      on:click={closeDeleteDialog}
      on:keydown={(e) => e.key === 'Escape' && closeDeleteDialog()}
      role="presentation"
      transition:fade={{ duration: 200 }}
    >
      <!-- svelte-ignore a11y-no-static-element-interactions -->
      <!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
      <div
        class="dialog_content"
        role="dialog"
        aria-modal="true"
        on:click|stopPropagation
        on:keydown|stopPropagation
        transition:scale={{ duration: 200, start: 0.9 }}
      >
        <div class="dialog_header">
          <h3 class="dialog_title">Confirm Account Deletion</h3>
          <button class="close_button" on:click={closeDeleteDialog}>
            <svg viewBox="0 0 24 24">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <div class="dialog_body">
          <div class="countdown_display">
            {#if countdown > 0}
              <div class="countdown_circle">
                <span class="countdown_number">{countdown}</span>
              </div>
              <p class="countdown_text">Please wait {countdown} seconds...</p>
            {:else}
              <div class="countdown_circle ready">
                <svg class="ready_icon" viewBox="0 0 24 24">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </div>
              <p class="countdown_text ready">Ready to delete</p>
            {/if}
          </div>

          <p class="dialog_message">
            This action is <strong>permanent and irreversible</strong>. All your data including:
          </p>
          <ul class="deletion_list">
            <li>All articles you've published</li>
            <li>All comments you've made</li>
            <li>All your likes and favorites</li>
            <li>Your profile information</li>
          </ul>
          <p class="dialog_message">will be <strong>permanently deleted</strong>.</p>

          <!-- Error Toast in Dialog -->
          {#if errorMessage}
            <div class="dialog_error_toast">
              <ErrorToast message={errorMessage} onClose={() => errorMessage = ''} />
            </div>
          {/if}
        </div>

        <div class="dialog_buttons">
          <button class="cancel_button" on:click={closeDeleteDialog} disabled={isDeleting}>
            Cancel
          </button>
          <button
            class="confirm_delete_button"
            on:click={confirmDelete}
            disabled={countdown > 0 || isDeleting}
          >
            {isDeleting ? 'Deleting...' : 'Delete My Account'}
          </button>
        </div>
      </div>
    </div>
  {/if}
{/if}

<style>
  /* Loading & Error States */
  .loading_container,
  .error_container {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 300px;
    font-size: 1.2em;
    color: #666;
  }

  .error_container p {
    color: var(--accent-red, #ef4444);
    font-family: 'Rock Salt', cursive;
    font-size: 3rem;
    font-weight: 600;
  }

  /* Main Container */
  .delete_account_container {
    max-width: 800px;
    margin: 0 auto;
    padding: 2em 1em;
  }

  /* User Info Card */
  .user_info_card {
    background-color: var(--paper-white, #fff);
    border: var(--border-stroke, 0.2em) solid var(--ink-black, #212121);
    border-radius: 0.5em;
    padding: 2em;
    box-shadow: 0.5em 0.5em 0 var(--ink-black, #212121);
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }

  .user_info_card:hover {
    transform: translateY(-0.2em);
    box-shadow: 0.6em 0.6em 0 var(--ink-black, #212121);
  }

  .card_title {
    font-size: 2em;
    font-weight: 700;
    color: var(--ink-black, #212121);
    margin: 0 0 1em 0;
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .user_content {
    display: flex;
    gap: 2em;
    margin-bottom: 2em;
    align-items: flex-start;
  }

  /* Avatar Section */
  .avatar_section {
    flex-shrink: 0;
  }

  .user_avatar {
    width: 120px;
    height: 120px;
    border-radius: 50%;
    object-fit: cover;
    border: var(--border-stroke, 0.2em) solid var(--ink-black, #212121);
    box-shadow: 0.3em 0.3em 0 var(--ink-black, #212121);
  }

  /* Info Section */
  .info_section {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 0.75em;
  }

  .info_item {
    display: flex;
    gap: 0.75em;
    padding: 0.6em 0.75em;
    background-color: #f8f9fa;
    border-left: 4px solid var(--accent-blue, #3498db);
    border-radius: 0.3em;
    align-items: center;
    min-height: auto;
  }

  .info_item.bio_item {
    flex-direction: column;
    gap: 0.5em;
    align-items: flex-start;
    padding: 0.75em;
  }

  .info_label {
    font-weight: 700;
    color: var(--ink-black, #212121);
    min-width: 100px;
  }

  .info_value {
    color: #555;
    flex: 1;
  }

  /* Warning Section */
  .warning_section {
    display: flex;
    gap: 1em;
    padding: 1.5em;
    background-color: #fff3cd;
    border: var(--border-stroke, 0.15em) solid #ffc107;
    border-radius: 0.5em;
    margin-bottom: 2em;
    box-shadow: 0.2em 0.2em 0 #ffc107;
  }

  .warning_icon {
    width: 2.5em;
    height: 2.5em;
    stroke: #856404;
    fill: #ffc107;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
    flex-shrink: 0;
  }

  .warning_text h3 {
    margin: 0 0 0.5em 0;
    font-size: 1.2em;
    font-weight: 700;
    color: #856404;
  }

  .warning_text p {
    margin: 0;
    color: #856404;
    line-height: 1.5;
  }

  /* Delete Button */
  .delete_button {
    width: 100%;
    padding: 1em 2em;
    background-color: var(--accent-red, #ef4444);
    color: var(--paper-white, #fff);
    border: var(--border-stroke, 0.2em) solid var(--ink-black, #212121);
    border-radius: 0.5em;
    box-shadow: 0.3em 0.3em 0 var(--ink-black, #212121);
    cursor: pointer;
    font-weight: 700;
    font-size: 1.1em;
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    transition: all 0.2s ease;
  }

  .delete_button:hover {
    background-color: #dc2626;
    transform: translateY(-2px);
    box-shadow: 0.4em 0.4em 0 var(--ink-black, #212121);
  }

  .delete_button:active {
    transform: translate(0.2em, 0.2em);
    box-shadow: none;
  }

  /* Dialog Overlay */
  .dialog_overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0.7);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1000;
    backdrop-filter: blur(3px);
  }

  /* Dialog Content */
  .dialog_content {
    background-color: var(--paper-white, #fff);
    padding: 2em;
    border-radius: 0.5em;
    border: var(--border-stroke, 0.2em) solid var(--ink-black, #212121);
    box-shadow: 0.5em 0.5em 0 var(--ink-black, #212121);
    max-width: 500px;
    width: 90%;
    position: relative;
  }

  /* Error Toast in Dialog */
  .dialog_error_toast {
    margin-top: 1em;
  }

  .dialog_error_toast :global(.error_toast) {
    margin: 0;
  }

  .dialog_header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 1.5em;
    gap: 1em;
  }

  .dialog_title {
    margin: 0;
    font-size: 1.5em;
    font-weight: 700;
    color: var(--accent-red, #ef4444);
    flex: 1;
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
    text-transform: uppercase;
  }

  .close_button {
    background: none;
    border: none;
    cursor: pointer;
    padding: 0.25em;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 0.25em;
    transition: background-color 0.2s ease;
    flex-shrink: 0;
  }

  .close_button svg {
    width: 1.5em;
    height: 1.5em;
    stroke: var(--ink-black, #212121);
    stroke-width: 2.5;
    stroke-linecap: round;
  }

  .close_button:hover {
    background-color: var(--accent-red, #ef4444);
  }

  .close_button:hover svg {
    stroke: var(--paper-white, #fff);
  }

  /* Dialog Body */
  .dialog_body {
    margin-bottom: 2em;
  }

  /* Countdown Display */
  .countdown_display {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-bottom: 2em;
    padding: 1.5em;
  }

  .countdown_circle {
    width: 100px;
    height: 100px;
    border-radius: 50%;
    background-color: var(--accent-red, #ef4444);
    border: var(--border-stroke, 0.2em) solid var(--ink-black, #212121);
    box-shadow: 0.3em 0.3em 0 var(--ink-black, #212121);
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 1em;
    transition: all 0.3s ease;
  }

  .countdown_circle.ready {
    background-color: #4CAF50;
    animation: pulse 1.5s ease-in-out infinite;
  }

  @keyframes pulse {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.05); }
  }

  .countdown_number {
    font-size: 3em;
    font-weight: 700;
    color: var(--paper-white, #fff);
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
  }

  .ready_icon {
    width: 3em;
    height: 3em;
    stroke: var(--paper-white, #fff);
    stroke-width: 4;
    stroke-linecap: round;
    stroke-linejoin: round;
    fill: none;
  }

  .countdown_text {
    margin: 0;
    font-size: 1.1em;
    font-weight: 600;
    color: var(--accent-red, #ef4444);
  }

  .countdown_text.ready {
    color: #4CAF50;
  }

  .dialog_message {
    margin: 0 0 1em 0;
    color: var(--ink-black, #212121);
    line-height: 1.6;
  }

  .dialog_message strong {
    color: var(--accent-red, #ef4444);
  }

  .deletion_list {
    margin: 1em 0;
    padding-left: 1.5em;
    list-style: none;
  }

  .deletion_list li {
    position: relative;
    padding-left: 1.5em;
    margin-bottom: 0.5em;
    color: #555;
  }

  .deletion_list li::before {
    content: "";
    position: absolute;
    left: 0;
    color: var(--accent-red, #ef4444);
    font-weight: 700;
  }

  /* Dialog Buttons */
  .dialog_buttons {
    display: flex;
    justify-content: flex-end;
    gap: 1em;
  }

  .cancel_button,
  .confirm_delete_button {
    padding: 0.75em 1.5em;
    border: var(--border-stroke, 0.15em) solid var(--ink-black, #212121);
    border-radius: 0.3em;
    cursor: pointer;
    font-size: 1em;
    font-weight: 700;
    transition: all 0.2s ease;
    box-shadow: 0.15em 0.15em 0 var(--ink-black, #212121);
    text-transform: uppercase;
    font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
  }

  .cancel_button:active,
  .confirm_delete_button:active:not(:disabled) {
    transform: translate(0.1em, 0.1em);
    box-shadow: 0.05em 0.05em 0 var(--ink-black, #212121);
  }

  .cancel_button {
    background-color: var(--paper-white, #fff);
    color: var(--ink-black, #212121);
  }

  .cancel_button:hover:not(:disabled) {
    background-color: var(--ink-black, #212121);
    color: var(--paper-white, #fff);
  }

  .confirm_delete_button {
    background-color: var(--accent-red, #ef4444);
    color: var(--paper-white, #fff);
  }

  .confirm_delete_button:hover:not(:disabled) {
    background-color: #dc2626;
  }

  .confirm_delete_button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .cancel_button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  @media (max-width: 1024px) {
    .delete_account_container {
      max-width: 700px;
      padding: 1.5em 1em;
    }

    .user_info_card {
      padding: 1.8em;
    }

    .card_title {
      font-size: 1.8em;
    }

    .user_avatar {
      width: 100px;
      height: 100px;
    }
  }

  @media (max-width: 768px) {
    .delete_account_container {
      padding: 1em 0.5em;
    }

    .user_info_card {
      padding: 1.5em;
    }

    .card_title {
      font-size: 1.5em;
    }

    .user_content {
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 1.5em;
    }

    .user_avatar {
      width: 90px;
      height: 90px;
    }

    .info_section {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.6em;
    }

    .info_item {
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      text-align: left;
      padding: 0.5em 0.8em;
      width: 90%;
      max-width: 500px;
      margin: 0 auto;
      min-height: auto;
    }

    .info_item.bio_item {
      flex-direction: column;
      align-items: flex-start;
    }

    .info_label {
      min-width: auto;
      width: auto;
      flex-shrink: 0;
    }

    .info_value {
      width: auto;
      flex: 1;
      text-align: right;
    }

    .info_item.bio_item .info_value {
      text-align: left;
      width: 100%;
    }

    .warning_section {
      flex-direction: column;
      align-items: center;
      text-align: center;
      padding: 1.2em;
    }

    .warning_icon {
      width: 2.2em;
      height: 2.2em;
    }

    .warning_text h3 {
      font-size: 1.1em;
    }

    .delete_button {
      padding: 0.9em 1.8em;
      font-size: 1em;
    }

    .dialog_content {
      padding: 1.5em;
      max-width: 95%;
    }

    .dialog_title {
      font-size: 1.3em;
    }

    .dialog_buttons {
      flex-direction: column;
    }

    .cancel_button,
    .confirm_delete_button {
      width: 100%;
    }

    .countdown_circle {
      width: 80px;
      height: 80px;
    }

    .countdown_number {
      font-size: 2.5em;
    }

    .ready_icon {
      width: 2.5em;
      height: 2.5em;
    }
  }

  @media (max-width: 640px) {
    .delete_account_container {
      padding: 0.9em 0.4em;
    }

    .user_info_card {
      padding: 1.3em;
      box-shadow: 0.4em 0.4em 0 var(--ink-black, #212121);
    }

    .card_title {
      font-size: 1.4em;
    }

    .user_avatar {
      width: 85px;
      height: 85px;
      box-shadow: 0.25em 0.25em 0 var(--ink-black, #212121);
    }

    .info_section {
      width: 100%;
    }

    .info_item {
      width: 90%;
      max-width: 450px;
      padding: 0.45em 0.7em;
      gap: 0.6em;
    }

    .info_item.bio_item {
      padding: 0.5em 0.7em;
    }

    .warning_section {
      padding: 1.1em;
    }

    .delete_button {
      padding: 0.85em 1.6em;
      font-size: 0.98em;
    }

    .dialog_content {
      max-width: 96%;
      padding: 1.4em;
    }

    .countdown_circle {
      width: 75px;
      height: 75px;
    }

    .countdown_number {
      font-size: 2.2em;
    }

    .ready_icon {
      width: 2.2em;
      height: 2.2em;
    }
  }

  @media (max-width: 480px) {
    .delete_account_container {
      padding: 0.8em 0.3em;
    }

    .user_info_card {
      padding: 1.2em;
      box-shadow: 0.4em 0.4em 0 var(--ink-black, #212121);
    }

    .card_title {
      font-size: 1.3em;
      margin-bottom: 0.8em;
    }

    .user_content {
      gap: 1.2em;
      margin-bottom: 1.5em;
    }

    .user_avatar {
      width: 80px;
      height: 80px;
      box-shadow: 0.25em 0.25em 0 var(--ink-black, #212121);
    }

    .info_section {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .info_item {
      padding: 0.4em 0.65em;
      gap: 0.5em;
      width: 90%;
      max-width: 400px;
      margin: 0 auto;
      min-height: auto;
    }

    .info_item.bio_item {
      padding: 0.45em 0.65em;
    }

    .info_label {
      font-size: 0.9em;
      width: auto;
      flex-shrink: 0;
    }

    .info_value {
      font-size: 0.9em;
      width: auto;
      flex: 1;
    }

    .warning_section {
      padding: 1em;
      margin-bottom: 1.5em;
    }

    .warning_icon {
      width: 2em;
      height: 2em;
    }

    .warning_text h3 {
      font-size: 1em;
    }

    .warning_text p {
      font-size: 0.9em;
    }

    .delete_button {
      padding: 0.8em 1.5em;
      font-size: 0.95em;
    }

    .dialog_content {
      padding: 1.2em;
      max-width: 98%;
    }

    .dialog_title {
      font-size: 1.1em;
    }

    .close_button svg {
      width: 1.3em;
      height: 1.3em;
    }

    .countdown_display {
      padding: 1em;
      margin-bottom: 1.5em;
    }

    .countdown_circle {
      width: 70px;
      height: 70px;
    }

    .countdown_number {
      font-size: 2em;
    }

    .ready_icon {
      width: 2em;
      height: 2em;
    }

    .countdown_text {
      font-size: 1em;
    }

    .dialog_message {
      font-size: 0.9em;
    }

    .deletion_list {
      padding-left: 1.2em;
      font-size: 0.9em;
    }

    .cancel_button,
    .confirm_delete_button {
      padding: 0.6em 1.2em;
      font-size: 0.9em;
    }
  }
</style>
