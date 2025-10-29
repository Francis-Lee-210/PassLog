import { PUBLIC_API_BASE_URL } from "$env/static/public";
// http://localhost:3000/api/articles
const ARTICLES_URL = `${PUBLIC_API_BASE_URL}/articles`;
import { makeClient } from "$lib/js/http.js";
import urls from "$lib/js/api-urls.js";


/**
 * 加载首页数据，包括消息和当前登录用户信息
 */

/**
 * 首页加载数据
 * 用fetch 调用API
 */
export async function load({ fetch }) {
  const http = makeClient(fetch);
  // 获取文章列表
  let articles = [];
  try {
    const articlesResponse = await fetch(ARTICLES_URL, { credentials: "include" });
    if (!articlesResponse.ok) {
      console.error("文章API返回错误状态:", articlesResponse.status);
      return { user, articles: [] };
    }
    const contentType = articlesResponse.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      const responseData = await articlesResponse.json();
      // 处理API响应格式，从responseData.articles中提取文章数据
      articles = Array.isArray(responseData.articles) ? responseData.articles : [];
    } else {
      console.log("文章API返回非JSON响应");
      articles = [];
    }
  } catch (error) {
    console.error("获取文章失败:", error);
    articles = [];
  }
  
  // 获取当前用户信息
  let user = null;
  try {
    const userResponse = await http.get(urls.users.currentUser);
    // 处理API响应格式，从响应中提取用户数据
    user = userResponse.user || null;
  } catch (error) {
    // 未登录时会返回401错误，这是正常的，不需要显示错误
    console.log('用户未登录或获取用户信息失败');
  }
  
  return { 
    user,
    articles
  };
}
