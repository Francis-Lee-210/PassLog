import { PUBLIC_API_BASE_URL } from "$env/static/public";
import { makeClient } from "$lib/js/http.js";
import urls from "$lib/js/api-urls.js";

const MESSAGES_URL = `${PUBLIC_API_BASE_URL}/messages`;

/**
 * 加载首页数据，包括消息和当前登录用户信息
 */
export async function load({ fetch }) {

  const http = makeClient(fetch);
  
  // 获取当前用户信息
  let user = null;
  try {
    user = await http.get(urls.users.currentUser);
  } catch (error) {
    // 未登录时会返回401错误，这是正常的，不需要显示错误
    console.log('User not logged in or failed to get user info');
  }
  
  return { 
    user
  };
}