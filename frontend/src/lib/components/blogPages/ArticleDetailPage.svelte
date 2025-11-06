<script>
    import "$lib/css/app.css";
    import { page } from "$app/stores";
    import { goto } from "$app/navigation";
    import LikeButton from "$lib/components/others/LikeButton.svelte";
    import Comment from "$lib/components/comment/Comment.svelte";
    import ConfirmDialog from "$lib/components/others/ConfirmDialog.svelte";
    import ErrorToast from "$lib/components/others/ErrorToast.svelte";
    import TagList from "$lib/components/tags/TagList.svelte";
    import { onMount } from "svelte";
    import { makeClient } from "$lib/js/http.js";
    import urls from "$lib/js/api-urls.js";
    import { PUBLIC_API_BASE_URL } from "$env/static/public";
    
    const http = makeClient();
    const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");

    let showComments = true;

    function toggleComments() {
        showComments = !showComments;
    }

    // 处理图片路径：拼接BASE URL
    function processImagePath(imagePath) {
        if (!imagePath) return "";
        if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
            return imagePath; // 绝对URL直接返回
        }
        return BASE + imagePath; // 相对路径拼接BASE URL
    }

    // 处理头像URL
    function avatarUrl(url) {
        if (!url) return "/default-avatar.svg";
        if (url.startsWith("http://") || url.startsWith("https://")) {
            return url;
        }
        return `${BASE}${url.startsWith("/") ? "" : "/"}${url}`;
    }

    // 计算阅读时间
    function calculateReadTime(content) {
        if (!content) return "1 min read";
        const wordsPerMinute = 200;
        const wordCount = content.replace(/<[^>]*>/g, " ").split(/\s+/).length;
        const minutes = Math.ceil(wordCount / wordsPerMinute);
        return `${minutes} min read`;
    }

    // 文章显示数据（从API加载）
    let article = {
        id: null,
        title: "",
        username: "",
        avatarUrl: "",
        articleImage: "",
        abstract: "",
        aspectRatio: "1",
        content: "",
        publishDate: "",
        readTime: ""
    };

    // API数据
    let art = null;
    let comments = [];
    let commentTree = [];
    let newComment = "";
    let replyTo = null;
    let replyToUsername = "";
    let loading = true;
    let user = null;
    let isFavorited = false; // 收藏状态
    let errorMessage = ""; // 错误消息

    // 确认对话框状态
    let showConfirmDialog = false;
    let commentToDelete = null;
    let actionType = null; // 'delete_comment' 或 'delete_article'

    // 响应式权限判断（作者或管理员显示编辑/删除）
    $: canEditDelete = user && art && (user.id === art.user_id || user.isAdmin);

    // 递归计算总评论数（包括所有回复）
    function countTotalComments(comments) {
        let total = 0;
        for (const comment of comments) {
            total += 1; // 计数当前评论
            if (comment.replies && comment.replies.length > 0) {
                total += countTotalComments(comment.replies); // 递归计算回复
            }
            if (comment.children && comment.children.length > 0) {
                total += countTotalComments(comment.children); // 递归计算children
            }
        }
        return total;
    }

    // 响应式计算总评论数
    $: totalCommentCount = commentTree ? countTotalComments(commentTree) : 0;

    // 解析本地token获取当前用户
    function getCurrentUser() {
        try {
            const token = localStorage.getItem("token");
            if (!token) return null;
            const payload = JSON.parse(atob(token.split(".")[1]));
            return payload; // { id, username, isAdmin }
        } catch {
            return null;
        }
    }

    // 加载收藏状态
    async function loadFavoriteStatus() {
        if (!user || !art) return;
        try {
            const res = await http.get(urls.favorites.status(art.article_id));
            isFavorited = res.favorited || false;
        } catch {
            isFavorited = false;
        }
    }

    // 切换收藏状态
    async function toggleFavorite() {
        if (!user) {
            goto("/");
            return;
        }

        try {
            if (isFavorited) {
                await http.del(urls.favorites.remove(art.article_id));
            } else {
                await http.post(urls.favorites.add(art.article_id));
            }
            isFavorited = !isFavorited;
        } catch (err) {
            console.error("Toggle favorite failed:", err);
            alert(err.message || "Operation failed");
        }
    }

    // 加载文章和评论数据
    async function loadData() {
        // 优先从路由参数获取ID，如果没有则从查询参数获取
        const id = $page.params.id || $page.url.searchParams.get('id');
        if (!id) {
            loading = false;
            return;
        }
        try {
            const [artRes, comRes] = await Promise.all([
                http.get(urls.articles.detail(id)),
                http.get(urls.comments.list(id))
            ]);
            art = artRes;
            comments = Array.isArray(comRes) ? comRes : [];
            commentTree = buildTree(comments);

            // 加载收藏状态
            await loadFavoriteStatus();

            // 更新article对象以适配UI
            if (art) {
                article = {
                    id: art.article_id,
                    title: art.title,
                    username: art.username,
                    avatarUrl: art.avatar_url || art.profile_pic_url,
                    articleImage: processImagePath(art.header_image),
                    abstract: art.abstract || article.abstract,
                    aspectRatio: "1",
                    content: art.content,
                    publishDate: formatDate(art.created_at),
                    readTime: calculateReadTime(art.content)
                };
            }
        } catch (e) {
            console.error("Load article failed:", e);
        } finally {
            loading = false;
        }
    }

    // 跳转编辑页
    function goEdit() {
        if (!canEditDelete) return;
        window.location.href = `/articles/edit?id=${art.article_id}`;
    }

    // 点击头像跳转到用户profile页面
    function handleAvatarClick() {
        const userId = art?.user_id;
        if (userId) {
            goto(`/profile?userId=${userId}`);
        }
    }

    // 构建评论树
    function buildTree(flat) {
        const map = {};
        const roots = [];
        flat.forEach((c) => {
            map[c.comment_id] = { ...c, replies: [] };
        });
        flat.forEach((c) => {
            if (c.parent_id) {
                map[c.parent_id]?.replies.push(map[c.comment_id]);
            } else {
                roots.push(map[c.comment_id]);
            }
        });
        return roots;
    }

    // 发布评论
    async function postComment() {
        if (!newComment.trim()) return;
        if (!user) {
            showLoginConfirm = true;
            return;
        }

        const id = art ? art.article_id : article.id;
        errorMessage = ""; // 清除之前的错误
        try {
            await http.post(urls.comments.create(id), {
                content: newComment,
                parent_id: replyTo
            });
            newComment = "";
            replyTo = null;
            replyToUsername = "";
            await loadData();
        } catch (err) {
            console.error("Post comment error:", err);

            // 显示错误消息
            if (err?.status === 401) {
                errorMessage = "Your session has expired. Please log in again.";
            } else if (err?.message) {
                errorMessage = `Failed to post comment: ${err.message}`;
            } else {
                errorMessage = "Failed to post comment. Please try again.";
            }
            // ErrorToast组件会自动在5秒后隐藏
        }
    }

    // 显示删除评论确认对话框
    function showDeleteConfirmation(commentId) {
        commentToDelete = commentId;
        actionType = 'delete_comment';
        showConfirmDialog = true;
    }
    
    // 显示删除文章确认对话框
    function showDeleteArticleConfirmation() {
        if (!canEditDelete) return;
        actionType = 'delete_article';
        showConfirmDialog = true;
    }
    
    // 确认删除操作
    async function confirmDeleteAction() {
        try {
            if (actionType === 'delete_comment' && commentToDelete) {
                await http.del(urls.comments.remove(commentToDelete));
                await loadData();
                commentToDelete = null;
            } else if (actionType === 'delete_article' && canEditDelete) {
                await http.del(urls.articles.remove(art.article_id));
                goto("/ViewAllArticles");
            }
        } catch (error) {
            console.error("Delete failed:", error);

            // 显示错误消息
            if (error?.status === 401) {
                errorMessage = "Your session has expired. Please log in again.";
            } else if (error?.message) {
                errorMessage = `Failed to delete: ${error.message}`;
            } else {
                errorMessage = actionType === 'delete_article'
                    ? "Failed to delete article. Please try again."
                    : "Failed to delete comment. Please try again.";
            }
        }
    }
    
    // 取消删除操作
    function cancelDeleteAction() {
        commentToDelete = null;
        actionType = null;
    }
    
    // 设置回复目标
    function setReplyTo(commentId) {
        replyTo = commentId;

        // 查找被回复的评论，获取用户名
        function findComment(comments, id) {
            for (const comment of comments) {
                if (comment.comment_id === id) {
                    return comment;
                }
                if (comment.children || comment.replies) {
                    const found = findComment(comment.children || comment.replies, id);
                    if (found) return found;
                }
            }
            return null;
        }

        const targetComment = findComment(commentTree, commentId);
        if (targetComment) {
            replyToUsername = targetComment.username;
        }

        // 滚动到输入框并聚焦
        setTimeout(() => {
            const inputElement = document.querySelector('.comment_input');
            if (inputElement) {
                inputElement.focus();
                inputElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 100);
    }
    
    // 登录确认对话框
    let showLoginConfirm = false;
    function handleLoginConfirm() {
        window.location.href = "/";
    }
    
    function cancelLoginConfirm() {
        showLoginConfirm = false;
    }

    // 格式化日期
    function formatDate(dt) {
        return new Date(dt).toLocaleString();
    }

    // 监听用户登录状态变化，重新加载评论数据以获取正确的点赞状态
    let previousUserId = null;
    $: {
        const currentUserId = user?.id ?? null;
        // 只有当用户 ID 真正变化时才重新加载（避免初始化时重复加载）
        if (previousUserId !== null && previousUserId !== currentUserId) {
            const id = $page.params.id || $page.url.searchParams.get('id');
            if (id) {
                loadData();
            }
        }
        previousUserId = currentUserId;
    }

    // 生命周期
    onMount(async () => {
        user = getCurrentUser();
        previousUserId = user?.id ?? null;

        // 如果用户已登录，获取完整的用户信息（包括头像）
        if (user) {
            try {
                const userProfile = await http.get(urls.users.currentUser);
                if (userProfile) {
                    user = { ...user, ...userProfile };
                }
            } catch (e) {
                console.error("Failed to load user profile:", e);
            }
        }

        // 如果有路由参数ID或查询参数ID，则加载数据
        const id = $page.params.id || $page.url.searchParams.get('id');
        if (id) {
            await loadData();
        } else {
            loading = false;
        }
    });
    
    // 兼容原有的评论功能
    function submitComment() {
        postComment();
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

<div class="wrapper">
    {#if loading}
        <!-- Loading State -->
        <div class="loading_container">
            <div class="loading_spinner"></div>
            <p class="loading_text">Loading article...</p>
        </div>
    {:else if article.id}
    <div class="article_detail_container">
        <!-- Header Section -->
        <header class="article_header">
            <div class="header_content">
                <div class="article_meta">
                    <span class="publish_date">{article.publishDate}</span>
                    <span class="read_time">{article.readTime}</span>
                </div>
                
                <h1 class="article_title">{article.title}</h1>
                
                <div class="author_section">
                    <!-- svelte-ignore a11y-click-events-have-key-events -->
                    <!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
                    <!-- svelte-ignore a11y-no-noninteractive-element-to-interactive-role -->
                    <img
                        src={avatarUrl(article.avatarUrl)}
                        alt="{article.username}'s avatar"
                        class="author_avatar clickable"
                        on:click={handleAvatarClick}
                        role="button"
                        tabindex="0"
                    />
                    <div class="author_info">
                        <span class="author_name">By {article.username}</span>
                        <TagList articleId={article.id} compact={false} clickable={true} />
                    </div>
                </div>
            </div>
        </header>

        <!-- Head Image Section -->
        <div class="hero_image_container" style="aspect-ratio: {article.aspectRatio};">
            <img src={article.articleImage} alt={article.title} class="hero_image" />
            <div class="image_overlay"></div>
        </div>

        <!-- Content Section -->
        <article class="content_section">
            <div class="content_card">
                {@html article.content}
            </div>
        </article>

        <!-- Action Section -->
        <div class="action_section">
            <div class="action_card">
                {#if art}
                    <LikeButton articleId={art.article_id} />
                {:else}
                    <button class="action_button like_button">
                        <svg class="action_button_icon" viewBox="0 0 24 24">
                            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                        </svg>
                    </button>
                {/if}
                
                <button
                    class="action_button bookmark_button {isFavorited ? 'favorited' : ''}"
                    on:click={toggleFavorite}
                    title={isFavorited ? "Unfavorite" : "Favorite article"}
                >
                    <svg class="action_button_icon" viewBox="0 0 24 24">
                        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                    </svg>
                </button>
                
                <button class="action_button comment_button" on:click={toggleComments}>
                    <svg class="action_button_icon" viewBox="0 0 24 24">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                    </svg>
                </button>
                
                {#if canEditDelete}
                    <button class="action_button edit_button" on:click={goEdit}>
                        <svg class="action_button_icon" viewBox="0 0 24 24">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                        </svg>
                    </button>
                    <button class="action_button delete_button" on:click={showDeleteArticleConfirmation}>
                        <svg class="action_button_icon" viewBox="0 0 24 24">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                    </button>
                {/if}
            </div>
        </div>

        <!-- Comments Section -->
        <div class="comments_section">
            {#if showComments}
                <div class="comments_card">
                    <div class="comment_section_header">
                        <h2 class="comment_section_title">Comments {#if totalCommentCount > 0}({totalCommentCount}){/if}</h2>
                        <button class="close_comment_button" on:click={toggleComments}>
                            <svg class="close_icon" viewBox="0 0 24 24">
                                <line x1="18" y1="6" x2="6" y2="18"></line>
                                <line x1="6" y1="6" x2="18" y2="18"></line>
                            </svg>
                        </button>
                    </div>
                    <div class="comment_content_wrapper">
                        <!-- Error Message Toast -->
                        <ErrorToast
                            message={errorMessage}
                            onClose={() => errorMessage = ""}
                            duration={5000}
                        />

                        <!-- New Comment Form -->
                        {#if user}
                            <div class="new_comment_section">
                                <div class="new_comment_card">
                                    <div class="comment_form">
                                        <img
                                            src={avatarUrl(user.profile_pic_url || user.avatar_url)}
                                            alt="{user.username}'s avatar"
                                            class="user_avatar_img"
                                            on:error={(e) => {
                                                // 如果图片加载失败，显示字母头像
                                                e.target.style.display = 'none';
                                                e.target.nextElementSibling?.classList.remove('hidden');
                                            }}
                                        />
                                        <div class="user_avatar hidden">{user ? user.username?.substring(0, 2).toUpperCase() : 'YOU'}</div>
                                        <div class="comment_input_container">
                                            {#if replyTo && replyToUsername}
                                                <div class="replying_indicator">
                                                    <span>Replying to <strong>@{replyToUsername}</strong></span>
                                                    <button class="cancel_reply_indicator" on:click={() => { replyTo = null; replyToUsername = ''; }}>Cancel</button>
                                                </div>
                                            {/if}
                                            <textarea
                                                bind:value={newComment}
                                                placeholder={replyTo ? "Write a reply..." : "Share your thoughts about this article..."}
                                                class="comment_input"
                                                on:keydown={handleKeyPress}
                                            ></textarea>
                                            <div class="comment_actions">
                                                <span class="comment_hint">Ctrl+Enter to submit</span>
                                                <button
                                                    class="submit_button"
                                                    on:click={postComment}
                                                    disabled={!newComment.trim()}
                                                >
                                                    {replyTo ? 'Post Reply' : 'Post Comment'}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        {:else}
                            <div class="login_prompt">
                                <p><a href="/">Login</a> to leave a comment.</p>
                            </div>
                        {/if}
                        
                        <!-- Comments List -->
                        <div class="comments_list">
                            {#if commentTree && commentTree.length}
                                {#each commentTree as comment (comment.comment_id)}
                                    <Comment
                                        c={comment}
                                        {user}
                                        art={art || {article_id: article.id, user_id: null}}
                                        on:reply={(e) => setReplyTo(e.detail)}
                                        on:delete={(e) => showDeleteConfirmation(e.detail)}
                                    />
                                {/each}
                            {:else}
                                <div class="no_comments">
                                    <p>No comments yet. Be the first to comment!</p>
                                </div>
                            {/if}
                        </div>
                    </div>
                </div>
            {/if}
        </div>

        <!-- Back Button -->
        <div class="back_section">
            <button class="back_button" on:click={() => window.history.back()}>
                <svg class="back_icon" viewBox="0 0 24 24">
                    <path d="M19 12H5"></path>
                    <path d="M12 19l-7-7 7-7"></path>
                </svg>
                Back to Articles
            </button>
        </div>
    </div>
    {:else}
        <!-- Error/Empty State -->
        <div class="error_container">
            <div class="error_card">
                <h2>Article Not Found</h2>
                <p>The article you're looking for doesn't exist or couldn't be loaded.</p>
                <button class="back_button" on:click={() => window.history.back()}>
                    <svg class="back_icon" viewBox="0 0 24 24">
                        <path d="M19 12H5"></path>
                        <path d="M12 19l-7-7 7-7"></path>
                    </svg>
                    Back to Articles
                </button>
            </div>
        </div>
    {/if}
</div>

<!-- 确认对话框 -->
<ConfirmDialog
    bind:isOpen={showConfirmDialog}
    title={actionType === 'delete_article' ? "Confirm Delete Article" : "Confirm Delete Comment"}
    message={actionType === 'delete_article' ? "Are you sure you want to delete this article? This action cannot be undone." : "Are you sure you want to delete this comment?"}
    confirmText="Delete"
    cancelText="Cancel"
    on:confirm={confirmDeleteAction}
    on:cancel={cancelDeleteAction}
/>

<!-- Login Confirmation Dialog -->
<ConfirmDialog
    bind:isOpen={showLoginConfirm}
    title="Login Required"
    message="You need to login to post comments. Would you like to go to the login page?"
    confirmText="Go to Login"
    cancelText="Cancel"
    on:confirm={handleLoginConfirm}
    on:cancel={cancelLoginConfirm}
/>

<style>
    :global(body){
        margin: 0;
        padding: 0;
    }

    .wrapper {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        width: 100%;
        height: 100vh;
        background: linear-gradient(135deg, var(--login-button-purple) 0%, var(--signup-button-red) 100%);
        overflow-y: auto;
        display: flex;
        justify-content: center;
        align-items: flex-start;
        padding: calc(80px + 2em) 1em 2em 1em;
        box-sizing: border-box;
    }

    /* Loading State */
    .loading_container {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 1.5rem;
        padding: 3rem;
    }

    .loading_spinner {
        width: 50px;
        height: 50px;
        border: 4px solid var(--paper-white);
        border-top: 4px solid var(--login-button-purple);
        border-radius: 50%;
        animation: spin 1s linear infinite;
    }

    .loading_text {
        font-size: 1.2rem;
        color: var(--paper-white);
        font-weight: 500;
        margin: 0;
    }

    @keyframes spin {
        from {
            transform: rotate(0deg);
        }
        to {
            transform: rotate(360deg);
        }
    }

    /* Error State */
    .error_container {
        max-width: 600px;
        width: 100%;
    }

    .error_card {
        background-color: var(--paper-white);
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.5em;
        padding: 3em 2em;
        box-shadow: 0.5em 0.5em 0 var(--ink-black);
        text-align: center;
    }

    .error_card h2 {
        font-size: 2em;
        font-weight: 700;
        color: var(--ink-black);
        margin-bottom: 1em;
        font-family: var(--font-heading);
    }

    .error_card p {
        font-size: 1.1em;
        color: var(--ink-black);
        margin-bottom: 2em;
        line-height: 1.6;
    }

    .article_detail_container {
        max-width: 800px;
        width: 100%;
        display: flex;
        flex-direction: column;
        gap: 2em;
    }

    /* Header Section */
    .article_header {
        background-color: var(--paper-white);
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.5em;
        padding: 2em;
        box-shadow: 0.5em 0.5em 0 var(--ink-black);
        animation: slideInFromTop 0.6s ease-out;
    }

    .article_meta {
        display: flex;
        gap: 1em;
        margin-bottom: 1em;
        font-size: 0.9em;
        color: var(--ink-black);
        opacity: 0.7;
    }

    .article_title {
        font-size: 2.5em;
        font-weight: 700;
        color: var(--ink-black);
        margin-bottom: 1.5em;
        line-height: 1.2;
        font-family: var(--font-heading);
    }

    .author_section {
        display: flex;
        align-items: center;
        gap: 1em;
    }

    .author_avatar {
        width: 3em;
        height: 3em;
        border-radius: 50%;
        background: linear-gradient(45deg, var(--accent-blue), #6ba9e4);
        border: var(--border-stroke) solid var(--ink-black);
        flex-shrink: 0;
        object-fit: cover;
        transition: transform 0.3s ease, box-shadow 0.3s ease;
    }

    .author_avatar.clickable {
        cursor: pointer;
    }

    .author_avatar.clickable:hover {
        transform: scale(1.1);
        box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
    }

    .author_name {
        font-weight: 600;
        color: var(--ink-black);
        margin-bottom: 0.5em;
        display: block;
    }

    /* Hero Image Section */
    .hero_image_container {
        position: relative;
        width: 100%;
        border-radius: 0.5em;
        overflow: hidden;
        border: var(--border-stroke) solid var(--ink-black);
        box-shadow: 0.5em 0.5em 0 var(--ink-black);
        animation: slideInFromLeft 0.6s ease-out 0.2s both;
    }

    .hero_image {
        width: 100%;
        height: 100%;
        object-fit: cover;
        transition: transform 0.3s ease;
    }

    .hero_image_container:hover .hero_image {
        transform: scale(1.05);
    }

    .image_overlay {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.3) 100%);
        pointer-events: none;
    }

    /* Content Section */
    .content_section {
        animation: slideInFromBottom 0.6s ease-out 0.6s both;
    }

    .content_card {
        background-color: var(--paper-white);
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.5em;
        padding: 2.5em;
        box-shadow: 0.5em 0.5em 0 var(--ink-black);
        line-height: 1.8;
        font-size: 1.1em;
    }

    .content_card :global(p) {
        margin-bottom: 1.5em;
        color: var(--ink-black);
        text-align: justify;
    }

    .content_card :global(p:last-child) {
        margin-bottom: 0;
    }

    .content_card :global(h2) {
        font-size: 1.5em;
        font-weight: 600;
        margin: 2em 0 1em 0;
        color: var(--ink-black);
        font-family: var(--font-heading);
    }

    .content_card :global(h3) {
        font-size: 1.3em;
        font-weight: 600;
        margin: 1.5em 0 0.8em 0;
        color: var(--ink-black);
        font-family: var(--font-heading);
    }

    /* Action Section */
    .action_section {
        animation: slideInFromBottom 0.6s ease-out 0.8s both;
        overflow: visible;
    }

    .action_card {
        background-color: var(--paper-white);
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.5em;
        padding: 1.5em;
        box-shadow: 0.5em 0.5em 0 var(--ink-black);
        display: flex;
        justify-content: center;
        gap: 1.5em;
        overflow: visible;
        position: relative;
    }

    .action_button {
        background-color: var(--primary-yellow);
        border: var(--border-stroke) solid var(--ink-black);
        padding: 0.8em;
        cursor: pointer;
        border-radius: 0.5em;
        box-shadow: 0.15em 0.15em 0 var(--ink-black);
        transition:
            transform 0.1s ease,
            box-shadow 0.1s ease,
            background-color 0.2s ease;
        display: flex;
        align-items: center;
        justify-content: center;
    }

    .action_button:hover {
        background-color: var(--accent-red);
    }

    .action_button:active {
        transform: translate(0.15em, 0.15em);
        box-shadow: none;
    }

    .action_button_icon {
        width: 1.3em;
        height: 1.3em;
        stroke-width: 2.5;
        stroke: var(--ink-black);
        fill: none;
        stroke-linecap: round;
        stroke-linejoin: round;
        display: block;
    }

    .action_button:hover .action_button_icon {
        stroke: var(--paper-white);
    }

    .like_button:hover .action_button_icon {
        fill: var(--paper-white);
    }

    /* 收藏按钮样式 */
    .bookmark_button.favorited {
        background-color: var(--primary-yellow);
    }

    .bookmark_button.favorited .action_button_icon {
        fill: var(--ink-black);
    }

    .bookmark_button:hover {
        background-color: var(--primary-yellow);
    }

    .bookmark_button:hover .action_button_icon {
        fill: none;
    }

    /* 编辑和删除按钮的特殊样式 */
    .edit_button {
        background-color: var(--accent-blue);
    }
    
    .edit_button:hover {
        background-color: #4a90e2;
    }
    
    .delete_button {
        background-color: var(--accent-red);
    }
    
    .delete_button:hover {
        background-color: #c0392b;
    }
    
    .edit_button .action_button_icon,
    .delete_button .action_button_icon {
        stroke: var(--paper-white);
    }

    /* Comments Section */
    .comments_section {
        animation: slideInFromBottom 0.6s ease-out 0.7s both;
    }
    
    .comments_card {
        background-color: var(--paper-white);
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.5em;
        box-shadow: 0.5em 0.5em 0 var(--ink-black);
        overflow: hidden;
        display: flex;
        flex-direction: column;
    }
    
    .comment_section_header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 1.5em 2em;
        border-bottom: var(--border-stroke) solid var(--ink-black);
        background-color: var(--primary-yellow);
    }
    
    .comment_section_title {
        font-size: 1.5em;
        font-weight: 600;
        color: var(--ink-black);
        margin: 0;
        font-family: var(--font-heading);
    }
    
    .close_comment_button {
        background: none;
        border: none;
        cursor: pointer;
        padding: 0.5em;
        border-radius: 0.3em;
    }
    
    .close_comment_button:hover {
        background-color: var(--accent-red);
    }
    
    .close_icon {
        width: 1.2em;
        height: 1.2em;
        stroke: var(--ink-black);
        stroke-width: 2.5;
        stroke-linecap: round;
    }
    
    .close_comment_button:hover .close_icon {
        stroke: var(--paper-white);
    }
    
    .comment_content_wrapper {
        padding: 0;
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
    
    .user_avatar {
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

    .user_avatar_img {
        width: 2.5em;
        height: 2.5em;
        border-radius: 50%;
        border: var(--border-stroke) solid var(--ink-black);
        object-fit: cover;
        flex-shrink: 0;
    }
    
    .comment_input_container {
        flex: 1;
    }

    .replying_indicator {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 0.8em 1em;
        margin-bottom: 0.8em;
        background-color: var(--primary-yellow, #ffd900);
        border: var(--border-stroke, 0.15em) solid var(--ink-black, #212121);
        border-radius: 0.3em;
        font-size: 0.9em;
    }

    .replying_indicator strong {
        color: var(--ink-black, #212121);
    }

    .cancel_reply_indicator {
        background: none;
        border: none;
        cursor: pointer;
        color: var(--accent-red, #d92b2b);
        font-weight: 600;
        padding: 0.3em 0.8em;
        border-radius: 0.3em;
        transition: background-color 0.2s ease;
    }

    .cancel_reply_indicator:hover {
        background-color: var(--accent-red, #d92b2b);
        color: var(--paper-white, #fff);
    }

    .comment_input {
        width: 100%;
        min-height: 4em;
        padding: 0.8em;
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.3em;
        font-family: inherit;
        font-size: 1em;
        resize: vertical;
        background-color: var(--paper-white);
        color: var(--ink-black);
        box-sizing: border-box;
    }
    
    .comment_input:focus {
        outline: none;
        border-color: var(--accent-blue);
        box-shadow: 0 0 0 2px rgba(52, 152, 219, 0.2);
    }
    
    .comment_actions {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 0.8em;
        gap: 1em;
    }
    
    .comment_hint {
        font-size: 0.8em;
        color: var(--ink-black);
        opacity: 0.6;
    }
    
    .submit_button {
        background-color: var(--accent-blue);
        border: var(--border-stroke) solid var(--ink-black);
        color: var(--paper-white);
        padding: 0.6em 1.2em;
        border-radius: 0.3em;
        cursor: pointer;
        font-weight: 600;
        font-size: 0.9em;
        box-shadow: 0.1em 0.1em 0 var(--ink-black);
        transition: all 0.1s ease;
    }
    
    .submit_button:hover {
        background-color: var(--accent-red);
    }
    
    .submit_button:active {
        transform: translate(0.1em, 0.1em);
        box-shadow: none;
    }
    
    .submit_button:disabled {
        background-color: #ccc;
        cursor: not-allowed;
        opacity: 0.6;
    }
    
    .login_prompt {
        padding: 2em;
        text-align: center;
        background-color: #f8f9fa;
        border-bottom: var(--border-stroke) solid var(--ink-black);
    }
    
    .login_prompt p {
        margin: 0;
        color: var(--ink-black);
        font-size: 1.1em;
    }
    
    .login_prompt a {
        color: var(--accent-blue);
        text-decoration: none;
        font-weight: 600;
    }
    
    .login_prompt a:hover {
        text-decoration: underline;
    }
    
    .comments_list {
        padding: 1.5em 2em;
    }
    
    .no_comments {
        text-align: center;
        padding: 3em 2em;
        color: var(--ink-black);
        opacity: 0.6;
    }
    
    .no_comments p {
        margin: 0;
        font-size: 1.1em;
    }

    .hidden {
        display: none;
    }

    .back_section {
        display: flex;
        justify-content: center;
        animation: slideInFromBottom 0.6s ease-out 1s both;
    }

    .back_button {
        background-color: var(--accent-blue);
        border: var(--border-stroke) solid var(--ink-black);
        padding: 1em 2em;
        cursor: pointer;
        border-radius: 0.5em;
        box-shadow: 0.2em 0.2em 0 var(--ink-black);
        transition:
            transform 0.1s ease,
            box-shadow 0.1s ease,
            background-color 0.2s ease;
        display: flex;
        align-items: center;
        gap: 0.8em;
        font-weight: 600;
        color: var(--paper-white);
        font-size: 1em;
    }

    .back_button:hover {
        background-color: var(--accent-red);
    }

    .back_button:active {
        transform: translate(0.2em, 0.2em);
        box-shadow: none;
    }

    .back_icon {
        width: 1.2em;
        height: 1.2em;
        stroke-width: 2.5;
        stroke: var(--paper-white);
        fill: none;
        stroke-linecap: round;
        stroke-linejoin: round;
    }

    /* Animations */
    @keyframes slideInFromTop {
        from {
            opacity: 0;
            transform: translateY(-2em);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }

    @keyframes slideInFromLeft {
        from {
            opacity: 0;
            transform: translateX(-2em);
        }
        to {
            opacity: 1;
            transform: translateX(0);
        }
    }

    @keyframes slideInFromRight {
        from {
            opacity: 0;
            transform: translateX(2em);
        }
        to {
            opacity: 1;
            transform: translateX(0);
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

    @media (max-width: 1024px) {
        .wrapper {
            padding: calc(80px + 1.5em) 1em 1.5em 1em;
        }

        .article_detail_container {
            max-width: 700px;
        }

        .article_header {
            padding: 1.8em;
        }

        .article_title {
            font-size: 2.2em;
        }

        .action_card {
            padding: 1.3em;
            gap: 1.3em;
        }

        .action_button {
            padding: 0.75em;
        }

        .action_button_icon {
            width: 1.25em;
            height: 1.25em;
        }

        .content_card {
            padding: 2.2em;
            font-size: 1.05em;
        }

        .comment_section_header {
            padding: 1.3em 1.8em;
        }

        .comment_section_title {
            font-size: 1.4em;
        }

        .new_comment_section {
            padding: 1.3em 1.8em;
        }

        .comments_list {
            padding: 1.3em 1.8em;
        }
    }

    @media (max-width: 768px) {
        .wrapper {
            padding: calc(70px + 1.2em) 0.8em 1.2em 0.8em;
        }

        .article_header {
            padding: 1.5em;
            box-shadow: 0.4em 0.4em 0 var(--ink-black);
        }

        .article_title {
            font-size: 2em;
        }

        .content_card {
            padding: 1.8em;
        }

        .article_meta {
            flex-direction: column;
            gap: 0.5em;
            align-items: flex-start;
        }

        .action_card {
            padding: 1.2em;
            gap: 1.2em;
            flex-wrap: wrap;
        }

        .action_button {
            padding: 0.7em;
            flex: 0 0 auto;
        }

        .action_button_icon {
            width: 1.2em;
            height: 1.2em;
        }

        .comments_section {
            padding: 1.5em;
        }

        .comment_section_header {
            padding: 1.2em 1.5em;
        }

        .comment_section_title {
            font-size: 1.3em;
        }

        .new_comment_section {
            padding: 1.2em 1.5em;
        }

        .comment_form textarea {
            min-height: 100px;
            font-size: 0.9rem;
        }

        .comment_form button {
            width: 100%;
        }

        .comments_list {
            padding: 1.2em 1.5em;
        }

        .back_button {
            padding: 0.8em 1.5em;
            font-size: 0.95em;
        }
    }

    @media (max-width: 480px) {
        .wrapper {
            padding: calc(70px + 1em) 0.8em 1em 0.5em;
        }

        .article_detail_container {
            gap: 1.5em;
        }

        .article_header {
            padding: 1.2em;
            box-shadow: 0.3em 0.3em 0 var(--ink-black);
        }

        .article_title {
            font-size: 1.8em;
            margin-bottom: 1em;
        }

        .article_meta {
            font-size: 0.85em;
            gap: 0.5em;
        }

        .author_section {
            gap: 0.8em;
        }

        .author_avatar {
            width: 2.5em;
            height: 2.5em;
        }

        .content_card {
            padding: 1.5em;
            font-size: 1em;
        }

        .action_card {
            padding: 1em;
            gap: 0.75em;
            flex-wrap: wrap;
            justify-content: center;
            overflow: visible;
            position: relative;
        }

        .action_button {
            padding: 0.6em;
            flex: 0 0 auto;
            min-width: 42px;
            min-height: 42px;
        }

        .action_button_icon {
            width: 1.1em;
            height: 1.1em;
        }

        .comments_section {
            padding: 0;
        }

        .comment_section_header {
            padding: 1em;
        }

        .comment_section_title {
            font-size: 1.2em;
        }

        .new_comment_section {
            padding: 1em;
        }

        .new_comment_card {
            padding: 1em;
            box-shadow: 0.15em 0.15em 0 var(--ink-black);
        }

        .comment_form {
            gap: 0.8em;
        }

        .user_avatar,
        .user_avatar_img {
            width: 2em;
            height: 2em;
        }

        .comment_input {
            min-height: 3.5em;
            padding: 0.7em;
            font-size: 0.9em;
        }

        .comment_actions {
            flex-direction: column;
            align-items: stretch;
            gap: 0.5em;
        }

        .comment_hint {
            text-align: center;
            font-size: 0.75em;
        }

        .submit_button {
            width: 100%;
            padding: 0.7em 1em;
            font-size: 0.9em;
        }

        .comments_list {
            padding: 1em;
        }

        .back_section {
            padding: 0;
        }

        .back_button {
            padding: 0.7em 1.2em;
            font-size: 0.9em;
            width: 100%;
        }

        .back_icon {
            width: 1em;
            height: 1em;
        }
    }

    /* Very small phones (360px and below) */
    @media (max-width: 360px) {
        .wrapper {
            padding: calc(65px + 0.8em) 0.65em 0.8em 0.4em;
        }

        .article_detail_container {
            gap: 1.2em;
        }

        .article_header {
            padding: 1em;
            box-shadow: 0.25em 0.25em 0 var(--ink-black);
        }

        .article_title {
            font-size: 1.6em;
        }

        .article_meta {
            font-size: 0.8em;
        }

        .author_avatar {
            width: 2.2em;
            height: 2.2em;
        }

        .content_card {
            padding: 1.2em;
            font-size: 0.95em;
        }

        .action_card {
            padding: 0.8em;
            gap: 0.6em;
        }

        .action_button {
            padding: 0.55em;
            min-width: 40px;
            min-height: 40px;
        }

        .action_button_icon {
            width: 1em;
            height: 1em;
        }

        .comment_section_header {
            padding: 1em;
            font-size: 1.3em;
        }

        .submit_button {
            padding: 0.6em 0.9em;
            font-size: 0.85em;
        }

        .back_button {
            padding: 0.6em 1em;
            font-size: 0.85em;
        }
    }
</style>