<script>
    import "$lib/css/app.css";
    
    export let user = {
        id: 1,
        username: "Stephen Kearse",
        displayName: "Stephen Kearse",
        avatar: "SK",
        bio: "Music journalist and cultural critic. Writing about the intersection of sound, identity, and memory. Currently exploring the evolution of R&B and electronic music.",
        location: "New York, NY",
        website: "stephenkearse.com",
        joinDate: "March 2022",
        followers: 1247,
        following: 342,
        articlesCount: 28,
        likesReceived: 3456
    };

    export let userArticles = [
        {
            id: 1,
            title: "Essex Honey by Blood Orange",
            abstract: "Dev Hynes' elegant new album, his first in six years, inhabits memories of an English childhood filled with joy, pain, and music.",
            publishDate: "January 15, 2024",
            readTime: "8 min read",
            likes: 156,
            comments: 23,
            tags: ["Music", "Album Review", "R&B"]
        },
        {
            id: 2,
            title: "The Return of Ambient Music",
            abstract: "How ambient music is finding new relevance in our hyperconnected world, offering spaces for contemplation and healing.",
            publishDate: "December 28, 2023",
            readTime: "6 min read",
            likes: 89,
            comments: 12,
            tags: ["Music", "Ambient", "Culture"]
        },
        {
            id: 3,
            title: "Vinyl's Digital Renaissance",
            abstract: "The unexpected ways digital technology is reshaping vinyl culture and connecting collectors across the globe.",
            publishDate: "December 10, 2023",
            readTime: "5 min read",
            likes: 203,
            comments: 34,
            tags: ["Music", "Vinyl", "Technology"]
        }
    ];

    let activeTab = "articles"; // articles, liked, about
    let isFollowing = false;
    let isOwnProfile = false; // 设置为true表示是用户自己的资料页

    function toggleFollow() {
        isFollowing = !isFollowing;
        if (isFollowing) {
            user.followers += 1;
        } else {
            user.followers -= 1;
        }
    }

    function switchTab(tab) {
        activeTab = tab;
    }

    function editProfile() {
        // 编辑资料功能
        console.log("Edit profile");
    }

    function shareProfile() {
        // 分享资料功能
        console.log("Share profile");
    }
</script>

<div class="wrapper">
    <div class="profile_container">
        <!-- Profile Header -->
        <div class="profile_header">
            <div class="profile_header_content">
                <!-- Avatar and Basic Info -->
                <div class="profile_main_info">
                    <div class="profile_avatar_container">
                        <div class="profile_avatar">{user.avatar}</div>
                    </div>
                    
                    <div class="profile_info">
                        <h1 class="profile_display_name">{user.displayName}</h1>
                        <p class="profile_username">@{user.username}</p>
                        
                        <div class="profile_meta">
                            {#if user.location}
                                <span class="profile_meta_item">
                                    <svg class="meta_icon" viewBox="0 0 24 24">
                                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                                        <circle cx="12" cy="10" r="3"></circle>
                                    </svg>
                                    {user.location}
                                </span>
                            {/if}
                            
                            {#if user.website}
                                <span class="profile_meta_item">
                                    <svg class="meta_icon" viewBox="0 0 24 24">
                                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                                    </svg>
                                    {user.website}
                                </span>
                            {/if}
                            
                            <span class="profile_meta_item">
                                <svg class="meta_icon" viewBox="0 0 24 24">
                                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                                    <line x1="16" y1="2" x2="16" y2="6"></line>
                                    <line x1="8" y1="2" x2="8" y2="6"></line>
                                    <line x1="3" y1="10" x2="21" y2="10"></line>
                                </svg>
                                Joined {user.joinDate}
                            </span>
                        </div>
                    </div>
                </div>

                <!-- Action Buttons -->
                <div class="profile_actions">
                    {#if isOwnProfile}
                        <button class="action_button edit_profile_button" on:click={editProfile}>
                            <svg class="action_button_icon" viewBox="0 0 24 24">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                            </svg>
                            Edit Profile
                        </button>
                    {:else}
                        <button 
                            class="action_button follow_button {isFollowing ? 'following' : ''}" 
                            on:click={toggleFollow}
                        >
                            {isFollowing ? 'Following' : 'Follow'}
                        </button>
                    {/if}
                    
                    <button class="action_button share_button" on:click={shareProfile}>
                        <svg class="action_button_icon" viewBox="0 0 24 24">
                            <circle cx="18" cy="5" r="3"></circle>
                            <circle cx="6" cy="12" r="3"></circle>
                            <circle cx="18" cy="19" r="3"></circle>
                            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
                        </svg>
                    </button>
                </div>
            </div>

            <!-- Bio Section -->
            {#if user.bio}
                <div class="profile_bio">
                    <p class="bio_text">{user.bio}</p>
                </div>
            {/if}

            <!-- Stats Section -->
            <div class="profile_stats">
                <div class="stat_item">
                    <span class="stat_number">{user.articlesCount}</span>
                    <span class="stat_label">Articles</span>
                </div>
                <div class="stat_item">
                    <span class="stat_number">{user.followers.toLocaleString()}</span>
                    <span class="stat_label">Followers</span>
                </div>
                <div class="stat_item">
                    <span class="stat_number">{user.following}</span>
                    <span class="stat_label">Following</span>
                </div>
                <div class="stat_item">
                    <span class="stat_number">{user.likesReceived.toLocaleString()}</span>
                    <span class="stat_label">Likes</span>
                </div>
            </div>
        </div>

        <!-- Navigation Tabs -->
        <div class="profile_navigation">
            <button 
                class="nav_tab {activeTab === 'articles' ? 'active' : ''}"
                on:click={() => switchTab('articles')}
            >
                Articles
            </button>
            <button 
                class="nav_tab {activeTab === 'liked' ? 'active' : ''}"
                on:click={() => switchTab('liked')}
            >
                Liked
            </button>
            <button 
                class="nav_tab {activeTab === 'about' ? 'active' : ''}"
                on:click={() => switchTab('about')}
            >
                About
            </button>
        </div>

        <!-- Content Section -->
        <div class="profile_content">
            {#if activeTab === 'articles'}
                <div class="articles_grid">
                    {#each userArticles as article}
                        <article class="article_card">
                            <div class="article_card_content">
                                <h3 class="article_title">{article.title}</h3>
                                <p class="article_abstract">{article.abstract}</p>
                                
                                <div class="article_meta">
                                    <span class="publish_date">{article.publishDate}</span>
                                    <span class="read_time">{article.readTime}</span>
                                </div>
                                
                                <div class="article_tags">
                                    {#each article.tags as tag}
                                        <span class="tag">{tag}</span>
                                    {/each}
                                </div>
                                
                                <div class="article_stats">
                                    <span class="stat">
                                        <svg class="stat_icon" viewBox="0 0 24 24">
                                            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                                        </svg>
                                        {article.likes}
                                    </span>
                                    <span class="stat">
                                        <svg class="stat_icon" viewBox="0 0 24 24">
                                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                                        </svg>
                                        {article.comments}
                                    </span>
                                </div>
                            </div>
                        </article>
                    {/each}
                </div>
            {:else if activeTab === 'liked'}
                <div class="empty_state">
                    <svg class="empty_icon" viewBox="0 0 24 24">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                    </svg>
                    <h3>No liked articles yet</h3>
                    <p>Articles that {user.displayName} likes will appear here.</p>
                </div>
            {:else if activeTab === 'about'}
                <div class="about_section">
                    <div class="about_card">
                        <h3>About {user.displayName}</h3>
                        <p>{user.bio}</p>
                        
                        <div class="about_details">
                            <div class="detail_item">
                                <strong>Location:</strong> {user.location}
                            </div>
                            <div class="detail_item">
                                <strong>Website:</strong> 
                                <a href="https://{user.website}" target="_blank" rel="noopener noreferrer">
                                    {user.website}
                                </a>
                            </div>
                            <div class="detail_item">
                                <strong>Member since:</strong> {user.joinDate}
                            </div>
                        </div>
                    </div>
                </div>
            {/if}
        </div>
    </div>
</div>

<style>
    .wrapper {
        min-height: 100vh;
        background: var(--paper-white);
        padding: 2rem 1rem;
    }

    .profile_container {
        max-width: 800px;
        margin: 0 auto;
    }

    /* Profile Header */
    .profile_header {
        background: white;
        border-radius: 16px;
        padding: 2rem;
        margin-bottom: 2rem;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
        border: var(--border-stroke) solid var(--ink-black);
    }

    .profile_header_content {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 1.5rem;
    }

    .profile_main_info {
        display: flex;
        gap: 1.5rem;
        align-items: flex-start;
    }

    .profile_avatar_container {
        flex-shrink: 0;
    }

    .profile_avatar {
        width: 80px;
        height: 80px;
        border-radius: 50%;
        background: var(--primary-yellow);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.5rem;
        font-weight: bold;
        color: var(--ink-black);
        border: var(--border-stroke) solid var(--ink-black);
    }

    .profile_info {
        flex: 1;
    }

    .profile_display_name {
        font-size: 2rem;
        font-weight: bold;
        color: var(--ink-black);
        margin: 0 0 0.25rem 0;
        line-height: 1.2;
    }

    .profile_username {
        font-size: 1.1rem;
        color: #666;
        margin: 0 0 1rem 0;
    }

    .profile_meta {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
    }

    .profile_meta_item {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        font-size: 0.9rem;
        color: #666;
    }

    .meta_icon {
        width: 16px;
        height: 16px;
        stroke: currentColor;
        fill: none;
        stroke-width: 2;
    }

    .profile_actions {
        display: flex;
        gap: 0.75rem;
        align-items: flex-start;
    }

    .action_button {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.75rem 1.5rem;
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 8px;
        background: white;
        color: var(--ink-black);
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s ease;
        font-size: 0.9rem;
    }

    .action_button:hover {
        background: var(--primary-yellow);
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    }

    .action_button_icon {
        width: 18px;
        height: 18px;
        stroke: currentColor;
        fill: none;
        stroke-width: 2;
    }

    .follow_button.following {
        background: var(--accent-blue);
        color: white;
    }

    .follow_button.following:hover {
        background: #1e6bb8;
    }

    .share_button {
        padding: 0.75rem;
    }

    .profile_bio {
        margin-bottom: 1.5rem;
    }

    .bio_text {
        font-size: 1.1rem;
        line-height: 1.6;
        color: var(--ink-black);
        margin: 0;
    }

    .profile_stats {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 1rem;
        padding-top: 1.5rem;
        border-top: 1px solid #eee;
    }

    .stat_item {
        text-align: center;
    }

    .stat_number {
        display: block;
        font-size: 1.5rem;
        font-weight: bold;
        color: var(--ink-black);
        margin-bottom: 0.25rem;
    }

    .stat_label {
        font-size: 0.9rem;
        color: #666;
        text-transform: uppercase;
        letter-spacing: 0.5px;
    }

    /* Navigation */
    .profile_navigation {
        display: flex;
        background: white;
        border-radius: 12px;
        padding: 0.5rem;
        margin-bottom: 2rem;
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
        border: var(--border-stroke) solid var(--ink-black);
    }

    .nav_tab {
        flex: 1;
        padding: 0.75rem 1rem;
        border: none;
        background: transparent;
        color: #666;
        font-weight: 600;
        cursor: pointer;
        border-radius: 8px;
        transition: all 0.2s ease;
    }

    .nav_tab.active {
        background: var(--primary-yellow);
        color: var(--ink-black);
    }

    .nav_tab:hover:not(.active) {
        background: #f5f5f5;
        color: var(--ink-black);
    }

    /* Content */
    .profile_content {
        min-height: 400px;
    }

    .articles_grid {
        display: grid;
        gap: 1.5rem;
    }

    .article_card {
        background: white;
        border-radius: 12px;
        padding: 1.5rem;
        border: var(--border-stroke) solid var(--ink-black);
        transition: all 0.2s ease;
        cursor: pointer;
    }

    .article_card:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
    }

    .article_title {
        font-size: 1.3rem;
        font-weight: bold;
        color: var(--ink-black);
        margin: 0 0 0.75rem 0;
        line-height: 1.3;
    }

    .article_abstract {
        font-size: 1rem;
        line-height: 1.6;
        color: #666;
        margin: 0 0 1rem 0;
    }

    .article_meta {
        display: flex;
        gap: 1rem;
        margin-bottom: 1rem;
        font-size: 0.85rem;
        color: #888;
    }

    .article_tags {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        margin-bottom: 1rem;
    }

    .tag {
        padding: 0.25rem 0.75rem;
        background: var(--primary-yellow);
        color: var(--ink-black);
        border-radius: 20px;
        font-size: 0.8rem;
        font-weight: 600;
        border: 1px solid var(--ink-black);
    }

    .article_stats {
        display: flex;
        gap: 1rem;
        padding-top: 1rem;
        border-top: 1px solid #eee;
    }

    .stat {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        font-size: 0.9rem;
        color: #666;
    }

    .stat_icon {
        width: 16px;
        height: 16px;
        stroke: currentColor;
        fill: none;
        stroke-width: 2;
    }

    /* Empty State */
    .empty_state {
        text-align: center;
        padding: 3rem 1rem;
        color: #666;
    }

    .empty_icon {
        width: 48px;
        height: 48px;
        stroke: currentColor;
        fill: none;
        stroke-width: 1.5;
        margin-bottom: 1rem;
        opacity: 0.5;
    }

    .empty_state h3 {
        margin: 0 0 0.5rem 0;
        font-size: 1.2rem;
    }

    .empty_state p {
        margin: 0;
        opacity: 0.8;
    }

    /* About Section */
    .about_section {
        background: white;
        border-radius: 12px;
        padding: 2rem;
        border: var(--border-stroke) solid var(--ink-black);
    }

    .about_card h3 {
        margin: 0 0 1rem 0;
        font-size: 1.3rem;
        color: var(--ink-black);
    }

    .about_card p {
        margin: 0 0 1.5rem 0;
        line-height: 1.6;
        color: #666;
    }

    .about_details {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
    }

    .detail_item {
        font-size: 0.95rem;
        color: #666;
    }

    .detail_item strong {
        color: var(--ink-black);
        margin-right: 0.5rem;
    }

    .detail_item a {
        color: var(--accent-blue);
        text-decoration: none;
    }

    .detail_item a:hover {
        text-decoration: underline;
    }

    /* Responsive Design */
    @media (max-width: 768px) {
        .wrapper {
            padding: 1rem 0.5rem;
        }

        .profile_header {
            padding: 1.5rem;
        }

        .profile_header_content {
            flex-direction: column;
            gap: 1rem;
        }

        .profile_main_info {
            flex-direction: column;
            text-align: center;
            gap: 1rem;
        }

        .profile_avatar {
            width: 60px;
            height: 60px;
            font-size: 1.2rem;
            margin: 0 auto;
        }

        .profile_display_name {
            font-size: 1.5rem;
        }

        .profile_meta {
            align-items: center;
        }

        .profile_actions {
            justify-content: center;
            width: 100%;
        }

        .profile_stats {
            grid-template-columns: repeat(2, 1fr);
            gap: 1.5rem;
        }

        .profile_navigation {
            margin: 1rem 0.5rem 2rem;
        }

        .nav_tab {
            font-size: 0.9rem;
        }

        .article_card {
            padding: 1rem;
        }

        .article_title {
            font-size: 1.1rem;
        }

        .about_section {
            padding: 1.5rem;
        }
    }

    @media (max-width: 480px) {
        .profile_stats {
            grid-template-columns: 1fr;
            gap: 1rem;
        }

        .stat_item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            text-align: left;
            padding: 0.75rem;
            background: #f8f9fa;
            border-radius: 8px;
        }

        .stat_number {
            margin-bottom: 0;
        }

        .article_meta {
            flex-direction: column;
            gap: 0.5rem;
        }
    }
</style>