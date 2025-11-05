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
            <h3>View All</h3>
            <ul class="sidebar_menu">
                <li><a href="/ArticleAbstracts" on:click={closeSidebar}>View Blogs</a></li>
                <li>Write Blogs</li>
                <li>Drafts</li>
            </ul>
        </div>

        <div class="sidebar_section">
            <h3>Fliter</h3>
            <ul class="sidebar_menu">
                <li>Sort: Randomized</li>
                <li>Sort: Views</li>
                <li>Sort: Likes</li>
            </ul>
        </div>

        <div class="sidebar_section">
            <h3>Notifications</h3>
            <ul class="sidebar_menu">
                <li><a href="/likes" on:click={closeSidebar}>Likes</a></li>
                <li>XXX</li>
                <li>XXX</li>
            </ul>
        </div>

        <div class="sidebar_section">
            <h3>More</h3>
            <ul class="sidebar_menu">
                <li><a href="/" on:click={closeSidebar}>Back to Home</a></li>
                <li><a href="/ProfilePage" on:click={closeSidebar}>About Us</a></li>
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
        overflow-y: auto;
    }

    .sidebar.open {
        right: 0;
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
</style>