<script>
  import { createEventDispatcher } from 'svelte';
  import { fade, scale } from 'svelte/transition';

  export let isOpen = false;
  export let title = 'Confirm Action';
  export let message = 'Are you sure you want to proceed?';
  export let confirmText = 'Confirm';
  export let cancelText = 'Cancel';

  const dispatch = createEventDispatcher();

  function handleConfirm() {
    dispatch('confirm');
    isOpen = false;
  }

  function handleCancel() {
    dispatch('cancel');
    isOpen = false;
  }

  // Close dialog by clicking outside
  function handleOutsideClick(event) {
    if (event.target === event.currentTarget) {
      handleCancel();
    }
  }
</script>

{#if isOpen}
  <div
    class="confirm_dialog_overlay"
    on:click={handleOutsideClick}
    on:keydown={(e) => e.key === 'Escape' && handleCancel()}
    role="presentation"
    transition:fade={{ duration: 200 }}
  >
    <div class="confirm_dialog" role="dialog" aria-modal="true" transition:scale={{ duration: 200, start: 0.9 }}>
      <div class="dialog_header">
        <h3 class="dialog_title">{title}</h3>
        <button class="close_button" on:click={handleCancel}>
          <svg viewBox="0 0 24 24">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>
      <p class="dialog_message">{message}</p>
      <div class="dialog_buttons">
        <button class="cancel_button" on:click={handleCancel}>{cancelText}</button>
        <button class="confirm_button" on:click={handleConfirm}>{confirmText}</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .confirm_dialog_overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0.6);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1000;
    backdrop-filter: blur(2px);
  }

  .confirm_dialog {
    background-color: var(--paper-white, #fff);
    padding: 2em;
    border-radius: 0.5em;
    border: var(--border-stroke, 0.2em) solid var(--ink-black, #212121);
    box-shadow: 0.3em 0.3em 0 var(--ink-black, #212121);
    max-width: 28em;
    width: 90%;
    position: relative;
  }

  .dialog_header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 1em;
    gap: 1em;
  }

  .dialog_title {
    margin: 0;
    font-size: 1.25em;
    font-weight: 700;
    color: var(--ink-black, #212121);
    flex: 1;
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
    width: 1.2em;
    height: 1.2em;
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

  .dialog_message {
    margin: 0 0 1.5em 0;
    color: var(--ink-black, #212121);
    opacity: 0.8;
    line-height: 1.5;
    font-size: 0.95em;
  }

  .dialog_buttons {
    display: flex;
    justify-content: flex-end;
    gap: 0.75em;
  }

  .cancel_button,
  .confirm_button {
    padding: 0.65em 1.5em;
    border: var(--border-stroke, 0.15em) solid var(--ink-black, #212121);
    border-radius: 0.3em;
    cursor: pointer;
    font-size: 0.95em;
    font-weight: 600;
    transition: all 0.2s ease;
    box-shadow: 0.15em 0.15em 0 var(--ink-black, #212121);
  }

  .cancel_button:active,
  .confirm_button:active {
    transform: translate(0.1em, 0.1em);
    box-shadow: 0.05em 0.05em 0 var(--ink-black, #212121);
  }

  .cancel_button {
    background-color: var(--paper-white, #fff);
    color: var(--ink-black, #212121);
  }

  .cancel_button:hover {
    background-color: var(--ink-black, #212121);
    color: var(--paper-white, #fff);
  }

  .confirm_button {
    background-color: var(--accent-red, #ef4444);
    color: var(--paper-white, #fff);
  }

  .confirm_button:hover {
    background-color: #dc2626;
  }

  /* Responsive Design */
  @media (max-width: 768px) {
    .confirm_dialog {
      padding: 1.5em;
      max-width: 90%;
    }

    .dialog_title {
      font-size: 1.1em;
    }

    .dialog_message {
      font-size: 0.9em;
    }

    .cancel_button,
    .confirm_button {
      padding: 0.6em 1.2em;
      font-size: 0.9em;
    }
  }
</style>
