<script>
    import "$lib/css/app.css";
    
    export let isVisible = false;
    export let articleId = 1;
    
    let newComment = "";
    let comments = [
        {
            id: 1,
            username: "MusicLover92",
            avatar: "ML",
            content: "This is such a beautiful review! Dev Hynes really outdid himself with this album. The way he captures childhood memories is just incredible.",
            timestamp: "2 hours ago",
            likes: 12
        },
        {
            id: 2,
            username: "VinylCollector",
            avatar: "VC",
            content: "I've been following Blood Orange since the beginning, and this might be his most mature work yet. The production quality is outstanding.",
            timestamp: "4 hours ago",
            likes: 8
        },
        {
            id: 3,
            username: "IndieReviewer",
            avatar: "IR",
            content: "The emotional depth in this album is remarkable. Each track tells a story that resonates on multiple levels.",
            timestamp: "6 hours ago",
            likes: 15
        }
    ];
    
    function closeComments() {
        isVisible = false;
    }
    
    function submitComment() {
        if (newComment.trim()) {
            const comment = {
                id: comments.length + 1,
                username: "You",
                avatar: "YOU",
                content: newComment.trim(),
                timestamp: "Just now",
                likes: 0
            };
            comments = [comment, ...comments];
            newComment = "";
        }
    }
    
    function likeComment(commentId) {
        comments = comments.map(comment => 
            comment.id === commentId 
                ? { ...comment, likes: comment.likes + 1 }
                : comment
        );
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
                    <div class="comment_form">
                        <div class="user_avatar">YOU</div>
                        <div class="comment_input_container">
                            <textarea 
                                bind:value={newComment}
                                placeholder="Share your thoughts about this article..."
                                class="comment_input"
                                on:keydown={handleKeyPress}
                            ></textarea>
                            <div class="comment_actions">
                                <span class="comment_hint">Ctrl+Enter to submit</span>
                                <button 
                                    class="submit_button" 
                                    on:click={submitComment}
                                    disabled={!newComment.trim()}
                                >
                                    Post Comment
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
                                            on:click={() => likeComment(comment.id)}
                                        >
                                            <svg class="like_icon" viewBox="0 0 24 24">
                                                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                                            </svg>
                                            <span class="like_count">{comment.likes}</span>
                                        </button>
                                        <button class="reply_button">Reply</button>
                                    </div>
                                </div>
                            </div>
                        </div>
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