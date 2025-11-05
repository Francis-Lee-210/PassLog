<script>
    import "$lib/css/app.css";
    import ReplyItem from "./ReplyItem.svelte";

    export let isVisible = false;
    export let articleId = 1;
    
    let commentInput = "";
    let replyingTo = null; // 跟踪正在回复的评论ID
    let replyingToUsername = ""; // 正在回复的用户名
    let comments = [
        {
            id: 1,
            username: "MusicLover92",
            avatar: "ML",
            content: "This is such a beautiful review! Dev Hynes really outdid himself with this album. The way he captures childhood memories is just incredible.",
            timestamp: "2 hours ago",
            likes: 12,
            replies: [
                {
                    id: 11,
                    username: "Admin",
                    avatar: "AD",
                    content: "111",
                    timestamp: "1 hour ago",
                    likes: 0
                }
            ]
        },
        {
            id: 2,
            username: "VinylCollector",
            avatar: "VC",
            content: "I've been following Blood Orange since the beginning, and this might be his most mature work yet. The production quality is outstanding.",
            timestamp: "4 hours ago",
            likes: 8,
            replies: []
        },
        {
            id: 3,
            username: "IndieReviewer",
            avatar: "IR",
            content: "The emotional depth in this album is remarkable. Each track tells a story that resonates on multiple levels.",
            timestamp: "6 hours ago",
            likes: 15,
            replies: []
        }
    ];
    
    function closeComments() {
        isVisible = false;
    }
    
    function submitComment() {
        if (!commentInput.trim()) return;

        if (replyingTo) {
            // 提交回复
            submitReply(replyingTo);
        } else {
            // 提交对文章的评论
            const comment = {
                id: comments.length + 1,
                username: "You",
                avatar: "YOU",
                content: commentInput.trim(),
                timestamp: "Just now",
                likes: 0,
                replies: []
            };
            comments = [comment, ...comments];
            commentInput = "";
        }
    }
    
    function likeComment(commentId, isReply = false, parentId = null) {
        if (isReply && parentId) {
            // 点赞回复
            comments = comments.map(comment => {
                if (comment.id === parentId) {
                    return {
                        ...comment,
                        replies: comment.replies.map(reply =>
                            reply.id === commentId
                                ? { ...reply, likes: reply.likes + 1 }
                                : reply
                        )
                    };
                }
                return comment;
            });
        } else {
            // 点赞主评论
            comments = comments.map(comment =>
                comment.id === commentId
                    ? { ...comment, likes: comment.likes + 1 }
                    : comment
            );
        }
    }

    function startReply(commentId, username) {
        replyingTo = commentId;
        replyingToUsername = username;
        commentInput = "";
        // 滚动到输入框
        setTimeout(() => {
            const inputElement = document.querySelector('.comment_input');
            if (inputElement) {
                inputElement.focus();
                inputElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 100);
    }

    function cancelReply() {
        replyingTo = null;
        replyingToUsername = "";
        commentInput = "";
    }

    function submitReply(parentId) {
        if (!commentInput.trim()) return;

        const reply = {
            id: Date.now(),
            username: "You",
            avatar: "YOU",
            content: commentInput.trim(),
            timestamp: "Just now",
            likes: 0
        };

        comments = comments.map(comment => {
            if (comment.id === parentId) {
                return {
                    ...comment,
                    replies: [...(comment.replies || []), reply]
                };
            }
            return comment;
        });

        cancelReply();
    }
    
    function handleKeyPress(event) {
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
            submitComment();
        }
    }
</script>

{#if isVisible}
    <!-- svelte-ignore a11y-click-events-have-key-events -->
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div class="comment_overlay" on:click={closeComments}>
        <!-- svelte-ignore a11y-click-events-have-key-events -->
        <div class="comment_modal" on:click|stopPropagation>
            <!-- Header -->
            <div class="comment_header">
                <h2 class="comment_title">Comments</h2>
                <button class="close_button" on:click={closeComments}>
                    <svg class="close_icon" viewBox="0 0 24 24">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            </div>
            
            <!-- New Comment Form -->
            <div class="new_comment_section">
                <div class="new_comment_card">
                    {#if replyingTo}
                        <div class="replying_indicator">
                            <span>Replying to <strong>@{replyingToUsername}</strong></span>
                            <button class="cancel_reply_indicator" on:click={cancelReply}>Cancel</button>
                        </div>
                    {/if}
                    <div class="comment_form">
                        <div class="user_avatar">YOU</div>
                        <div class="comment_input_container">
                            <textarea
                                bind:value={commentInput}
                                placeholder={replyingTo ? `Reply to @${replyingToUsername}...` : "Share your thoughts about this article..."}
                                class="comment_input"
                                on:keydown={handleKeyPress}
                            ></textarea>
                            <div class="comment_actions">
                                <span class="comment_hint">Ctrl+Enter to submit</span>
                                <button
                                    class="submit_button"
                                    on:click={submitComment}
                                    disabled={!commentInput.trim()}
                                >
                                    {replyingTo ? 'Post Reply' : 'Post Comment'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- Comments List -->
            <div class="comments_list">
                {#each comments as comment (comment.id)}
                    <div class="comment_item">
                        <!-- 主评论卡片 - 保留原样式 -->
                        <div class="comment_card">
                            <div class="comment_content">
                                <div class="comment_avatar">{comment.avatar}</div>
                                <div class="comment_body">
                                    <div class="comment_meta">
                                        <span class="comment_username">{comment.username}</span>
                                        <span class="comment_timestamp">{comment.timestamp}</span>
                                    </div>
                                    <p class="comment_text">{comment.content}</p>
                                    <div class="comment_footer">
                                        <button
                                            class="like_comment_button"
                                            on:click={() => likeComment(comment.id, false)}
                                        >
                                            <svg class="like_icon" viewBox="0 0 24 24">
                                                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                                            </svg>
                                            <span class="like_count">{comment.likes}</span>
                                        </button>
                                        <button class="reply_button" on:click={() => startReply(comment.id, comment.username)}>
                                            <svg class="reply_icon" viewBox="0 0 24 24">
                                                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                                            </svg>
                                            Reply
                                        </button>
                                        {#if comment.replies && comment.replies.length > 0}
                                            <span class="reply_count_badge">{comment.replies.length} {comment.replies.length === 1 ? 'reply' : 'replies'}</span>
                                        {/if}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- 回复列表 - 使用独立组件 -->
                        {#if comment.replies && comment.replies.length > 0}
                            <div class="replies_section">
                                {#each comment.replies as reply (reply.id)}
                                    <ReplyItem
                                        reply={{
                                            ...reply,
                                            user_id: reply.user_id,
                                            likes: reply.likes ?? 0
                                        }}
                                        onLike={() => likeComment(reply.id, true, comment.id)}
                                        onReply={() => startReply(reply.id, reply.username)}
                                        onDelete={() => {}}
                                        onLikeChild={(id) => likeComment(id, true, comment.id)}
                                        onReplyChild={(id) => {
                                            const findReplyUsername = (replies, targetId) => {
                                                for (const r of replies) {
                                                    if (r.id === targetId) return r.username;
                                                    if (r.replies?.length) {
                                                        const found = findReplyUsername(r.replies, targetId);
                                                        if (found) return found;
                                                    }
                                                }
                                                return null;
                                            };
                                            const username = findReplyUsername(comment.replies, id) || 'User';
                                            startReply(id, username);
                                        }}
                                        onDeleteChild={() => {}}
                                    />
                                {/each}
                            </div>
                        {/if}
                    </div>
                {/each}
            </div>
        </div>
    </div>
{/if}

<style>
    .comment_overlay {
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        background-color: rgba(0, 0, 0, 0.5);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 1000;
        animation: fadeIn 0.3s ease-out;
    }
    
    .comment_modal {
        background-color: var(--paper-white);
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.5em;
        box-shadow: 0.5em 0.5em 0 var(--ink-black);
        width: 90%;
        max-width: 700px;
        max-height: 80vh;
        display: flex;
        flex-direction: column;
        animation: slideInFromBottom 0.3s ease-out;
    }
    
    .comment_header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 1.5em 2em;
        border-bottom: var(--border-stroke) solid var(--ink-black);
        background-color: var(--primary-yellow);
    }
    
    .comment_title {
        font-size: 1.5em;
        font-weight: 600;
        color: var(--ink-black);
        margin: 0;
        font-family: var(--font-heading);
    }
    
    .close_button {
        background: none;
        border: none;
        cursor: pointer;
        padding: 0.5em;
        border-radius: 0.3em;
        transition: background-color 0.2s ease;
    }
    
    .close_button:hover {
        background-color: var(--accent-red);
    }
    
    .close_icon {
        width: 1.2em;
        height: 1.2em;
        stroke: var(--ink-black);
        stroke-width: 2.5;
        stroke-linecap: round;
    }
    
    .close_button:hover .close_icon {
        stroke: var(--paper-white);
    }
    
    .new_comment_section {
        padding: 1.5em 2em;
        border-bottom: var(--border-stroke) solid var(--ink-black);
        background-color: #f8f9fa;
    }
    
    .new_comment_card {
        background-color: var(--paper-white);
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.5em;
        padding: 1.5em;
        box-shadow: 0.2em 0.2em 0 var(--ink-black);
    }

    .replying_indicator {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 0.8em 1em;
        margin-bottom: 1em;
        background-color: var(--primary-yellow);
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.3em;
        font-size: 0.9em;
    }

    .replying_indicator strong {
        color: var(--ink-black);
    }

    .cancel_reply_indicator {
        background: none;
        border: none;
        cursor: pointer;
        color: var(--accent-red);
        font-weight: 600;
        padding: 0.3em 0.8em;
        border-radius: 0.3em;
        transition: background-color 0.2s ease;
    }

    .cancel_reply_indicator:hover {
        background-color: var(--accent-red);
        color: var(--paper-white);
    }
    
    .comment_form {
        display: flex;
        gap: 1em;
        align-items: flex-start;
    }
    
    .user_avatar, .comment_avatar {
        width: 2.5em;
        height: 2.5em;
        border-radius: 50%;
        background: linear-gradient(45deg, var(--accent-blue), #6ba9e4);
        border: var(--border-stroke) solid var(--ink-black);
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 600;
        color: var(--paper-white);
        font-size: 0.9em;
        flex-shrink: 0;
    }
    
    .comment_input_container {
        flex: 1;
    }
    
    .comment_input {
        width: 100%;
        min-height: 4em;
        padding: 1em;
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.5em;
        font-family: inherit;
        font-size: 1em;
        resize: vertical;
        background-color: var(--paper-white);
        color: var(--ink-black);
        box-sizing: border-box;
    }
    
    .comment_input:focus {
        outline: none;
        box-shadow: 0 0 0 2px var(--accent-blue);
    }
    
    .comment_actions {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 1em;
    }
    
    .comment_hint {
        font-size: 0.8em;
        color: var(--ink-black);
        opacity: 0.6;
    }
    
    .submit_button {
        background-color: var(--accent-blue);
        border: var(--border-stroke) solid var(--ink-black);
        padding: 0.8em 1.5em;
        cursor: pointer;
        border-radius: 0.5em;
        box-shadow: 0.15em 0.15em 0 var(--ink-black);
        transition: all 0.1s ease;
        font-weight: 600;
        color: var(--paper-white);
    }
    
    .submit_button:hover:not(:disabled) {
        background-color: var(--accent-red);
    }
    
    .submit_button:active:not(:disabled) {
        transform: translate(0.15em, 0.15em);
        box-shadow: none;
    }
    
    .submit_button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }
    
    .comments_list {
        flex: 1;
        overflow-y: auto;
        padding: 1.5em 2em;
    }
    
    .comment_item {
        margin-bottom: 1.5em;
    }
    
    .comment_item:last-child {
        margin-bottom: 0;
    }
    
    .comment_card {
        background-color: var(--paper-white);
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.5em;
        padding: 1.5em;
        box-shadow: 0.2em 0.2em 0 var(--ink-black);
        transition: transform 0.2s ease;
    }
    
    .comment_card:hover {
        transform: translateY(-2px);
    }
    
    .comment_content {
        display: flex;
        gap: 1em;
        align-items: flex-start;
    }
    
    .comment_body {
        flex: 1;
    }
    
    .comment_meta {
        display: flex;
        gap: 1em;
        margin-bottom: 0.5em;
        align-items: center;
    }
    
    .comment_username {
        font-weight: 600;
        color: var(--ink-black);
    }
    
    .comment_timestamp {
        font-size: 0.8em;
        color: var(--ink-black);
        opacity: 0.6;
    }
    
    .comment_text {
        margin: 0 0 1em 0;
        line-height: 1.6;
        color: var(--ink-black);
    }
    
    .comment_footer {
        display: flex;
        gap: 1em;
        align-items: center;
    }
    
    .like_comment_button, .reply_button {
        background: none;
        border: none;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 0.3em;
        padding: 0.3em 0.5em;
        border-radius: 0.3em;
        transition: background-color 0.2s ease;
        font-size: 0.9em;
        color: var(--ink-black);
    }
    
    .like_comment_button:hover, .reply_button:hover {
        background-color: var(--primary-yellow);
    }
    
    .like_icon {
        width: 1em;
        height: 1em;
        stroke: var(--ink-black);
        stroke-width: 2;
        fill: none;
        stroke-linecap: round;
        stroke-linejoin: round;
    }
    
    .like_count {
        font-weight: 500;
    }

    .reply_icon {
        width: 1em;
        height: 1em;
        stroke: var(--ink-black);
        stroke-width: 2;
        fill: none;
        stroke-linecap: round;
        stroke-linejoin: round;
    }

    .reply_count_badge {
        font-size: 0.8em;
        color: var(--ink-black);
        opacity: 0.7;
        font-weight: 500;
    }

    /* 回复输入区域 */
    .reply_input_section {
        margin-left: 3.5em;
        margin-top: 1em;
        padding: 1em;
        background-color: #f8f9fa;
        border-radius: 0.5em;
        border: 1px dashed var(--ink-black);
    }

    .reply_input_container {
        display: flex;
        flex-direction: column;
        gap: 0.5em;
    }

    .reply_input {
        width: 100%;
        padding: 0.8em;
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.3em;
        font-family: inherit;
        font-size: 0.9em;
        resize: vertical;
        background-color: var(--paper-white);
        color: var(--ink-black);
        box-sizing: border-box;
    }

    .reply_input:focus {
        outline: none;
        box-shadow: 0 0 0 2px var(--accent-blue);
    }

    .reply_actions {
        display: flex;
        justify-content: flex-end;
        gap: 0.5em;
    }

    .cancel_reply_button,
    .submit_reply_button {
        padding: 0.5em 1em;
        border-radius: 0.3em;
        font-size: 0.9em;
        font-weight: 600;
        cursor: pointer;
        border: var(--border-stroke) solid var(--ink-black);
        transition: all 0.2s ease;
    }

    .cancel_reply_button {
        background-color: var(--paper-white);
        color: var(--ink-black);
    }

    .cancel_reply_button:hover {
        background-color: #f0f0f0;
    }

    .submit_reply_button {
        background-color: var(--accent-blue);
        color: var(--paper-white);
    }

    .submit_reply_button:hover:not(:disabled) {
        background-color: var(--accent-red);
    }

    .submit_reply_button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }

    /* 回复列表容器 - 仅保留容器样式 */
    .replies_section {
        margin-left: 3.5em;
        margin-top: 1em;
        padding-left: 1.5em;
        padding-top: 0.5em;
        border-left: 3px solid var(--primary-yellow);
    }

    @keyframes fadeIn {
        from {
            opacity: 0;
        }
        to {
            opacity: 1;
        }
    }
    
    @keyframes slideInFromBottom {
        from {
            opacity: 0;
            transform: translateY(2em);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
    
    /* 响应式设计 */
    @media (max-width: 768px) {
        .comment_modal {
            width: 95%;
            max-height: 90vh;
        }
        
        .comment_header, .new_comment_section, .comments_list {
            padding: 1em;
        }
        
        .comment_form {
            flex-direction: column;
            gap: 1em;
        }
        
        .comment_actions {
            flex-direction: column;
            gap: 0.5em;
            align-items: stretch;
        }
    }
</style>