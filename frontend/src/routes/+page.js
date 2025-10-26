import { PUBLIC_API_BASE_URL } from "$env/static/public";
// http://localhost:3000/api/articles
const ARTICLES_URL = `${PUBLIC_API_BASE_URL}/articles`;

/**
 * TODO Load your own data in the homepage here.
 *
 * You may need other *.js files with other load functions too.
 */

/**
 * 首页加载数据
 * 用fetch 调用API
 */
export async function load({ fetch }) {
  try {
    const articlesResponse = await fetch(ARTICLES_URL, { credentials: "include" });
    const articles = await articlesResponse.json();
    return { articles };
  } catch (error) {
    console.error("Error loading homepage data:", error);
    return { articles: [] };
  }
}
