<script>
    import { fly } from "svelte/transition";
    import { onDestroy } from "svelte";

    export let message = "";
    export let onClose = () => {};
    export let duration = 5000; // 自动关闭时间（毫秒）

    let timer;

    // 监听message变化，设置自动关闭定时器
    $: {
        // 清除之前的定时器
        if (timer) {
            clearTimeout(timer);
            timer = null;
        }

        // 如果有消息且设置了持续时间，创建新的定时器
        if (message && duration > 0) {
            timer = setTimeout(() => {
                onClose();
            }, duration);
        }
    }

    // 组件销毁时清理定时器
    onDestroy(() => {
        if (timer) {
            clearTimeout(timer);
        }
    });
</script>

{#if message}
    <div class="error_toast" transition:fly={{ y: -20, duration: 300 }}>
        <svg class="error_icon" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
        <span class="error_text">{message}</span>
        <button class="error_close" on:click={onClose}>
            <svg viewBox="0 0 24 24">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
        </button>
    </div>
{/if}

<style>
    .error_toast {
        display: flex;
        align-items: center;
        gap: 1em;
        padding: 1em 1.5em;
        margin: 1.5em 2em 0 2em;
        background-color: #fee;
        border: var(--border-stroke, 0.15em) solid var(--accent-red, #d92b2b);
        border-radius: 0.5em;
        animation: shake 0.5s ease;
    }

    .error_icon {
        width: 1.5em;
        height: 1.5em;
        stroke: var(--accent-red, #d92b2b);
        stroke-width: 2.5;
        fill: none;
        stroke-linecap: round;
        stroke-linejoin: round;
        flex-shrink: 0;
    }

    .error_text {
        flex: 1;
        color: var(--ink-black, #212121);
        font-weight: 600;
        font-size: 0.95em;
    }

    .error_close {
        background: none;
        border: none;
        cursor: pointer;
        padding: 0.3em;
        border-radius: 0.3em;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background-color 0.2s ease;
    }

    .error_close:hover {
        background-color: var(--accent-red, #d92b2b);
    }

    .error_close svg {
        width: 1em;
        height: 1em;
        stroke: var(--accent-red, #d92b2b);
        stroke-width: 2.5;
        stroke-linecap: round;
    }

    .error_close:hover svg {
        stroke: var(--paper-white, #fff);
    }

    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
        20%, 40%, 60%, 80% { transform: translateX(5px); }
    }
</style>
