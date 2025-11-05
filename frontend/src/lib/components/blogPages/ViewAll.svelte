<script>
    import "$lib/css/app.css";
    import { goto } from '$app/navigation';
    import { onMount } from "svelte";
    import { makeClient } from "$lib/js/http.js";
    import urls from "$lib/js/api-urls.js";
    import { PUBLIC_API_BASE_URL } from "$env/static/public";

    const http = makeClient();
    const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");

    // 状态变量
    let articles = [];
    let displayedArticles = [];
    let loading = true;
    let error = null;
    let favoriteStates = {}; // 跟踪每个文章的收藏状态
    let user = null;

    // 搜索和排序
    let search = "";
    let sortBy = "date";

    // 分页相关
    let currentPage = 1;
    const articlesPerPage = 18;
    let totalPages = 1;

    function handleArticleClick(articleId) {
        goto(`/ArticleDetails?id=${articleId}`);
    }

    // 获取当前用户
    function getCurrentUser() {
        try {
            const token = localStorage.getItem("token");
            if (!token) return null;
            return JSON.parse(atob(token.split(".")[1]));
        } catch {
            return null;
        }
    }

    // 点击头像跳转到用户profile页面
    function handleAvatarClick(event, userId) {
        event.stopPropagation(); // 阻止事件冒泡，避免触发文章跳转
        if (userId) {
            goto(`/profile?userId=${userId}`);
        }
    }

    // 加载文章的收藏状态
    async function loadFavoriteStatus(articleId) {
        if (!user) return false;
        try {
            const res = await http.get(urls.favorites.status(articleId));
            return res.favorited || false;
        } catch {
            return false;
        }
    }

    // 切换收藏状态
    async function toggleFavorite(articleId, event) {
        event.stopPropagation(); // 阻止事件冒泡，避免触发文章跳转

        if (!user) {
            goto("/login");
            return;
        }

        try {
            const isFavorited = favoriteStates[articleId];
            if (isFavorited) {
                await http.del(urls.favorites.remove(articleId));
            } else {
                await http.post(urls.favorites.add(articleId));
            }

            // 更新状态
            favoriteStates[articleId] = !isFavorited;
            favoriteStates = { ...favoriteStates }; // 触发响应式更新
        } catch (err) {
            console.error("Toggle favorite failed:", err);
            alert(err.message || "操作失败");
        }
    }

    // 加载所有文章的收藏状态
    async function loadAllFavoriteStates() {
        if (!user) return;
        const states = {};
        for (const article of displayedArticles) {
            states[article.id] = await loadFavoriteStatus(article.id);
        }
        favoriteStates = states;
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

    // 生成摘要：从HTML内容中提取纯文本并截取
    function generateAbstract(content, maxLength = 150) {
        if (!content) return "";
        try {
            const text = content.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
            return text.length > maxLength ? text.slice(0, maxLength) + "..." : text;
        } catch {
            return "";
        }
    }

    // 格式化日期
    function formatDate(dateString) {
        try {
            return new Date(dateString).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric"
            });
        } catch {
            return "Unknown Date";
        }
    }

    // 计算阅读时间
    function calculateReadTime(content) {
        if (!content) return "1 min read";
        const wordsPerMinute = 200;
        const wordCount = content.replace(/<[^>]*>/g, " ").split(/\s+/).length;
        const minutes = Math.ceil(wordCount / wordsPerMinute);
        return `${minutes} min read`;
    }

    // 数据字段映射：将API数据转换为组件需要的格式
    function mapArticleData(apiArticle) {
        return {
            id: apiArticle.article_id,
            title: apiArticle.title,
            username: apiArticle.username,
            userId: apiArticle.user_id,
            avatarUrl: apiArticle.avatar_url || apiArticle.profile_pic_url,
            articleImage: processImagePath(apiArticle.header_image),
            abstract: generateAbstract(apiArticle.content),
            aspectRatio: "1",
            content: apiArticle.content,
            publishDate: formatDate(apiArticle.created_at),
            readTime: calculateReadTime(apiArticle.content),
            tags: ["Music", "Album Review", "Pop", "R&B"]
        };
    }

    // 加载文章数据
    async function loadArticles() {
        loading = true;
        error = null;
        try {
            const response = await http.get(urls.articles.list({ q: search, sortBy }));
            const apiArticles = Array.isArray(response) ? response : [];

            // 将API数据映射为组件需要的格式
            articles = apiArticles.map(mapArticleData);

            // 计算总页数
            totalPages = Math.ceil(articles.length / articlesPerPage);

            // 重置到第一页
            currentPage = 1;

            // 更新当前页显示的文章
            updateDisplayedArticles();
        } catch (err) {
            console.error("Failed to load articles:", err);
            error = "Failed to load articles. Please try again later.";
            articles = [];
        } finally {
            loading = false;
        }
    }

    // 搜索处理函数
    function handleSearch() {
        loadArticles();
    }

    // 排序处理函数
    function handleSort() {
        loadArticles();
    }

    // 更新当前页显示的文章
    function updateDisplayedArticles() {
        const startIndex = (currentPage - 1) * articlesPerPage;
        const endIndex = startIndex + articlesPerPage;
        displayedArticles = articles.slice(startIndex, endIndex);
        // 当文章列表更新时，加载收藏状态
        if (displayedArticles.length > 0) {
            loadAllFavoriteStates();
        }
    }

    // 切换页码
    function goToPage(page) {
        if (page < 1 || page > totalPages) return;
        currentPage = page;
        updateDisplayedArticles();
        // 滚动到顶部
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // 组件挂载时加载数据
    onMount(() => {
        user = getCurrentUser();
        loadArticles();
    });
</script>

<div class="view_all_wrapper">
    <div class="view_all_header">
        <h1 class="page_title">All Articles</h1>
        <p class="page_subtitle">Discover all our latest music reviews and articles</p>
    </div>

    {#if loading}
        <div class="loading-container">
            <div class="loading-spinner"></div>
            <p>Loading articles...</p>
        </div>
    {:else if error}
        <div class="error-container">
            <p class="error-message">{error}</p>
            <button class="retry-button" on:click={loadArticles}>Retry</button>
        </div>
    {:else if displayedArticles.length === 0}
        <div class="empty-container">
            <p>No articles found.</p>
        </div>
    {:else}
        <!-- Controls Section -->
        <section class="controls_section">
            <div class="controls_card">
                <div class="controls">
                    <input class="control_input" type="text" bind:value={search} placeholder="Search articles..." />
                    <button class="primary_button" on:click={handleSearch}>Search</button>

                    <select class="control_select" bind:value={sortBy} on:change={handleSort}>
                        <option value="date">Sort by Date</option>
                        <option value="title">Sort by Title</option>
                        <option value="likes">Sort by Likes</option>
                    </select>

                    <button class="accent_button" on:click={() => goto("/articles/new")}>Write New Article</button>
                </div>
            </div>
        </section>

        <div class="articles_grid">
            {#each displayedArticles as article (article.id)}
        <div class="article_card" role="article" aria-labelledby="card_title_{article.id}">
            <div class="card_header">
                <!-- svelte-ignore a11y-click-events-have-key-events -->
                <!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
                <img
                    src={avatarUrl(article.avatarUrl)}
                    alt="{article.username}'s avatar"
                    class="card_avatar clickable"
                    on:click={(e) => handleAvatarClick(e, article.userId)}
                    role="button"
                    tabindex="0"
                />
                <div class="card_user_info">
                    <p class="card_title" id="card_title_{article.id}">{article.title}</p>
                    <p class="card_username">@{article.username}</p>
                </div>
            </div>

            <div class="card_content">
                <!-- svelte-ignore a11y-click-events-have-key-events -->
                <div class="card_image_container" style="aspect-ratio: {article.aspectRatio};" on:click={() => handleArticleClick(article.id)} role="button" tabindex="0" on:keydown={(e) => e.key === 'Enter' && handleArticleClick(article.id)}>
                    <img src={article.articleImage} alt="Article Image for {article.title}" class="card_image"/>
                </div>
                <p class="card_caption">{article.abstract}</p>
            </div>

            <div class="card_meta">
                <span class="publish_date">{article.publishDate}</span>
                <span class="read_time">{article.readTime}</span>
            </div>

            <div class="card_actions">
                <button class="action_button like_button" aria-label="Like Post">
                    <svg class="action_button_icon" viewBox="0 0 24 24">
                        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z">
                        </path>
                    </svg>
                </button>

                <button class="action_button comment_button" aria-label="Comment on Post">
                    <svg class="action_button_icon" viewBox="0 0 24 24">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z">
                        </path>
                    </svg>
                </button>

                <button
                    class="action_button favorite_button {favoriteStates[article.id] ? 'favorited' : ''}"
                    aria-label="Favorite Post"
                    on:click={(e) => toggleFavorite(article.id, e)}
                >
                    <svg class="action_button_icon" viewBox="0 0 24 24">
                        <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z">
                        </path>
                    </svg>
                </button>
            </div>
        </div>
        {/each}
    </div>

    <!-- 分页控制 -->
    {#if totalPages > 1}
        <div class="pagination">
            <button
                class="pagination-button"
                on:click={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
            >
                <svg class="pagination-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path d="M15 18l-6-6 6-6"></path>
                </svg>
                Previous
            </button>

            <div class="pagination-numbers">
                {#each Array(totalPages) as _, i}
                    {#if i + 1 === 1 || i + 1 === totalPages || Math.abs(i + 1 - currentPage) <= 2}
                        <button
                            class="pagination-number {currentPage === i + 1 ? 'active' : ''}"
                            on:click={() => goToPage(i + 1)}
                        >
                            {i + 1}
                        </button>
                    {:else if Math.abs(i + 1 - currentPage) === 3}
                        <span class="pagination-ellipsis">...</span>
                    {/if}
                {/each}
            </div>

            <button
                class="pagination-button"
                on:click={() => goToPage(currentPage + 1)}
                disabled={currentPage === totalPages}
            >
                Next
                <svg class="pagination-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path d="M9 18l6-6-6-6"></path>
                </svg>
            </button>
        </div>

        <div class="pagination-info">
            Showing {(currentPage - 1) * articlesPerPage + 1} - {Math.min(currentPage * articlesPerPage, articles.length)} of {articles.length} articles
        </div>
    {/if}
    {/if}
</div>

<style>
    .view_all_wrapper {
        width: 100%;
        min-height: 100vh;
        background: linear-gradient(135deg, var(--login-button-purple), var(--signup-button-red));
        font-family: Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
        padding: 2em;
        box-sizing: border-box;
    }

    .view_all_header {
        text-align: center;
        margin-bottom: 3em;
    }

    .page_title {
        font-size: 3em;
        font-weight: bold;
        color: white;
        margin: 0 0 0.5em 0;
        text-transform: uppercase;
        letter-spacing: 0.05em;
    }

    .page_subtitle {
        font-size: 1.2em;
        color: white;
        margin: 0;
        opacity: 0.8;
    }

    /* Controls Section */
    .controls_section {
        margin-bottom: 2em;
        animation: slideInFromLeft 0.6s ease-out 0.2s both;
    }

    .controls_card {
        background-color: var(--paper-white);
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.5em;
        padding: 1.5em;
        box-shadow: 0.5em 0.5em 0 var(--ink-black);
        max-width: 1600px;
        margin: 0 auto;
    }

    .controls {
        display: flex;
        gap: 1rem;
        align-items: center;
        flex-wrap: wrap;
        justify-content: center;
    }

    .control_input,
    .control_select {
        background-color: var(--paper-white);
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.5em;
        padding: 0.6em 0.8em;
        font-size: 1em;
        color: var(--ink-black);
        box-shadow: 0.15em 0.15em 0 var(--ink-black);
        font-family: inherit;
    }

    .control_input {
        min-width: 250px;
        flex: 1;
    }

    .control_input:focus,
    .control_select:focus {
        outline: none;
        border-color: var(--accent-blue);
        box-shadow: 0.15em 0.15em 0 var(--accent-blue);
    }

    .primary_button {
        background-color: var(--accent-blue);
        border: var(--border-stroke) solid var(--ink-black);
        padding: 0.6em 1.2em;
        cursor: pointer;
        border-radius: 0.5em;
        box-shadow: 0.2em 0.2em 0 var(--ink-black);
        transition: transform 0.1s ease, box-shadow 0.1s ease, background-color 0.2s ease;
        color: var(--paper-white);
        font-weight: 600;
        font-family: inherit;
        font-size: 1em;
    }

    .primary_button:hover {
        background-color: var(--accent-red);
    }

    .primary_button:active {
        transform: translate(0.2em, 0.2em);
        box-shadow: none;
    }

    .accent_button {
        background-color: var(--primary-yellow);
        border: var(--border-stroke) solid var(--ink-black);
        padding: 0.6em 1.2em;
        cursor: pointer;
        border-radius: 0.5em;
        box-shadow: 0.2em 0.2em 0 var(--ink-black);
        transition: transform 0.1s ease, box-shadow 0.1s ease, background-color 0.2s ease;
        color: var(--ink-black);
        font-weight: 600;
        font-family: inherit;
        font-size: 1em;
    }

    .accent_button:hover {
        background-color: var(--accent-red);
        color: var(--paper-white);
    }

    .accent_button:active {
        transform: translate(0.2em, 0.2em);
        box-shadow: none;
    }

    .articles_grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 6em;
        max-width: 1600px;
        margin: 0 auto;
        padding: 2em;
    }

    /* 复用ArticleAbstractPage的卡片样式 */
    .article_card {
        background-color: var(--paper-white);
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 1em;
        box-shadow: 0.8em 0.8em 0 var(--ink-black);
        padding: 1.2em;
        display: flex;
        flex-direction: column;
        width: 400px;
        min-height: 500px;
        transition:
            transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1),
            box-shadow 0.2s ease;
        transform-origin: bottom left;
        cursor: pointer;
    }

    .article_card:hover {
        transform: translateY(-0.6em) rotate(-2deg);
        box-shadow: 0.8em 0.8em 0 0.1em var(--accent-red);
    }

    .card_header {
        display: flex;
        align-items: center;
        margin-bottom: 1em;
        flex-shrink: 0;
    }

    .card_avatar {
        width: 2.5em;
        height: 2.5em;
        background-color: var(--primary-yellow);
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 50%;
        margin-right: 0.8em;
        flex-shrink: 0;
        transition: transform 0.3s ease, box-shadow 0.3s ease;
        object-fit: cover;
    }

    .card_avatar.clickable {
        cursor: pointer;
    }

    .card_avatar.clickable:hover {
        transform: scale(1.15);
        box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
    }

    .article_card:hover .card_avatar:not(.clickable) {
        transform: scale(1.1);
    }

    .card_user_info {
        flex: 1;
        min-width: 0;
    }

    .card_title {
        font-size: 1.1em;
        font-weight: bold;
        color: var(--ink-black);
        margin: 0 0 0.2em 0;
        line-height: 1.3;
        overflow: hidden;
        text-overflow: ellipsis;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
    }

    .card_username {
        font-size: 0.9em;
        color: var(--ink-black);
        margin: 0;
        opacity: 0.7;
    }

    .card_content {
        flex: 1;
        display: flex;
        flex-direction: column;
    }

    .card_image_container {
        position: relative;
        width: calc(100% - 0.4em);
        margin: 0.2em 0.2em 1em 0.2em;
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.8em;
        overflow: hidden;
        cursor: pointer;
        transition: transform 0.3s ease;
    }

    .card_image_container:hover {
        transform: skewX(-3deg) scale(1.02);
    }

    .card_image {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
    }

    .card_caption {
        position: relative;
        background-color: var(--paper-white);
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.8em;
        padding: 1em 1.5em 1.5em 1.5em;
        margin: 0 0 1em 0;
        font-size: 0.95em;
        line-height: 1.5;
        color: var(--ink-black);
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        display: -webkit-box;
        -webkit-line-clamp: 4;
        -webkit-box-orient: vertical;
        min-height: 0;
    }

    .card_caption::after {
        content: "";
        position: absolute;
        bottom: -0.6em;
        left: 1.5em;
        width: 0;
        height: 0;
        border: 0.5em solid var(--ink-black);
        border-color: var(--ink-black) transparent transparent transparent;
    }

    .card_caption::before {
        content: "";
        position: absolute;
        bottom: -0.4em;
        left: 1.6em;
        width: 0;
        height: 0;
        border: 0.4em solid var(--paper-white);
        border-color: var(--paper-white) transparent transparent transparent;
    }

    .card_meta {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1em;
        padding: 0 0.5em;
        font-size: 0.85em;
        color: var(--ink-black);
        opacity: 0.7;
    }

    .publish_date,
    .read_time {
        font-weight: 500;
    }

    .card_actions {
        display: flex;
        justify-content: space-around;
        margin-top: auto;
        padding-top: 0.4em;
        flex-shrink: 0;
    }

    .action_button {
        background-color: var(--primary-yellow);
        border: var(--border-stroke) solid var(--ink-black);
        padding: 0.4em;
        cursor: pointer;
        border-radius: 0.4em;
        box-shadow: 0.15em 0.15em 0 var(--ink-black);
        transition:
            transform 0.1s ease,
            box-shadow 0.1s ease,
            background-color 0.2s ease;
    }

    .action_button:hover {
        background-color: var(--accent-red);
    }

    .action_button:active {
        transform: translate(0.15em, 0.15em);
        box-shadow: none;
    }

    .action_button_icon {
        width: 1.1em;
        height: 1.1em;
        stroke-width: 3;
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
    .favorite_button.favorited {
        background-color: var(--primary-yellow);
    }

    .favorite_button.favorited .action_button_icon {
        fill: var(--ink-black);
    }

    .favorite_button:hover {
        background-color: var(--primary-yellow);
    }

    .favorite_button:hover .action_button_icon {
        fill: var(--ink-black);
    }

    /* 加载状态 */
    .loading-container {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-height: 400px;
        gap: 1.5rem;
    }

    .loading-spinner {
        width: 50px;
        height: 50px;
        border: 4px solid var(--accent-blue);
        border-top: 4px solid var(--primary-yellow);
        border-radius: 50%;
        animation: spin 1s linear infinite;
    }

    @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
    }

    .loading-container p {
        font-size: 1.2em;
        color: var(--ink-black);
        font-weight: 500;
    }

    /* 错误状态 */
    .error-container {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-height: 400px;
        gap: 1.5rem;
    }

    .error-message {
        color: var(--accent-red);
        font-size: 1.2em;
        text-align: center;
        margin: 0;
    }

    .retry-button {
        cursor: pointer;
        padding: 0.8rem 2rem;
        font-size: 1rem;
        font-weight: 600;
        color: white;
        background: var(--accent-red);
        border: 2px solid #bb4848;
        border-radius: 0.75rem;
        box-shadow: 0 4px 0 #bb4848;
        transition: all 0.2s ease;
    }

    .retry-button:hover {
        background: #bb4848;
        transform: translateY(-2px);
    }

    .retry-button:active {
        transform: translateY(4px);
        box-shadow: 0 0 0 #bb4848;
    }

    /* 空状态 */
    .empty-container {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 400px;
        font-size: 1.3em;
        color: var(--ink-black);
        opacity: 0.7;
    }

    /* 分页样式 */
    .pagination {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 1rem;
        margin: 3rem auto 1rem;
        max-width: 1600px;
    }

    .pagination-button {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.75rem 1.5rem;
        font-size: 1rem;
        font-weight: 600;
        color: var(--ink-black);
        background: var(--primary-yellow);
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.5rem;
        box-shadow: 0.2em 0.2em 0 var(--ink-black);
        cursor: pointer;
        transition: all 0.2s ease;
        font-family: inherit;
    }

    .pagination-button:hover:not(:disabled) {
        background: var(--accent-blue);
        color: var(--paper-white);
        transform: translateY(-2px);
        box-shadow: 0.3em 0.3em 0 var(--ink-black);
    }

    .pagination-button:active:not(:disabled) {
        transform: translate(0.2em, 0.2em);
        box-shadow: none;
    }

    .pagination-button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
        background: #e0e0e0;
    }

    .pagination-icon {
        width: 20px;
        height: 20px;
        stroke-width: 2.5;
        stroke-linecap: round;
        stroke-linejoin: round;
    }

    .pagination-numbers {
        display: flex;
        gap: 0.5rem;
        align-items: center;
    }

    .pagination-number {
        width: 2.5rem;
        height: 2.5rem;
        padding: 0;
        font-size: 1rem;
        font-weight: 600;
        color: var(--ink-black);
        background: var(--paper-white);
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.5rem;
        box-shadow: 0.15em 0.15em 0 var(--ink-black);
        cursor: pointer;
        transition: all 0.2s ease;
        font-family: inherit;
    }

    .pagination-number:hover {
        background: var(--primary-yellow);
        transform: translateY(-2px);
    }

    .pagination-number:active {
        transform: translate(0.15em, 0.15em);
        box-shadow: none;
    }

    .pagination-number.active {
        background: var(--accent-blue);
        color: var(--paper-white);
        transform: scale(1.1);
    }

    .pagination-ellipsis {
        padding: 0 0.5rem;
        color: var(--ink-black);
        font-weight: bold;
    }

    .pagination-info {
        text-align: center;
        font-size: 0.95em;
        color: var(--ink-black);
        opacity: 0.7;
        margin-bottom: 2rem;
    }

    /* Animations */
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

    /* 响应式设计 */
    @media (max-width: 1200px) {
        .articles_grid {
            grid-template-columns: repeat(2, 1fr);
            gap: 1.5em;
        }

        .view_all_wrapper {
            padding: 1.5em;
        }
    }

    @media (max-width: 768px) {
        .articles_grid {
            grid-template-columns: 1fr;
            gap: 1.5em;
        }

        .view_all_wrapper {
            padding: 1em;
        }

        .page_title {
            font-size: 2.5em;
        }

        .page_subtitle {
            font-size: 1.1em;
        }

        .view_all_header {
            margin-bottom: 2em;
        }

        .controls {
            flex-direction: column;
            align-items: stretch;
        }

        .control_input {
            min-width: 100%;
        }

        .primary_button,
        .accent_button,
        .control_select {
            width: 100%;
        }

        .pagination {
            flex-wrap: wrap;
            gap: 0.5rem;
        }

        .pagination-button {
            padding: 0.6rem 1rem;
            font-size: 0.9rem;
        }

        .pagination-numbers {
            order: 3;
            width: 100%;
            justify-content: center;
            margin-top: 0.5rem;
        }

        .pagination-number {
            width: 2.2rem;
            height: 2.2rem;
            font-size: 0.9rem;
        }
    }

    @media (max-width: 480px) {
        .view_all_wrapper {
            padding: 0.8em;
        }

        .page_title {
            font-size: 2em;
        }

        .page_subtitle {
            font-size: 1em;
        }

        .article_card {
            padding: 1em;
        }

        .card_title {
            font-size: 1em;
        }

        .card_caption {
            font-size: 0.9em;
            padding: 0.8em 1.2em 1.2em 1.2em;
        }
    }
</style>
