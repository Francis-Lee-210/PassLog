import { PUBLIC_API_BASE_URL } from "$env/static/public";
// http://localhost:3000/api/articles
const ARTICLES_URL = `${PUBLIC_API_BASE_URL}/articles`;
import { makeClient } from "$lib/js/http.js";
import urls from "$lib/js/api-urls.js";

const MESSAGES_URL = `${PUBLIC_API_BASE_URL}/messages`;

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
    const contentType = articlesResponse.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      articles = await articlesResponse.json();
    } else {
      console.log("文章API返回非JSON响应");
      articles = [];
    }
  } catch (error) {
    console.error("获取文章失败:", error);
    articles = [];
  }
  // 获取消息列表
  let messages = [];
  try {
    const response = await fetch(MESSAGES_URL, { credentials: "include" });
    // 检查响应是否为JSON类型
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      messages = await response.json();
    } else {
      console.log('消息API返回非JSON响应');
      messages = [];
    }
  } catch (error) {
    console.error('获取消息失败:', error);
    messages = [];
  }
  
  // 获取当前用户信息
  let user = null;
  try {
    user = await http.get(urls.users.currentUser);
  } catch (error) {
    // 未登录时会返回401错误，这是正常的，不需要显示错误
    console.log('用户未登录或获取用户信息失败');
  }
  
  return { 
    messages,
    user,
    articles
  };
}
