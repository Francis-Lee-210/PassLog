<script>
  import { createEventDispatcher } from 'svelte';
  
  export let isOpen = false;
  export let title = '确认操作';
  export let message = '确定要执行此操作吗？';
  export let confirmText = '确认';
  export let cancelText = '取消';
  
  const dispatch = createEventDispatcher();
  
  function handleConfirm() {
    dispatch('confirm');
    isOpen = false;
  }
  
  function handleCancel() {
    dispatch('cancel');
    isOpen = false;
  }
  
  // 点击外部关闭对话框
  function handleOutsideClick(event) {
    if (event.target === event.currentTarget) {
      handleCancel();
    }
  }
</script>

{#if isOpen}
  <div class="confirm-dialog-overlay" on:click={handleOutsideClick}>
    <div class="confirm-dialog">
      <h3>{title}</h3>
      <p>{message}</p>
      <div class="confirm-dialog-buttons">
        <button class="confirm-dialog-cancel" on:click={handleCancel}>{cancelText}</button>
        <button class="confirm-dialog-confirm" on:click={handleConfirm}>{confirmText}</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .confirm-dialog-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0.5);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1000;
  }
  
  .confirm-dialog {
    background-color: white;
    padding: 20px;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    max-width: 400px;
    width: 90%;
  }
  
  .confirm-dialog h3 {
    margin-top: 0;
    margin-bottom: 12px;
    color: #333;
  }
  
  .confirm-dialog p {
    margin-bottom: 20px;
    color: #666;
  }
  
  .confirm-dialog-buttons {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
  }
  
  .confirm-dialog-cancel,
  .confirm-dialog-confirm {
    padding: 8px 16px;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 14px;
  }
  
  .confirm-dialog-cancel {
    background-color: #f0f0f0;
    color: #333;
  }
  
  .confirm-dialog-cancel:hover {
    background-color: #e0e0e0;
  }
  
  .confirm-dialog-confirm {
    background-color: #e74c3c;
    color: white;
  }
  
  .confirm-dialog-confirm:hover {
    background-color: #c0392b;
  }
</style>