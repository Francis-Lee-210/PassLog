import urls from '$lib/js/api-urls.js';

import { makeClient } from '$lib/js/http.js';

export async function load({ params, fetch }) {
	const userId = params.id;
	const http = makeClient(fetch);
	
	try {
		// 获取用户基本信息
		const userData = await http.get(urls.users.getUserById(userId));
		
		// 获取用户发布的文章，设置较大的limit值以确保获取所有文章
		const articlesData = await http.get(urls.articles.list({ my: false, limit: 100 }) + `&author_id=${userId}`);
		
		// 获取用户的互动数据（如果需要的话）
		let interactionsData = null;
		try {
			interactionsData = await http.get(urls.users.getUserInteractions(userId));
		} catch (err) {
			console.log('Failed to fetch user interactions, continuing without it');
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