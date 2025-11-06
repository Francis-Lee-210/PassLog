<script>
    import { createEventDispatcher } from 'svelte';
    import "$lib/css/app.css";

    const dispatch = createEventDispatcher();

    export let isSidebarOpen = false;

    function closeSidebar() {
        isSidebarOpen = false;
        dispatch('close');
    }

    function handleBackdropClick(event) {
        if (event.target === event.currentTarget) {
            closeSidebar();
        }
    }
</script>

<svelte:window on:keydown={(e) => e.key === 'Escape' && isSidebarOpen && closeSidebar()} />

{#if isSidebarOpen}

<!-- svelte-ignore a11y-click-events-have-key-events -->
<!-- svelte-ignore a11y-no-static-element-interactions -->
<div class="sidebar_backdrop" on:click={handleBackdropClick}></div>

{/if}

<div class="sidebar" class:open={isSidebarOpen}>
    <div class="sidebar_header">
        <h2>Setting</h2>
        <button class="closeButton" on:click={closeSidebar}>X</button>
    </div>

    <div class="sidebar_content">
        <div class="sidebar_section">
            <h3>More For Account</h3>
            <ul class="sidebar_menu">
                <li><a href="/AccountSetting" on:click={closeSidebar}>Account Setting</a></li>
            </ul>
        </div>

        <div class="sidebar_section">
            <h3>More For This Website</h3>
            <ul class="sidebar_menu">
                <li><a href="/" on:click={closeSidebar}>Back to Home</a></li>
                <li>About Us</li>
        </div>
    </div>
</div>

<style>
    .sidebar_backdrop {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: transparent;
        backdrop-filter: blur(4px) saturate(150%) brightness(80%);
        -webkit-backdrop-filter: blur(12px) saturate(150%) brightness(80%);
        z-index: 1500;
        animation: fadeIn 0.3s ease-in-out;
    }

    @keyframes fadeIn {
        from {
            opacity: 0;
        }
        to {
            opacity: 1;
        }
    }

    .sidebar {
        position: fixed;
        top: 0;
        right: -350px;
        width: 350px;
        height: 100vh;
        background: rgba(255, 255, 255, 0.95);
        backdrop-filter: blur(20px) saturate(180%);
        -webkit-backdrop-filter: blur(20px) saturate(180%);
        box-shadow: -8px 0 32px rgba(0, 0, 0, 0.15), -2px 0 8px rgba(0, 0, 0, 0.1);
        border-left: 1px solid rgba(255, 255, 255, 0.2);
        z-index: 2000;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        overflow: hidden;
        pointer-events: none;
    }

    .sidebar.open {
        right: 0;
        overflow-y: auto;
        pointer-events: auto;
    }

    .sidebar_header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 20px;
        border-bottom: 1px solid rgba(224, 224, 224, 0.3);
        background: rgba(248, 249, 250, 0.8);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
    }

    .sidebar_header h2 {
        margin: 0;
        color: #333;
        font-size: 24px;
        font-weight: 600;
    }

    .closeButton {
        background: none;
        border: none;
        font-size: 24px;
        cursor: pointer;
        color: #666;
        width: 30px;
        height: 30px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        transition: background-color 0.2s ease;
    }

    .closeButton:hover {
        background-color: #e0e0e0;
        color: #333;
    }

    .sidebar_content {
        padding: 20px;
    }

    .sidebar_section {
        margin-bottom: 30px;
    }

    .sidebar_section h3 {
        margin-bottom: 0 0 15px 0;
        color: #333;
        font-size: 18px;
        font-weight: 600;
        border-bottom: 2px solid var(--IGOR_PINK);
        padding-bottom: 5px;
    }

    .sidebar_menu {
        list-style: none;
        padding: 0;
        margin: 0;
    }

    .sidebar_menu li {
        margin-bottom: 10px;
        display: block;
        padding: 12px 15px;
        color: #555;
        text-decoration: none;
        border-radius: 8px;
        transition: all 0.2s ease;
        font-weight: 500;
    }

    .sidebar_menu li a {
        display: block;
        width: 100%;
        height: 100%;
        color: var(--IGOR_PINK);
        text-decoration: none;
        padding: 12px 20px;
        margin: -12px -20px;
        border-radius: 8px;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
    }

    .sidebar_menu li a:hover {
        background: rgba(255, 255, 255, 0.2);
        backdrop-filter: blur(15px) saturate(150%);
        -webkit-backdrop-filter: blur(15px) saturate(150%);
        color: var(--ink-black);
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
        transform: translateX(-4px) scale(1.02);
        box-shadow:
            -4px 0 12px rgba(0, 0, 0, 0.3),
            0 2px 8px rgba(0, 0, 0, 0.2);
        border: 1px solid rgba(255, 255, 255, 0.3);
    }

    @media (max-width: 1024px) {
        .sidebar {
            width: 320px;
            right: -320px;
        }

        .sidebar_header h2 {
            font-size: 22px;
        }

        .sidebar_section h3 {
            font-size: 17px;
        }
    }

    @media (max-width: 768px) {
        .sidebar {
            width: 280px;
            right: -280px;
        }

        .sidebar_header {
            padding: 15px;
        }

        .sidebar_header h2 {
            font-size: 20px;
        }

        .closeButton {
            font-size: 20px;
            width: 28px;
            height: 28px;
        }

        .sidebar_content {
            padding: 15px;
        }

        .sidebar_section {
            margin-bottom: 25px;
        }

        .sidebar_section h3 {
            font-size: 16px;
            margin-bottom: 12px;
        }

        .sidebar_menu li {
            padding: 10px 12px;
        }

        .sidebar_menu li a {
            padding: 10px 15px;
            margin: -10px -15px;
            font-size: 15px;
        }
    }

    @media (max-width: 480px) {
        .sidebar {
            width: 100%;
            right: -100%;
        }

        .sidebar_header {
            padding: 12px;
        }

        .sidebar_header h2 {
            font-size: 18px;
        }

        .closeButton {
            font-size: 18px;
            width: 26px;
            height: 26px;
        }

        .sidebar_content {
            padding: 12px;
        }

        .sidebar_section {
            margin-bottom: 20px;
        }

        .sidebar_section h3 {
            font-size: 15px;
            margin-bottom: 10px;
            padding-bottom: 4px;
        }

        .sidebar_menu li {
            padding: 8px 10px;
            margin-bottom: 8px;
        }

        .sidebar_menu li a {
            padding: 8px 12px;
            margin: -8px -12px;
            font-size: 14px;
        }

        .sidebar_menu li a:hover {
            transform: translateX(-2px) scale(1.01);
        }
    }
</style>