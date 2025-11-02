<script>
    import "$lib/css/app.css";
    import CommentSection from "../comment/CommentSection.svelte";
    
    let showComments = false;

    function toggleComments() {
        showComments = !showComments;
    }
    
    export let article = {
        id: 1,
        title: "Essex Honey by Blood Orange",
        username: "Stephen Kearse",
        articleImage: "https://media.pitchfork.com/photos/6878f48a81d661e77eea5194/1:1/w_320,c_limit/Blood-Orange-Essex-Honey.jpeg",
        abstract: "Dev Hynes' elegant new album, his first in six years, inhabits memories of an English childhood filled with joy, pain, and music.",
        aspectRatio: "1",
        content: `
            <p>Dev Hynes has always been a master of emotional nuance, but on "Essex Honey," his first Blood Orange album in six years, he reaches new heights of introspective artistry. The album serves as both a love letter to his English childhood and a meditation on the complex relationship between memory, identity, and belonging.</p>
            
            <p>From the opening track, Hynes establishes a sonic palette that feels both nostalgic and forward-thinking. The production is characteristically lush, with layers of synthesizers, strings, and percussion creating a dreamlike atmosphere that perfectly complements the album's themes of remembrance and longing.</p>
            
            <p>What makes "Essex Honey" particularly compelling is Hynes' ability to weave together personal narrative with broader social commentary. Songs like "Honey" and "Fields" explore themes of displacement and belonging, while tracks such as "Mother" delve into family relationships and generational trauma.</p>
            
            <p>The album's emotional core lies in its exploration of childhood memories. Hynes doesn't romanticize his past; instead, he presents it with all its complexity—the joy and pain intertwined in ways that feel authentically human. This emotional honesty is what elevates "Essex Honey" from mere nostalgia to something more profound.</p>
            
            <p>Musically, the album showcases Hynes' growth as both a songwriter and producer. The arrangements are more sophisticated than his previous work, with each element serving the emotional narrative. The use of space and silence is particularly effective, allowing moments of vulnerability to breathe and resonate.</p>
            
            <p>"Essex Honey" stands as Blood Orange's most cohesive and emotionally resonant work to date. It's an album that rewards repeated listening, revealing new layers of meaning with each encounter. In a musical landscape often dominated by surface-level emotions, Hynes offers something deeper—a genuine exploration of what it means to carry the past into the present.</p>
        `,
        publishDate: "January 15, 2024",
        readTime: "8 min read",
        tags: ["Music", "Album Review", "R&B", "Electronic"]
    };
</script>

<div class="wrapper">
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
                    <div class="author_avatar"></div>
                    <div class="author_info">
                        <span class="author_name">By {article.username}</span>
                        <div class="article_tags">
                            {#each article.tags as tag}
                                <span class="tag">{tag}</span>
                            {/each}
                        </div>
                    </div>
                </div>
            </div>
        </header>

        <!-- Head Image Section -->
        <div class="hero_image_container" style="aspect-ratio: {article.aspectRatio};">
            <img src={article.articleImage} alt={article.title} class="hero_image" />
            <div class="image_overlay"></div>
        </div>

        <!-- Abstract Section -->
        <div class="abstract_section">
            <div class="abstract_card">
                <h2 class="abstract_title">Abstract</h2>
                <p class="abstract_text">{article.abstract}</p>
            </div>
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
                <button class="action_button like_button">
                    <svg class="action_button_icon" viewBox="0 0 24 24">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                    </svg>
                </button>
                
                <button class="action_button share_button">
                    <svg class="action_button_icon" viewBox="0 0 24 24">
                        <circle cx="18" cy="5" r="3"></circle>
                        <circle cx="6" cy="12" r="3"></circle>
                        <circle cx="18" cy="19" r="3"></circle>
                        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                        <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
                    </svg>
                </button>
                
                <button class="action_button bookmark_button">
                    <svg class="action_button_icon" viewBox="0 0 24 24">
                        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                    </svg>
                </button>
                
                <button class="action_button comment_button" on:click={toggleComments}>
                    <svg class="action_button_icon" viewBox="0 0 24 24">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                    </svg>
                </button>
            </div>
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
</div>

{#if showComments}
    <div class="comments_section">
        <div class="comments_card">
            <CommentSection bind:isVisible={showComments} articleId={article.id} />
        </div>
    </div>
{/if}

<style>
    :global(body){
        margin: 0;
        padding: 0;
    }

    .wrapper {
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        background: linear-gradient(135deg, var(--login-button-purple) 0%, var(--signup-button-red) 100%);
        overflow-y: auto;
        display: flex;
        justify-content: center;
        align-items: flex-start;
        padding: calc(80px + 2em) 1em 2em 1em;
        box-sizing: border-box;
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
    }

    .author_name {
        font-weight: 600;
        color: var(--ink-black);
        margin-bottom: 0.5em;
        display: block;
    }

    .article_tags {
        display: flex;
        gap: 0.5em;
        flex-wrap: wrap;
    }

    .tag {
        background-color: var(--primary-yellow);
        border: var(--border-stroke) solid var(--ink-black);
        padding: 0.3em 0.6em;
        border-radius: 1em;
        font-size: 0.8em;
        font-weight: 500;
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

    /* Abstract Section */
    .abstract_section {
        animation: slideInFromRight 0.6s ease-out 0.4s both;
    }

    .abstract_card {
        background-color: var(--paper-white);
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.5em;
        padding: 2em;
        box-shadow: 0.5em 0.5em 0 var(--ink-black);
        position: relative;
    }

    .abstract_title {
        font-size: 1.5em;
        font-weight: 600;
        color: var(--ink-black);
        margin-bottom: 1em;
        font-family: var(--font-heading);
    }

    .abstract_text {
        font-size: 1.1em;
        line-height: 1.6;
        color: var(--ink-black);
        letter-spacing: 0.3px;
        font-weight: 400;
    }

    .abstract_card::before {
        content: "";
        position: absolute;
        top: -0.4em;
        left: 2em;
        width: 0;
        height: 0;
        border: 0.4em solid var(--paper-white);
        border-color: transparent transparent var(--paper-white) transparent;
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

    /* Back Section */
    .back_section {
        animation: slideInFromBottom 0.6s ease-out 1s both;
        display: flex;
        justify-content: center;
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
</style>