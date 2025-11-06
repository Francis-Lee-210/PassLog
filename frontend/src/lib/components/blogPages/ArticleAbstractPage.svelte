<script>
    import "$lib/css/app.css";
    import { goto } from '$app/navigation';
    import { onMount } from "svelte";
    import { makeClient } from "$lib/js/http.js";
    import urls from "$lib/js/api-urls.js";
    import { PUBLIC_API_BASE_URL } from "$env/static/public";
    import TagList from "$lib/components/tags/TagList.svelte";

    const http = makeClient();
    const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");
    
    let articles = [];
    let loading = true;
    let error = null;
    
    function handleArticleClick(articleId){
        goto(`/ArticleDetails?id=${articleId}`);
    }

    function handleViewAllClick(){
        goto(`/ViewAllArticles`);
    }

    // 点击头像跳转到用户profile页面
    function handleAvatarClick(event, userId) {
        event.stopPropagation(); // 阻止事件冒泡，避免触发文章跳转
        if (userId) {
            goto(`/profile?userId=${userId}`);
        }
    }

    // 生成摘要：从HTML内容中提取纯文本并截取
    function generateAbstract(content, maxLength = 150) {
        if (!content) return "";
        try {
            // Create a temporary div element to decode HTML entities
            const div = document.createElement('div');
            div.innerHTML = String(content);
            // Get text content which will have entities decoded and tags removed
            const text = (div.textContent || div.innerText || '')
                .replace(/\s+/g, ' ')
                .trim();
            return text.length > maxLength ? text.slice(0, maxLength) + "..." : text;
        } catch {
            return "";
        }
    }

    // 处理图片路径：如果是相对路径则拼接BASE URL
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

    // 计算阅读时间（基于内容长度）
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
            readTime: calculateReadTime(apiArticle.content)
        };
    }

    // 加载文章数据
    async function loadArticles() {
        loading = true;
        error = null;
        try {
            // 调用API获取文章列表
            const response = await http.get(urls.articles.list({ sortBy: 'date' }));
            const apiArticles = Array.isArray(response) ? response : [];

            const mappedArticles = apiArticles.map(mapArticleData);
            articles = mappedArticles;
            displayedArticles = getRandomArticles(articles, 10);

        } catch (err) {
            console.error("Failed to load articles:", err);
            error = "Failed to load articles. Please try again later.";
            articles = [];
        } finally {
            loading = false;
        }
    }

    // 组件挂载时加载数据
    onMount(() => {
        loadArticles();
    });

    const fallbackArticles = [
        {
            id: 1,
            title: "Essex Honey by Blood Orange",
            username: "Stephen Kearse",
            articleImage: "https://media.pitchfork.com/photos/6878f48a81d661e77eea5194/1:1/w_320,c_limit/Blood-Orange-Essex-Honey.jpeg",
            abstract: "Dev Hynes' elegant new album, his first in six years, inhabits memories of an English childhood filled with joy, pain, and music.",
            aspectRatio: "1",
            content:
                `
                    <p>Every Blood Orange album has its terroir. Cupid Deluxe used hazy 1980s R&B and new wave to celebrate love and found family in New York, Dev Hynes' adopted home. Freetown Sound took a gamesome and personal tour of Black Atlantic history and music. And the anguished R&B of Negro Swan channeled the heartbreak of being Black and queer in America during the first Trump administration. While Hynes frequently works on music for films and other artists, he seems to save his most affecting work for Blood Orange. On Essex Honey, his first full-length under that name since the 2019 mixtape Angel's Pulse, Hynes journeys to Essex, England to reckon with grief and memory.</p>
                    <p>The variously bucolic and suburban county, due east of London and often maligned in the UK, hasn't come up much in previous Blood Orange songs. “Orlando,” from Negro Swan, makes one of the few references, depicting his relationship to Essex as intimately pained. “First kiss was the floor,” Hynes sang, referencing scrapes with childhood bullies. On his latest album, he again ties Essex to trauma—the death of his mother in 2023—but is even more inventive and probing in his response to hurt. Over gauzy arrangements of piano, breakbeats, and electric guitar, Hynes drifts through past and present versions of his home and self, finding new paths in old ruts.</p>
                    <p>The arrangements are lively despite the heavy subject matter. Backbeats thunder in and vanish like summer storms. Field recordings, woodwinds, harmonica, and strings float in and out unexpectedly. Guest vocalists are constant, and never pronounced. Hynes uses them like a choir, to shade in melodies and texture. You'd never know that's Lorde or Zadie Smith singing without reading the credits, a subtlety that builds on Hynes' frequent mentions of loneliness. Even with the support of a community, his grief feels individual and embodied.</p>
                    <p>The record plays like a recurring dream, threaded with sounds and voices on loop. The snow sheet of muted chords, breathy falsetto, and bass kicks that begins opener “Look at You” reappears on the mellow “Somewhere in Between.” The gruff cello coda that concludes “Thinking Clean” cameos on “Vivid Light,” and one despondent lyric—”I don't want to be here anymore”—pops back up on the otherwise soothing “Westerberg” like an intrusive thought. As presented here, grief is less an explicit, timestamped feeling than an existential flickering. “It's nothing like they said, it's somewhere in between,” Hynes says on “Somewhere in Between,” his voice notably cheery. Perverse as it sounds, sometimes mourning feels good.</p>
                    <p>Alongside these internal repetitions, Hynes and crew layer in references to the music he enjoyed as a kid. Lorde interpolates Elliott Smith's “Everything Means Nothing to Me” on the anxious “Mind Loaded.” Composer Tariq Al-Sabir and longtime Blood Orange collaborator Caroline Polachek riff on the Durutti Column's “Sing to Me” for “The Field.” While Hynes has always been a collagist, these callbacks are more than nostalgia. “Regressing back to times you know/Playing songs you forgot you owned/Change a memory, make it 4/3,” he quips on “Westerberg,” which nods to the Replacements' “Alex Chilton.” Hynes feels both warmth and distance as he revisits (and tweaks) his formative influences. It's like he's haunting his childhood.</p>
                    <p>In some moments, like on the shuffling “The Last of England,” Hynes seems to sing directly to his mother. “Sitting in the dusk of the room you fell/Asleep, anyway/Time has made it seem we can talk/But then they took you away,” he laments. Other times, he seems to speak to himself, offering comfort to the suffering boy and man. “Life is what you find, hiding in holes,” he advises on the shapeshifting “Life,” cryptic as a time traveler speaking to an ancestor. On “Vivid Light,” he peeks in on himself during the throes of grief-induced writer's block: “Still you try and book a room/Hoping something comes to you/And still you're dry,” he sings with a spring in his voice.</p>
                    <p>Hynes' indelibly pretty upper register plays a big role in ballasting the joy and the pain. Although his voice doesn't quiver with emotion and texture like those of serpentwithfeet, Sampha, and FKA twigs, it makes plaintive lines land as dreamy. The thick reverb on his voice when he sings, “Another morning here without you/Thinking where did our time go?” on the yearning “Countryside” turns the longing into something closer to reverie. Likewise, when he admits, “For the first time in my life/I can't see too far,” on “The Train (King's Cross),” he sounds more cogent than despairing. The flicker never stops.</p>
                    <p>That liminal feel is the core Blood Orange experience. Hynes' restless twin urges to rummage through archives and document the present are arguably his signature, which is at heart a commitment to understanding and creating context. But Essex Honey marks the first time that he's portrayed the present as a muse as alien and wondrous as the past. Sometimes home is a foreign land.</p>
                `,
            publishDate: "September 10, 2025",
            readTime: "8 min read",
            tags: ["Music", "Album Review", "Pop", "R&B"]

        },

        {
            id: 2,
            title: "Never Enough by Daniel Caesar",
            username: "Heven Haile",
            articleImage: "https://media.pitchfork.com/photos/643569665cec70ae5fd5e87b/1:1/w_320,c_limit/Daniel%20Caesar-%20Never%20Enough.jpeg",
            abstract: "The Canadian R&B singer's sleepy, erratically experimental third album proves that good old-fashioned love songs and heartbreak ballads are still his strong suit.",
            aspectRatio: "1",
            content:
                `
                    <p>Life after Graduation humbled Kanye West. Struggling with invasive tabloid coverage amid the death of his mother and a broken engagement, he mused, “Do I still got time to grow?/Things ain’t always set in stone.” Daniel Caesar would later cover “Street Lights” on one of his early EPs, 2015’s Pilgrim’s Paradise. Though he was barely 20 when he recorded it, Caesar’s version (retitled “Streetcar”) captured angst beyond his years. He ditched the electro-R&B but retained the emo confessionalism, backing his falsetto with piano, drums, and guitar. It was a preview of the minimal, ethereal tone of his full-length debut, 2017’s Freudian. The music that followed wasn’t as polished or poetic. “I wanted to free myself from replicating Freudian,” Caesar told interviewer Tom Power in 2020. His new album, Never Enough, poses the question: What if ChatGPT wrote half of 808s & Heartbreak?</p>
                    <p>Traveling far afield from the gospel arrangements and acoustic ballads that defined his debut, Caesar has collaborated with Justin Bieber, T-Pain, and Free Nationals, picking up pieces of their sounds along the way. He’s erratically experimental on Never Enough—Auto-Tune, pitched-down vocals, random rap verses, Frank Ocean-like ad-libs. “Shot My Baby,” a bluesy tale of infidelity turned manslaughter, is the most intriguing departure from his typical autofiction. He’d been working on “a country-bluegrass type album,” he’s said, but switched directions when longtime producers Jordan Evans and Matthew Burnett weren’t sure what to do with the music. Instead, he lands on woozy psych-R&B that sounds like sleepy karaoke, or else the kind of music you hear in the background of ABC crime-drama trailers.</p>
                    <p>The album is, in a word, sedated. Many songs open with about 20 seconds of eerily muted or distorted synth. The Slowed + Reverbed midsection of “Ocho Rios” accentuates Caesar’s melancholy and lyrics about prescription pills. “Toronto 2014” romanticizes life before the money and the Grammys. Yet no matter how hoarse or comatose he sounds—“You’re my saving grace… grace… grace”—propulsive drums, divine strings, and gossamer harmonies help to camouflage the weaknesses.</p>
                    <p>Never Enough leans into the superficially cerebral subject matter of 2019’s Case Study 01, which sampled a theoretical physicist and dedicated a song to a brain lobe. That album was about as pseudo-academic as it gets. But if you’ve ever taken a scenic late-night drive, put on Channel Orange, and were unlucky enough to be accompanied by a suitor hoping to seduce you with Maslow hierarchies and Jordan Peterson quotes, Never Enough will give you flashbacks. “Do I titillate your mind?” Caesar asks on “Do You Like Me?” (Would you believe me if I told you it was co-written by Raphael Saadiq?) Lyrical absurdity peaks on “Vince Van Gogh”: “Used to be ugly, now I’m a handsome Charlie Manson/Wrapped in a Snuggie.” And lest we forget this completely original red-pill observation: “We’re stuck in the Matrix.”</p>
                    <p>Three standouts, “Always,” “Let Me Go,” and “Valentina,” prove that good old-fashioned love songs and heartbreak ballads remain Caesar’s strong suit. The back half of Never Enough taps into the bedroom R&B of 2018’s “Who Hurt You?” But in a departure from Caesar’s previous duets with women, all of the features on the main tracklist—Mustafa, Omar Apollo, serpentwithfeet, Ty Dolla $ign—are men. “Homiesexual,” an ode to male toxicity, is the most harmonious. “I never meant to make you cry, my girl,” Ty Dolla professes to a lover who’s already moved on. Since he monopolized the Auto-Tune, Caesar balances the track with lustful vocals: “I-I-I know you like it nasty.” When he’s not over-intellectualizing his emotions, Caesar can be disarmingly raw. If only he didn’t write like a cyborg the rest of the time.</p>
                `,
            publishDate: "April 13, 2023",
            readTime: "6 min read",
            tags: ["Music", "Album Review", "Pop", "R&B"]
        },

        {
            id: 3,
            title: "Man's Best Friend by Sabrina Carpenter",
            username: "Walden Green",
            articleImage: "https://media.pitchfork.com/photos/6849e175cbfa215d84092588/1:1/w_320,c_limit/Sabrina-Carpenter-Mans-Best-Friend.jpeg",
            abstract: "Delivering formally classic, facepalm-clever pop songs with a heavy wink, Sabrina Carpenter's new album takes her persona to its apex, and maybe as far as it can go.",
            aspectRatio: "1",
            content:
                `
                    <p>Historians will say it was “Espresso” that did it, but Sabrina Carpenter’s ascent to pop’s A-list truly began with “Nonsense.” At each stop on her tour behind 2022’s Emails I Can’t Send, Carpenter performed the song with a bespoke bonus verse incorporating a local shoutout and a sexual innuendo. “Water ain’t the only thing I swallow,” she sang to a Chicago crowd that October. By January, “Nonsense” graduated from also-ran to the album’s only charting single, and Sabrina Carpenter as we now know her had arrived: witty, itty-bitty, a little smutty, dolled up like a powder-blue Peggy Lee. Now Carpenter is beloved by the classic pop constituencies (teen girls and gay men), while classic rock’s powers that be hold her in an esteem second only to Olivia Rodrigo. After nearly a decade in the para-Disney machinery, she’s understandably eager to keep a good thing going.</p>
                    <p>BRAT may have dominated the conversation in 2024, but it was Carpenter’s Short n’ Sweet that truly achieved ubiquity: At one point, its singles “Taste,” “Please Please Please,” and “Espresso” occupied Nos. 2, 3, and 4 on the Hot 100. Man’s Best Friend arrives a year later, almost to the day, with comparatively little pomp. Its only single, “Manchild,” is sneakily endearing, like an explicit needlepoint you’ve passed in the hallway a few dozen times before bothering to stop and read. “Fuck my life,” Carpenter coos oh-so-sweetly, “Won’t you let an innocent woman be?” On Short n’ Sweet, she raided the costume closet—a Riviera disco diva’s sunnies, a sheer Y2K minidress, a dubiously authentic Pennsylvania twang—to find the one that best suited her. Delivering formally classic, facepalm-clever pop songs on a timetable unseen since Rihanna’s heyday, Man’s Best Friend takes the Sabrina persona to its apex, and maybe as far as it can go.</p>
                    <p>When Carpenter sings about sex with men, misandry begets horniness, which begets misandry. “Stranger danger” refers to when he’s not that into you anymore; fantasies of pregnancy remain blissfully immaterial. As she goes slackjawed over a man’s basic competence—“Assemble a chair from IKEA, I’m like, ‘Uhhh’”—“Tears” boogies to a fidgety strain of nu-disco pulled from the two-year window between Diana Ross’ Diana and Evelyn “Champagne” King’s Get Loose. Late-album highlight “House Tour” namedrops Chips Ahoy! in the midst of Carpenter’s lavishly long-winded and none-too-subtle metaphor: “Yeah, I spent a little fortune on the waxed floors/We can be a little reckless ’cause it’s insured.” It’s Madonna drag reverse-engineered through Madonna’s imitators—the exact sort of kitsch, reference-to-a-reference move that ought to signal just how serious Carpenter isn’t.</p>
                    <p>She made Man’s Best Friend primarily with Jack Antonoff, who brought his Bleachers bandmates into the studio. (If only the name Sabrina Carpenter & Her Boyfriends weren’t already taken.) Aside from “Don’t Worry I’ll Make You Worry,” which slips into the messy midtempo of his recent work with Taylor Swift, Antonoff’s earnestness becomes the foil to Carpenter’s snark. On “Sugar Talking,” he stitches three-chord country to a Babyface-style slow jam and, somehow, none of the seams show. “My Man on Willpower,” one of the album’s glitter-dusted ABBA homages, gives Carpenter a taste of her own medicine. “He used to be literally obsessed with me/I’m suddenly the least sought-after girl in the land,” she sings over an ascending progression that doubles as a tranquilizer for critical impulses. When “Goodbye” breaks out the saxophone, honky-tonk piano, and literal bells and whistles, you get the sense Carpenter and Antonoff are just showing off.</p>
                    <p>Man’s Best Friend is so committed to the part that it begins to approach self-parody—“I bet your light rod’s, like, bigger than Zeus’” is not Carpenter’s best work—but mostly it’s sublime. Count up the tricks she and Antonoff pull in “Go Go Juice”: “10 a.m. o’clock on a Tuesday,” the drunken singalong breakdown, the sideswipes at her famous exes. Their love of artifice is how you end up with the lyric “abstinence is just a state of mind,” delivered like Glinda floating away in a Technicolor pink bubble.</p>
                    <p>No matter how much controversy her pup-play album cover riles up, Carpenter is a pop star in the traditional mold—a showgirl, if you will. The “dress like a princess, curse like a sailor” gambit has nearly run its course, but what a coup in our vulgarly puritanical cultural moment. I picture a room of label execs clapping each other on the back while Carpenter turns toward the camera and winks. They let her sing the word “fuck” 10 times.</p>
                `,
            publishDate: "September 3, 2025",
            readTime: "6 min read",
            tags: ["Music", "Album Review", "Pop", "R&B"]
        },

        {
            id:4,
            title: "Don't Tap The Glass by Tyler, the Creator",
            username: "Stephen Kearse",
            articleImage: "https://media.pitchfork.com/photos/687e2a06dba24785bece6812/1:1/w_320,c_limit/Tyler-the-Creator-Dont-Tap-the-Glass.jpeg",
            abstract: "Tyler's ninth studio album is a brisk, single-minded, and snappy dancefloor romp. He skitters through electro, synth-funk, disco, and Miami bass not to reinvent himself, but to get lost.",
            aspectRatio: "1",
            content:
                `
                    <p>Wallflowers aren’t welcome here. “Number one, body movement/No sitting still,” Tyler, the Creator instructs in the opening seconds of his ninth solo album, laying out the first rule of his dance sanctum. It’s a funny command, considering all the crowd surfing and moshing his music tends to stoke. There’s also the matter of the deep grooves and hyperactive polyrhythms that are as essential to his catalog as his beloved chord progressions. But dancing, like sex, is a specialized and unique form of motion, and Tyler spends the madcap DON’T TAP THE GLASS rewiring his sound to tease out the difference between responding to music and expressing yourself through it.</p>
                    <p>Like GNX and The Age of Pleasure, DON’T TAP THE GLASS is an exercise in restraint from a known maximalist. The runtime is brisk—28 minutes—with half the songs under three minutes, and the longest really just two short tracks stitched together. And unlike most of Tyler’s albums, there’s no concept. Sure, he’s in ’80s rapper cosplay on the cover: shirtless, sporting a thick dookie chain, chunky rings, and tomato-red leather pants. But he’s more invested in recreating the playful and horndog mood of a Big Daddy Kane, LL Cool J, or 2 Live Crew record than channeling those rappers’ swaggering, larger-than-life personas. Tyler skitters through assorted sounds of that decade—electro, synth-funk, disco, and Miami bass—not to reinvent himself, but to get lost.</p>
                    <p>None of the resulting songs turn out to be as sticky and emotionally rich as his best work, but the record rips through strains of dance music with mixmaster fluency. Although Tyler is not a dancefloor native, the shoes fit. His music tends to play to open spaces: the skate park, the bike trail, the festival stage, the sportscar with the windows down. Even his misanthropic work from the Odd Future days, while dyspeptic and insular, evoked the endless openness of dreams. (Nightmares, natch.) Here he’s all about compression, cramming the arrangements with melodies and rhythms, rapping in quickfire splatters, and constantly in transition.</p>
                    <p>Opener “Big Poe” plays like a sampler of his idol Pharrell’s discography: there’s In My Mind-era swag rap from Tyler and Skateboard P himself, dusty N.E.R.D. drums, blaring synths, and even a sample of the Neptunes-produced “Pass the Courvoisier, Part II.” All the songs feel pressure-cooked in this way: humid, bubbling, enclosed. I’ve never heard a Tyler song in the club, but this might change that.</p>
                    <p>Tyler seems intent on taking a breather after the extensive soul-baring and rumination of last year’s Chromakopia. The challenges of settling into his 30s dominated that record, which turned his musings on parenthood, relationships, and fears into sprawling sound collages. The Tyler of DON’T TAP THE GLASS is more single-minded, keen to fuck, flex, and goof off. Repeating the album title across the record, he seems to be saying, Enjoy the music and leave me alone.</p>
                    <p>He remains a chameleonic maestro despite that willed distance. He’s a randy funkateer on “Sugar on My Tongue,” happily munching box over shimmering synths and a springy kickdrum. “Don’t need no air, I stay down there till I fade,” he vows, ad-libbing a theatrical “Girl I’m dead” for extra horny oomph. He sings most of “Ring Ring Ring”—the latest entry in his growing collection of songs about missed connections—in his fluttery Igor register, lovestruck and dewy-eyed like a Motown singer. The disco strings and electric key melodies up the yearning, retro feel.</p>
                    <p>“Sucka Free” riffs on last year’s loosie and “Hey Now” remix, “That Guy,” threading talkbox vocals, groovy synths, and bouncy drums into a breezy rider jam. “This that Eastside, Hawthorne, ride down El Segundo to PCH shit,” Tyler says at the top of the song, setting the easygoing vibe. The period cosplay isn’t as immersive as the full-fledged worlds Tyler’s conjured on previous records, but he’s a great master of ceremonies.</p>
                    <p>Tyler’s been all in on California signifiers since the Pop Out, the West Coast (and anti-Drake) jamboree where he got one of the loudest receptions. The talkbox, a fixture of the Zapp and Parliament records that would become an important backbone of G-funk, appears on “Sucka Free.” There’s what sounds like Too $hort “BEEATCH” ad-libs on the title track, and Tyler’s frequent use of “weird” to describe dudes he’s wary of. Even as he does deeply Tyler things, like recruiting Yebba for a track that smears Crime Mob’s crunk classic “Knuck If You Buck” over airy synths and shuffling breakbeats, his home state feels top of mind. “Six nights at Crypto/Shit, I should have did SoFi,” he says on “Tweakin.’” The former venue is where the Lakers play; the latter is where Beyoncé and Taylor Swift perform.</p>
                    <p>Despite its big tent and low stakes, DON’T TAP THE GLASS is a record only Tyler could make: retro but not nostalgic; tender but steely; jangly yet slick. “I fucked her, her friend, her friend, her nigga, and his bitch,” he raps at one point, humored by his location in the center of a web of deceit. He’s the mastermind and an invisible presence, a dynamic he seems to find on the dancefloor as well. Sometimes crowds make for great hiding spots.</p>
                `,
            publishDate: "July 24, 2025",
            readTime: "7 min read",
            tags: ["Music", "Album Review", "Rap"]
        },

        {
            id: 5,
            title: "Jackboys 2 by Jackboys & Travis Scott",
            username: "Mattew Ritchie",
            articleImage: "https://media.pitchfork.com/photos/68751554082029f2d16cc2cf/1:1/w_320,c_limit/JACKBOYS:%20JACKBOYS%202.jpg",
            abstract: "The sequel to Travis Scott's label showcase series is little more than proof of life for a beleaguered group of artists struggling to get traction, highlighting a label boss who's doing very little to help.",
            aspectRatio: "1",
            content:
                `
                    <p>TODO: Article content goes here.</p>
                `,
            publishDate: "July 21, 2025",
            readTime: "5 min read",
            tags: ["Music", "Album Review", "Rap"]
        },

        {
            id: 6,
            title: "Let God Sort Em Out by Clipse",
            username: "Alphonse Pierre",
            articleImage: "https://media.pitchfork.com/photos/6838591fb9bb700b48fb062e/1:1/w_320,c_limit/Clipse.jpeg",
            abstract: "After 16 years, Pusha T and Malice return with a blockbuster comeback album produced entirely by Pharrell. It's good, it's different, it's complicated.",
            aspectRatio: "1",
            content:
                `
                    <p>TODO: Article content goes here.</p>
                `,
            publishDate: "July 11, 2025",
            readTime: "6 min read",
            tags: ["Music", "Album Review", "Rap"]
        },

        {
            id: 7,
            title: "Blonde/Endless by Frank Ocean",
            username: "Ryan Dombal",
            articleImage: "https://media.pitchfork.com/photos/5929bcb55e6ef95969322eda/master/w_1280,c_limit/5f06f7f6.jpg",
            abstract: "Four years after the landmark Channel Orange, two new releases from Frank Ocean find him writing richly emotional songs for a quieter, more meditative space.",
            aspectRatio: "1",
            content:
                `
                    <p>TODO: Article content goes here.</p>
                `,
            publishDate: "August 25, 2016",
            readTime: "10 min read",
            tags: ["Music", "Album Review", "Pop", "R&B"]
        },

        {
            id: 8,
            title: "Music by Playboi Carti",
            username: "Alphonse Pierre",
            articleImage: "https://media.pitchfork.com/photos/67d4232e7d7cc3a0ec0f1b7c/1:1/w_320,c_limit/Playboi-Carti-MUSIC.jpeg",
            abstract: "Carti's long-awaited third official album is a blockbuster event that synthesizes all of his impulses—good and bad—into a dizzying, inspired, vibes-driven, 30-track flood of everything.",
            aspectRatio: "1",
            content:
                `
                    <p>TODO: Article content goes here.</p>
                `,
            publishDate: "March 18, 2025",
            readTime: "9 min read",
            tags: ["Music", "Album Review", "Rap"]
        },

        {
            id: 9,
            title: "Hurry Up Tommorrow by The Weeknd",
            username: "Dani Blum",
            articleImage: "https://media.pitchfork.com/photos/679cccbab742af95ca81e4fe/1:1/w_320,c_limit/The-Weeknd-Hurry-Up-Tomorrow.jpeg",
            abstract: "Abel Tesfaye gives his sordid, heartbroken pop-star persona a long, opulent finale: He's going out on top by hitting rock bottom.",
            aspectRatio: "1",
            content:
                `
                    <p>TODO: Article content goes here.</p>
                `,
            publishDate: "February 4, 2025",
            readTime: "8 min read",
            tags: ["Music", "Album Review", "Pop", "R&B"]
        },

        {
            id: 10,
            title: "SOS Deluxe:Lana by SZA",
            username: "Shaad D'Souza",
            articleImage: "https://media.pitchfork.com/photos/676715bca514c4089743148f/1:1/w_320,c_limit/SZA-SOS-Deluxe-Lana.jpeg",
            abstract: "Fifteen diaphanous new tracks balance the ambling indie R&B of CTRL and the forthright hooks of SOS. Put these songs in their own playlist and you can proudly call Lana the third SZA album.",
            aspectRatio: "1",
            content:
                `
                    <p>TODO: Article content goes here.</p>
                `,
            publishDate: "January 6, 2025",
            readTime: "7 min read",
            tags: ["Music", "Album Review", "Pop", "R&B"]
        },

        {
            id: 11,
            title: "I Love My Computer by Ninajirachi",
            username: "Shaad D'Souza",
            articleImage: "https://media.pitchfork.com/photos/68ffb28fc47150c2ba1d8a97/1:1/w_320,c_limit/Ninjirachi:%20I%20Love%20My%20Computer.jpg",
            abstract: "Moving between EDM, tech-house, speed garage, dubstep, and hyperpop, producer Nina Wilson presents an aggressively stimulating, distinctly Australian look at life online.",
            aspectRatio: "1",
            content:
                `
                    <p>TODO: Article content goes here.</p>
                `,
            publishDate: "October 31, 2025",
            readTime: "6 min read",
            tags: ["Music", "Album Review", "Electronic"]
        },

        {
            id: 12,
            title: "Son of Spergy by Daniel Caesar",
            username: "Stephen Kearse",
            articleImage: "https://media.pitchfork.com/photos/68a7746536ef408c4fab9097/1:1/w_320,c_limit/Daniel-Caesar-Son-of-Spergy.jpeg",
            abstract: "The R&B singer explores his relationship to love and faith, but the clumsy songwriting offers more platitudes than testimonies.",
            aspectRatio: "1",
            content:
                `
                    <p>TODO: Article content goes here.</p>
                `,
            publishDate: "October 29, 2025",
            readTime: "5 min read",
            tags: ["Music", "Album Review", "Pop", "R&B"]
        },

        {
            id: 13,
            title: "Black Fridayz by Thirteendefrees°",
            username: "Mano Sundaresan",
            articleImage: "https://media.pitchfork.com/photos/68dd618701181a3bfda7f4a2/1:1/w_320,c_limit/Thirteendegrees-Black-Fridayz.jpeg",
            abstract: "The Chicago rapper’s new mixtape makes a bid for his own style, articulating a catchy, melodic sound with actual room for substance.",
            aspectRatio: "1",
            content:
                `
                    <p>TODO: Article content goes here.</p>
                `,
            publishDate: "October 16, 2025",
            readTime: "6 min read",
            tags: ["Music", "Album Review", "Rap"]
        },

        {
            id: 14,
            title: "GNX by Kendrick Lamar",
            username: "Alphonse Pierre",
            articleImage: "https://media.pitchfork.com/photos/6740bc83a906f31c38618d15/1:1/w_320,c_limit/Kendrick-Lamar-GNX.jpeg",
            abstract: "Kendrick’s glossy, hyper-local sixth album arrives after a year of unimpeachable victories. The question is, how much do you enjoy watching him take lap after lap?",
            aspectRatio: "1",
            content:
                `
                    <p>TODO: Article content goes here.</p>
                `,
            publishDate: "November 26, 2024",
            readTime: "9 min read",
            tags: ["Music", "Album Review", "Rap"]
        },

        {
            id: 15,
            title: "Good kid, m.A.A.d city by Kendrick Lamar",
            username: "Jayson Greene",
            articleImage: "https://media.pitchfork.com/photos/5929c04fea9e61561daa7bc5/1:1/w_320,c_limit/25b1edda.jpg",
            abstract: "Kendrick Lamar's good kid, m.A.A.d city is fearless and brilliant, an unvarnished and nuanced peek into the rapper's inner life that ties straightforward rap thrills directly to its narrative.",
            aspectRatio: "1",
            content:
                `
                    <p>TODO: Article content goes here.</p>
                `,
            publishDate: "October 23, 2012",
            readTime: "11 min read",
            tags: ["Music", "Album Review", "Rap"]
        },

        {
            id: 16,
            title: "The College Dropout by Kanye West",
            username: "Rob Mitchum",
            articleImage: "https://media.pitchfork.com/photos/5929aa8c5e6ef959693215e8/1:1/w_320,c_limit/7b1099ec.jpg",
            abstract: "College Dropout Mini-Course Syllabus Week 1: Allow Myself to Introduce Myself. Backstory. Discuss humble beginnings making beats in bedroom, car ...",
            aspectRatio: "1",
            content:
                `
                    <p>TODO: Article content goes here.</p>
                `,
            publishDate: "February 20, 2004",
            readTime: "12 min read",
            tags: ["Music", "Album Review", "Rap"]
        },

        {
            id: 18,
            title: "808s & Heartbreak by Kanye West",
            username: "Scott Plagenhoef",
            articleImage: "https://media.pitchfork.com/photos/65d4e96155ceda7ddb647329/1:1/w_320,c_limit/Kanye-West-808s-and-Heartbreak.jpg",
            abstract: "Kanye West's 808s & Heartbreak is a radical departure from his previous work, embracing a minimalist, electronic sound that explores themes of love and loss.",
            aspectRatio: "1",
            content:
                `
                    <p>TODO: Article content goes here.</p>
                `,
            publishDate: "December 2, 2008",
            readTime: "10 min read",
            tags: ["Music", "Album Review", "Rap"]
        },

        {
            id: 19,
            title: "My Beautiful Dark Twisted Fantasy by Kanye West",
            username: "Ryan Dombal",
            articleImage: "https://media.pitchfork.com/photos/5d890641d118d20008aff3dd/1:1/w_320,c_limit/Kanye-West-MBDTF.jpg",
            abstract: "Kanye’s big year culminates in an LP that feels like an instant greatest hits, the ultimate realization of his strongest talents and divisive public persona.",
            aspectRatio: "1",
            content:
                `
                    <p>TODO: Article content goes here.</p>
                `,
            publishDate: "November 22, 2010",
            readTime: "13 min read",
            tags: ["Music", "Album Review", "Rap"]
        },

        {
            id: 20,
            title: "ye by Kanye West",
            username: "Meaghan Garvey",
            articleImage: "https://media.pitchfork.com/photos/5b1160a8d8c21c49d0ae4eef/1:1/w_320,c_limit/Kanye%20Ye.png",
            abstract: "Kanye West’s stint in Wyoming created an album born from chaos for chaos’ sake. Though it can be somewhat fascinating, it is undoubtedly a low point in his career.",
            aspectRatio: "1",
            content:
                `
                    <p>TODO: Article content goes here.</p>
                `,
            publishDate: "June 4, 2018",
            readTime: "9 min read",
            tags: ["Music", "Album Review", "Rap"]
        }
    ];

    function getRandomArticles(allArticles, count = 10) {
        const shuffled = [...allArticles].sort(() => 0.5 - Math.random());
        return shuffled.slice(0, count);
    }

    let displayedArticles = [];
    let animationActive = true;

    // 响应式更新显示的文章
    $: {
        if (articles.length > 0) {
            displayedArticles = getRandomArticles(articles);
        } else if (!loading && error) {
            displayedArticles = getRandomArticles(fallbackArticles);
        }
    }

    function handleRefresh() {
        if (loading) return; // 防止在加载时重复刷新
        
        animationActive = false;
        
        if (articles.length > 0) {
            displayedArticles = getRandomArticles(articles, 10);
        } else {
            // 如果API数据不可用，重新加载或使用fallback数据
            loadArticles();
        }
        
        requestAnimationFrame(() => {
            animationActive = true;
        });
    }
</script>

<div class="wrapper">
    <div class="article_container">
        {#if loading}
            <div class="loading-container">
                <div class="loading-spinner"></div>
                <p>Loading articles...</p>
            </div>
        {:else if error && displayedArticles.length === 0}
            <div class="error-container">
                <p class="error-message">{error}</p>
                <button class="retry-button" on:click={loadArticles}>Retry</button>
            </div>
        {:else}
            <div class="card_3d" class:animations-active={animationActive}>
                {#each displayedArticles as article, index (article.id)}
                <div class="article_card" class:animations-active={animationActive} role="article" aria-labelledby="card_title_{article.id}">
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

                    <div class="card_tags_section">
                        <TagList articleId={article.id} compact={false} clickable={true} />
                    </div>
                </div>
                {/each}
            </div>
        {/if}

        <div class="button_container">
            <button class="view_all_button" on:click={handleViewAllClick} on:keydown={(e) => e.key === 'Enter' && handleViewAllClick()}>
                View All Articles
            </button>
            <button class="refresh_button" on:click={handleRefresh} on:keydown={(e) => e.key === 'Enter' && handleRefresh()} aria-label="Refresh Articles">
                Refresh Articles
            </button>
        </div>
    </div>
</div>

<style>
    @keyframes autoRun3d {
        from {
            transform: perspective(800px) translateZ(-1000px) rotateY(-360deg);
        }
        to {
            transform: perspective(800px) translateZ(-1000px) rotateY(0deg);
        }
    }

    @keyframes animateBrightness {
        0% {
            filter: brightness(1);
        }
        25% {
            filter: brightness(0.6);
        }
        50% {
            filter: brightness(0.1);
        }
        75% {
            filter: brightness(0.6);
        }
        100% {
            filter: brightness(1);
        }
    }

    .wrapper {
        width: 100%;
        height: 100vh;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        padding-top: 80px;
    }

    .article_container {
        display: flex;
        justify-content: center;
        align-items: center;
        flex-direction: column;
        width: 100%;
        background-color: inherit;
        font-family:Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif;
        position: relative;
        flex: 1;
        margin-top: 20px;
    }

    .card_3d {
        position: relative;
        width: 400px;
        height: 200px;
        transform-style: preserve-3d;
        transform: perspective(800px) translateZ(-1000px);
        will-change: transform;
    }

    .card_3d.animations-active {
        animation: autoRun3d 60s linear infinite;
    }

    .card_3d:hover {
        animation-play-state: paused !important;
    }

    .card_3d:hover .article_card {
        animation-play-state: paused !important;
    }

    .article_card {
        position: absolute;
        display: flex;
        flex-direction: column;
        width: 22em;
        max-width: 350px;
        height: 600px;
        background-color: var(--paper-white);
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.5em;
        padding: 1em;
        box-shadow: 0.5em 0.5em 0 var(--ink-black);
        /* transition: 
            transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1),
            box-shadow 0.2s ease;
        transform-origin: bottom left; */
        top: 50%;
        left: 50%;
        transform-origin: center center;
        transition-duration: 200ms;
        will-change: transform, filter;
    }

    .article_card.animations-active {
        animation: animateBrightness 60s linear infinite;
    }

    .article_card:nth-child(1) {
        transform: translate(-50%, -50%) rotateY(0deg) translateZ(800px);
        animation-delay: 0s;
    }

    .article_card:nth-child(2) {
        transform: translate(-50%, -50%) rotateY(36deg) translateZ(800px);
        animation-delay: -6s;
    }

    .article_card:nth-child(3) {
        transform: translate(-50%, -50%) rotateY(72deg) translateZ(800px);
        animation-delay: -12s;
    }

    .article_card:nth-child(4) {
        transform: translate(-50%, -50%) rotateY(108deg) translateZ(800px);
        animation-delay: -18s;
    }

    .article_card:nth-child(5) {
        transform: translate(-50%, -50%) rotateY(144deg) translateZ(800px);
        animation-delay: -24s;
    }

    .article_card:nth-child(6) {
        transform: translate(-50%, -50%) rotateY(180deg) translateZ(800px);
        animation-delay: -30s;
    }

    .article_card:nth-child(7) {
        transform: translate(-50%, -50%) rotateY(216deg) translateZ(800px);
        animation-delay: -36s;
    }

    .article_card:nth-child(8) {
        transform: translate(-50%, -50%) rotateY(252deg) translateZ(800px);
        animation-delay: -42s;
    }

    .article_card:nth-child(9) {
        transform: translate(-50%, -50%) rotateY(288deg) translateZ(800px);
        animation-delay: -48s;
    }

    .article_card:nth-child(10) {
        transform: translate(-50%, -50%) rotateY(324deg) translateZ(800px);
        animation-delay: -54s;
    }

    /* .article_card:hover {
        transform: translateY(-0.6em) rotate(-2deg);
        box-shadow: 0.8em 0.8em 0 0.1em var(--accent-red);
    } */

    .card_header {
        display: flex;
        align-items: center;
        margin-bottom: 0.6em;
        height: 3.5em;
        flex-shrink: 0;
    }

    .card_avatar {
        width: 2.5em;
        height: 2.5em;
        border-radius: 50%;
        background: linear-gradient(45deg, var(--accent-blue), #6ba9e4);
        border: var(--border-stroke) solid var(--ink-black);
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
        margin-left: 0.8em;
        text-transform: uppercase;
    }

    .card_title {
        margin: 0;
        font-size: 1.2rem;
        font-weight: 300;
        color: var(--ink-black);
        background-color: var(--primary-yellow);
        padding: 0.3em 0.5em;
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
        display: flex;
        flex-direction: column;
        min-height: 0;
    }

    .card_image_container {
        width: calc(100% - 0.4em);
        margin: 0.2em;
        /* height: 14em; */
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
        position: relative;
        flex-shrink: 0;
        cursor: pointer;
    }

    .card_image {
        width: 100%;
        height: 100%;
        object-fit: contain;
        object-position: center;
        transition: transform 0.3s ease, opacity 0.3s ease;
        border-radius: 0.1em;
    }

    .card_image_container:hover {
        transform: skewX(-3deg) scale(1.02);
        box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
    }

    .card_image_container:active {
        transform: skewX(-3deg) scale(0.98);
    }

    .card_image_container:focus {
        outline: 2px solid #007bff;
        outline-offset: 2px;
    }

    .card_image:hover{
        transform: scale(1.05);
        opacity: 0.9;
    }

    .card_caption {
        position: relative;
        margin: 0.8em 0;
        padding: 0.8em 0.8em;
        background-color: var(--paper-white);
        border: var(--border-stroke) solid var(--ink-black);
        border-radius: 0.5em;
        font-size: 0.9rem;
        line-height: 1.3;
        letter-spacing: 0.5px;
        font-weight: 400;
        color: var(--ink-black);
        flex-grow: 1;
        overflow: hidden;
        display: -webkit-box;
        -webkit-line-clamp: 4;
        line-clamp: 4;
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

    .card_tags_section {
        display: flex;
        justify-content: center;
        align-items: center;
        margin-top: auto;
        padding-top: 0.6em;
        flex-shrink: 0;
        min-height: 3em;
    }

    .card_tags_section :global(.tag-list) {
        margin-top: 0;
        justify-content: center;
    }

    .button_container {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 4rem;
        margin-top: 300px;
        margin-bottom: 20px;
    }

    .view_all_button {
        cursor: pointer;
        width: 184px;
        height: 48px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 1rem;
        font-size: 1.125rem;
        font-weight: 800;
        color: white;
        background: var(--login-button-purple);
        border: 2px solid #4836bb;
        border-radius: 0.75rem;
        box-shadow: 0 8px 0 #4836bb;
        transform: skew(-10deg);
        transition: all 0.1s ease;
        filter: drop-shadow(0 15px 20px #654dff63);
    }

    .view_all_button:active {
        letter-spacing: 0px;
        transform: skew(-10deg) translateY(8px);
        box-shadow: 0 0 0 #654dff63;
    }

    .refresh_button {
        cursor: pointer;
        width: 184px;
        height: 48px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
        font-size: 1.125rem;
        font-weight: 800;
        color: white;
        background: var(--signup-button-red);
        border: 2px solid #bb4848;
        border-radius: 0.75rem;
        box-shadow: 0 8px 0 #bb4848;
        transform: skew(-10deg);
        transition: all 0.1s ease;
        filter: drop-shadow(0 15px 20px #ff6b6b63);
    }

    .refresh_button:active {
        letter-spacing: 0px;
        transform: skew(-10deg) translateY(8px);
        box-shadow: 0 0 0 #654dff63;
    }

    .loading-container {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        height: 400px;
        gap: 1rem;
    }

    .loading-spinner {
        width: 40px;
        height: 40px;
        border: 4px solid var(--accent-blue);
        border-top: 4px solid var(--primary-yellow);
        border-radius: 50%;
        animation: spin 1s linear infinite;
    }

    @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
    }

    .error-container {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        height: 400px;
        gap: 1rem;
    }

    .error-message {
        color: var(--accent-red);
        font-size: 1.1rem;
        text-align: center;
        margin: 0;
    }

    .retry-button {
        cursor: pointer;
        padding: 0.8rem 1.5rem;
        font-size: 1rem;
        font-weight: 600;
        color: white;
        background: var(--accent-red);
        border: 2px solid #bb4848;
        border-radius: 0.5rem;
        transition: all 0.2s ease;
    }

    .retry-button:hover {
        background: #bb4848;
        transform: translateY(-2px);
    }

    .retry-button:active {
        transform: translateY(0);
    }

    @media (max-width: 1024px) {
        .card_3d {
            width: 350px;
            height: 180px;
        }

        .article_card {
            max-width: 300px;
            height: 550px;
        }

        .button_container {
            gap: 3rem;
            margin-top: 250px;
        }
    }

    @media (max-width: 768px) {
        .wrapper {
            padding-top: 70px;
        }

        .card_3d {
            width: 280px;
            height: 150px;
            transform: perspective(600px) translateZ(-700px);
        }

        .article_card {
            width: 18em;
            max-width: 280px;
            height: 500px;
            padding: 0.8em;
        }

        .article_card:nth-child(1),
        .article_card:nth-child(2),
        .article_card:nth-child(3),
        .article_card:nth-child(4),
        .article_card:nth-child(5),
        .article_card:nth-child(6),
        .article_card:nth-child(7),
        .article_card:nth-child(8),
        .article_card:nth-child(9),
        .article_card:nth-child(10) {
            transform-origin: center center;
        }

        .article_card:nth-child(1) {
            transform: translate(-50%, -50%) rotateY(0deg) translateZ(600px);
        }

        .article_card:nth-child(2) {
            transform: translate(-50%, -50%) rotateY(36deg) translateZ(600px);
        }

        .article_card:nth-child(3) {
            transform: translate(-50%, -50%) rotateY(72deg) translateZ(600px);
        }

        .article_card:nth-child(4) {
            transform: translate(-50%, -50%) rotateY(108deg) translateZ(600px);
        }

        .article_card:nth-child(5) {
            transform: translate(-50%, -50%) rotateY(144deg) translateZ(600px);
        }

        .article_card:nth-child(6) {
            transform: translate(-50%, -50%) rotateY(180deg) translateZ(600px);
        }

        .article_card:nth-child(7) {
            transform: translate(-50%, -50%) rotateY(216deg) translateZ(600px);
        }

        .article_card:nth-child(8) {
            transform: translate(-50%, -50%) rotateY(252deg) translateZ(600px);
        }

        .article_card:nth-child(9) {
            transform: translate(-50%, -50%) rotateY(288deg) translateZ(600px);
        }

        .article_card:nth-child(10) {
            transform: translate(-50%, -50%) rotateY(324deg) translateZ(600px);
        }

        .card_header {
            height: 3em;
            margin-bottom: 0.5em;
        }

        .card_avatar {
            width: 2.2em;
            height: 2.2em;
        }

        .card_title {
            font-size: 1rem;
        }

        .card_username {
            font-size: 0.75em;
        }

        .card_caption {
            font-size: 0.85rem;
            -webkit-line-clamp: 3;
            line-clamp: 3;
        }

        .button_container {
            flex-direction: column;
            gap: 1.5rem;
            margin-top: 200px;
        }

        .view_all_button,
        .refresh_button {
            width: 200px;
            height: 50px;
            font-size: 1.1rem;
        }
    }

    @media (max-width: 480px) {
        .article_container {
            margin-top: 10px;
        }

        .card_3d {
            width: 220px;
            height: 120px;
            transform: perspective(500px) translateZ(-500px);
        }

        .article_card {
            width: 16em;
            max-width: 240px;
            height: 450px;
            padding: 0.7em;
        }

        .article_card:nth-child(1) {
            transform: translate(-50%, -50%) rotateY(0deg) translateZ(450px);
        }

        .article_card:nth-child(2) {
            transform: translate(-50%, -50%) rotateY(36deg) translateZ(450px);
        }

        .article_card:nth-child(3) {
            transform: translate(-50%, -50%) rotateY(72deg) translateZ(450px);
        }

        .article_card:nth-child(4) {
            transform: translate(-50%, -50%) rotateY(108deg) translateZ(450px);
        }

        .article_card:nth-child(5) {
            transform: translate(-50%, -50%) rotateY(144deg) translateZ(450px);
        }

        .article_card:nth-child(6) {
            transform: translate(-50%, -50%) rotateY(180deg) translateZ(450px);
        }

        .article_card:nth-child(7) {
            transform: translate(-50%, -50%) rotateY(216deg) translateZ(450px);
        }

        .article_card:nth-child(8) {
            transform: translate(-50%, -50%) rotateY(252deg) translateZ(450px);
        }

        .article_card:nth-child(9) {
            transform: translate(-50%, -50%) rotateY(288deg) translateZ(450px);
        }

        .article_card:nth-child(10) {
            transform: translate(-50%, -50%) rotateY(324deg) translateZ(450px);
        }

        .card_header {
            height: 2.5em;
            margin-bottom: 0.4em;
        }

        .card_avatar {
            width: 2em;
            height: 2em;
        }

        .card_title {
            font-size: 0.9rem;
            padding: 0.2em 0.4em;
        }

        .card_username {
            font-size: 0.7em;
        }

        .card_caption {
            font-size: 0.8rem;
            padding: 0.7em;
            -webkit-line-clamp: 2;
            line-clamp: 2;
        }

        .button_container {
            gap: 1.2rem;
            margin-top: 150px;
            margin-bottom: 15px;
        }

        .view_all_button,
        .refresh_button {
            width: 160px;
            height: 45px;
            font-size: 1rem;
            box-shadow: 0 6px 0 #4836bb;
        }

        .refresh_button {
            box-shadow: 0 6px 0 #bb4848;
        }

        .view_all_button:active {
            transform: skew(-10deg) translateY(6px);
        }

        .refresh_button:active {
            transform: skew(-10deg) translateY(6px);
        }
    }
</style>