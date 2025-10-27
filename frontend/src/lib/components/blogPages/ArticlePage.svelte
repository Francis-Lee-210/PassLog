<script>
    import "$lib/css/app.css";
</script>

<div class="wrapper">
    <div class="article_container">
        <div class="article_card slide" role="article" aria-labelledby="card_title">
            <div class="card_header">
                <div class="card_avatar"></div>
                <div class="card_user_info">
                    <p class="card_title" id="card_title">Article Title</p>
                    <p class="card_username">@Username</p>
                </div>
            </div>

            <div class="card_content">
                <div class="card_image_container"></div>
                <p class="card_caption">ABSTRACT: Why this team deserves A+. Why this team deserves A+. Why this team deserves A+.</p>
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

                <button class="action_button favorite_button" aria-label="Favorite Post">
                    <svg class="action_button_icon" viewBox="0 0 24 24">
                        <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z">
                        </path>
                    </svg>
                </button>
            </div>
        </div>
    </div>
</div>

<style>
    .article_container {
        display: flex;
        justify-content: center;
        align-items: center;
        flex-direction: column;
        width: 100%;
        height: 100%;
        background-color: inherit;
        font-family:Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif
    }

    .article_card {
        position: relative;
        display: flex;
        flex-direction: column;
        width: 22em;
        max-width: 400px;
        max-height: 650px;
        background-color: var(--paper-white);
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.5em;
        padding: 1em;
        box-shadow: 0.5em 0.5em 0 var(--ink-black);
        transition: 
            transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1),
            box-shadow 0.2s ease;
        transform-origin: bottom left;
    }

    .article_card:hover {
        transform: translateY(-0.6em) rotate(-2deg);
        box-shadow: 0.8em 0.8em 0 0.1em var(--accent-red);
    }

    .card_header {
        display: flex;
        align-items: center;
        margin-bottom: 0.8em;
    }

    .card_avatar {
        width: 3.5em;
        height: 3.5em;
        border-radius: 50%;
        background: linear-gradient(45deg, var(--accent-blue), #6ba9e4);
        border: var(--border-stroke) solid var(--ink-black);
        flex-shrink: 0;
        transition: transform 0.3s ease;
    }

    .article_card:hover .card_avatar {
        transform: scale(1.1);
    }

    .card_user_info {
        margin-left: 0.8em;
        text-transform: uppercase;
    }

    .card_title {
        margin: 0;
        font-size: 1.2rem;
        font-weight: 300;
        color: var(--ink-black);
        background-color: var(--primary-yellow);
        padding: 0.1em 0.5em;
        clip-path: polygon(0 0, 100% 0, 95% 100%, 5% 100%);
        letter-spacing: 1px;
    }

    .card_username {
        margin: 0.2em 0 0 0;
        font-size: 0.8em;
        color: var(--ink-black);
        font-weight: 100;
        letter-spacing: 2px;
    }

    .card_content {
        flex-grow: 1;
    }

    .card_image_container {
        width: 100%;
        height: 14em;
        border-radius: 0.2em;
        border: var(--border-stroke) solid var(--ink-black);
        overflow: hidden;
        background-color: var(--accent-blue);
        background-image: radial-gradient(circle, var(--dot-color) 0.05em, transparent 0.05em);
        background-size: 0.5em 0.5em;
        background-position: 
            0 0,
            0.25em 0.25em;
        transition: transform 0.3s ease;
    }

    .article_card:hover .card_image_container {
        transform: skewX(-3deg) scale(1.02);
    }

    .card_caption {
        position: relative;
        margin: 0.8em 0;
        padding: 0.6em 0.8em;
        background-color: var(--paper-white);
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.5em;
        font-size: 0.9rem;
        line-height: 1.3;
        color: var(--ink-black);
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

    .card_actions {
        display: flex;
        justify-content: space-around;
        margin-top: auto;
        padding-top: 0.5em;
    }

    .action_button {
        background-color: var(--primary-yellow);
        border: var(--border-stroke) solid var(--ink-black);
        padding: 0.5em;
        cursor: pointer;
        border-radius: 0.5em;
        box-shadow: 0.2em 0.2em 0 var(--ink-black);
        transition:
            transform 0.1 ease,
            box-shadow 0.1s ease;
            background-color: 0.2s ease;
    }

    .action_button:hover {
        background-color: var(--accent-red);
    }

    .action_button:active {
        transform: translate(0.2em, 0.2em);
        box-shadow: none;
    }

    .action_button_icon {
        width: 1.3em;
        height: 1.3em;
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
</style>