<script>
    import { PUBLIC_API_BASE_URL } from "$env/static/public";

    export let reply;
    export let onLike;
    export let onDelete = null;
    export let onReply = null;

    // Extract depth from reply object, default to 1 if not provided
    $: depth = reply.depth ?? 1;

    // Reactive local state for like button styling
    $: liked = !!reply.liked_by_current_user;
    $: likeCount = reply.likes ?? 0;

    // Reactive class computation to ensure Svelte re-evaluates on every change
    $: likeButtonClass = `like_reply_button ${liked ? 'liked' : ''}`;

    const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");

    // 处理头像URL
    function avatarUrl(url) {
        if (!url) return "/default-avatar.svg";
        if (url.startsWith("http://") || url.startsWith("https://")) return url;
        return `${BASE}${url.startsWith("/") ? "" : "/"}${url}`;
    }

    // 如果有profile_pic_url就用，否则生成字母头像
    $: hasProfilePic = reply.profile_pic_url || reply.avatarUrl;
    $: letterAvatar = reply.username?.substring(0, 2).toUpperCase() || 'AN';
</script>

<div class="reply_item" style="margin-left: {(depth - 1) * 2}rem;">
    <a href={`/profile?userId=${reply.user_id}`} class="reply_avatar_link">
        {#if hasProfilePic}
            <img src={avatarUrl(hasProfilePic)} alt={reply.username} class="reply_avatar_img" />
        {:else}
            <div class="reply_avatar_letter">{letterAvatar}</div>
        {/if}
    </a>
    <div class="reply_content">
        <div class="reply_header">
            <span class="reply_username">{reply.username}</span>
            <span class="reply_timestamp">
                {reply.timestamp}
                {#if reply.replied_to_username}
                    <span class="replied_to">@{reply.replied_to_username}</span>
                {/if}
            </span>
        </div>
        <p class="reply_text">{@html reply.content}</p>
        <div class="reply_footer">
            <button class={likeButtonClass} on:click={onLike}>
                <svg class="like_icon" viewBox="0 0 24 24">
                    <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path>
                </svg>
                <span class="like_count">{likeCount}</span>
            </button>
            {#if onReply}
                <button class="reply_reply_button" on:click={onReply}>
                    <svg class="reply_icon" viewBox="0 0 24 24">
                        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
                    </svg>
                    <span class="reply_text_btn">Reply</span>
                </button>
            {/if}
            {#if onDelete}
                <button class="delete_reply_button" on:click={onDelete}>
                    <svg class="delete_icon" viewBox="0 0 24 24">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        <line x1="10" y1="11" x2="10" y2="17"></line>
                        <line x1="14" y1="11" x2="14" y2="17"></line>
                    </svg>
                    <span class="delete_text">Delete</span>
                </button>
            {/if}
        </div>
    </div>
</div>

<style>
    /* 回复项 - 完全扁平化，无卡片样式 */
    .reply_item {
        display: flex;
        gap: 1em;
        padding: 1em 0 1em 1.5rem;
        border-bottom: 1px solid #e0e0e0;
        background: none;
        box-shadow: none;
        border-radius: 0;
        border-left: 3px solid var(--accent-blue, #3b82f6);
        border-right: none;
        border-top: none;
    }

    .reply_item:first-child {
        padding-top: 0.5em;
    }

    .reply_item:last-child {
        border-bottom: none;
        padding-bottom: 0;
    }

    /* 头像链接 */
    .reply_avatar_link {
        text-decoration: none;
        display: block;
        flex-shrink: 0;
    }

    /* 头像样式 - 图片头像 */
    .reply_avatar_img {
        width: 2em;
        height: 2em;
        border-radius: 50%;
        object-fit: cover;
        border: 2px solid var(--ink-black, #212121);
        flex-shrink: 0;
    }

    /* 头像样式 - 字母头像 */
    .reply_avatar_letter {
        width: 2em;
        height: 2em;
        border-radius: 50%;
        background: linear-gradient(45deg, var(--accent-blue, #3b82f6), #6ba9e4);
        border: 2px solid var(--ink-black, #212121);
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 600;
        color: var(--paper-white, #fff);
        font-size: 0.75em;
        flex-shrink: 0;
    }

    .reply_content {
        flex: 1;
        min-width: 0;
    }

    .reply_header {
        display: flex;
        gap: 0.5em;
        align-items: center;
        margin-bottom: 0.3em;
    }

    .reply_username {
        font-weight: 600;
        font-size: 0.9em;
        color: var(--ink-black, #212121);
    }

    .reply_timestamp {
        font-size: 0.75em;
        color: var(--ink-black, #212121);
        opacity: 0.6;
        display: flex;
        align-items: center;
        gap: 0.5em;
    }

    .replied_to {
        color: var(--accent-blue, #3b82f6);
        font-weight: 600;
        opacity: 1;
    }

    .reply_text {
        margin: 0 0 0.5em 0;
        font-size: 0.9em;
        line-height: 1.5;
        color: var(--ink-black, #212121);
    }

    .reply_footer {
        display: flex;
        gap: 0.8em;
        align-items: center;
    }

    .like_reply_button,
    .reply_reply_button,
    .delete_reply_button {
        background: none;
        border: none;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 0.2em;
        padding: 0.2em 0.4em;
        border-radius: 0.2em;
        transition: background-color 0.2s ease;
        font-size: 0.8em;
        color: var(--ink-black, #212121);
        opacity: 0.7;
    }

    /* Hover states for buttons */
    .like_reply_button:hover {
        background-color: var(--accent-red, #ef4444);
        color: var(--paper-white, #fff);
        opacity: 1;
    }

    .like_reply_button:hover .like_icon {
        fill: var(--paper-white, #fff);
        stroke: var(--paper-white, #fff);
    }

    .reply_reply_button:hover,
    .delete_reply_button:hover {
        background-color: var(--accent-blue, #3b82f6);
        color: var(--paper-white, #fff);
        opacity: 1;
    }

    /* Liked state for like button */
    .like_reply_button.liked {
        background-color: var(--accent-red, #ef4444);
        color: var(--paper-white, #fff);
        opacity: 1;
    }

    .like_reply_button.liked .like_icon {
        fill: var(--paper-white, #fff);
        stroke: var(--paper-white, #fff);
    }

    .like_icon,
    .reply_icon,
    .delete_icon {
        width: 0.9em;
        height: 0.9em;
        stroke: currentColor;
        stroke-width: 2;
        fill: none;
        stroke-linecap: round;
        stroke-linejoin: round;
    }

    .like_count {
        font-weight: 500;
        font-size: 0.9em;
    }

    .reply_text_btn,
    .delete_text {
        font-size: 0.9em;
    }
</style>
