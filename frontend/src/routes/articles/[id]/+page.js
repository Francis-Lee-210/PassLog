
import { PUBLIC_API_BASE_URL } from "$env/static/public";

/**
 * TODO Load your own data in the article page here.
 *
 * You may need other *.js files with other load functions too.
 * 加载单个文章数据
 */
export async function load({ params, fetch }) {
  const articleId = params.id;
  try {
    const [articleRes, commentsRes] = await Promise.all([
    fetch(`${PUBLIC_API_BASE_URL}/articles/${articleId}`, { credentials: "include" }),
    fetch(`${PUBLIC_API_BASE_URL}/comments/${articleId}`, { credentials: "include" })
  ]);
    if (articleRes.ok) {
      const articleResponse = await articleRes.json();
      const article = articleResponse.code === "SUCCESS" ? articleResponse.article : articleResponse;
      
      let comments = [];
      if (commentsRes.ok) {
        const commentsResponse = await commentsRes.json();
        comments = commentsResponse.code === "SUCCESS" && commentsResponse.comments ? commentsResponse.comments : [];
      }
      return { article, comments };
    } else {
      return { article: null, comments: [] };
    }
  } catch (error) {
    console.error("Error loading article:", error);
    return { article: null };
  }
}

