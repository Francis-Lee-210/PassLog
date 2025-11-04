import urls from '$lib/js/api-urls.js';

import { makeClient } from '$lib/js/http.js';

// 计算用户文章的总点赞数和评论数
function calculateUserInteractions(articles) {
  let totalLikes = 0;
  let totalComments = 0;
  
  if (Array.isArray(articles)) {
    articles.forEach(article => {
      // 累加点赞数，支持多种字段名
      totalLikes += Number(article.likes_count || article.likes || 0);
      // 累加评论数，支持多种字段名
      totalComments += Number(article.comments_count || article.comments || 0);
    });
  }
  
  return {
    total_likes: totalLikes,
    total_comments: totalComments
  };
}

export async function load({ params, fetch }) {
	const userId = params.id;
	const http = makeClient(fetch);
	
	try {
		// 获取用户基本信息
		const userData = await http.get(urls.users.getUserById(userId));
		
		// 获取用户发布的文章，设置较大的limit值以确保获取所有文章
		const articlesData = await http.get(urls.articles.list({ my: false, limit: 100 }) + `&author_id=${userId}`);
		
		// 计算用户文章的总点赞数和评论数作为备用
		const calculatedInteractions = calculateUserInteractions(articlesData);
		
		// 获取用户的互动数据（如果API支持）
		let interactionsData = null;
		try {
			interactionsData = await http.get(urls.users.getUserInteractions(userId));
			// 合并API返回的数据和计算的数据，确保有值
			interactionsData = {
				...calculatedInteractions,
				...interactionsData
			};
		} catch (err) {
			console.log('Failed to fetch user interactions, using calculated values');
			// 使用计算的值作为备选
			interactionsData = calculatedInteractions;
		}
		
		return {
			user: userData,
			articles: articlesData,
			interactions: interactionsData,
			currentUserId: null
		};
	} catch (error) {
		console.error('Error loading user profile:', error);
		return {
			error: error.message,
			userId
		};
	}
}