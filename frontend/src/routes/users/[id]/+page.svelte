<script>
export let data;
import { PUBLIC_API_BASE_URL } from '$env/static/public';
import ArticleCard from '$lib/components/others/ArticleCard.svelte';

// 格式化日期函数
function formatDate(dateString) {
	const date = new Date(dateString);
	return date.toLocaleDateString();
}

// 统一头像URL处理
function avatarUrl(url) {
  const BASE = (PUBLIC_API_BASE_URL || "http://localhost:3000/api").replace("/api", "");
  if (!url) return "/default-avatar.svg"; // 默认头像SVG文件
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${BASE}${url.startsWith("/") ? "" : "/"}${url}`;
}

const { user, articles, interactions, error, currentUserId } = data;
	
	// 如果加载出错
	if (error) {
		console.error('Failed to load user profile:', error);
	}
</script>

<div class="user-profile-page">
	{#if error}
		<div class="error-container">
			<h2>Failed to load user profile</h2>
			<p>{error}</p>
		</div>
	{:else if !user}
		<div class="loading">
			<p>Loading...</p>
		</div>
	{:else}
		<!-- 用户基本信息区域 -->
		<section class="profile-header">
			<div class="avatar-container">
				<img src={avatarUrl(user.avatar_url)} alt="{user.username}" class="avatar" />
			</div>
			<div class="profile-info">
				<h1>{user.username}</h1>
				{#if user.real_name}
					<p class="real-name">Real Name: {user.real_name}</p>
				{/if}
				{#if user.birthday}
					<p class="birthday">Birthday: {formatDate(user.birthday)}</p>
				{/if}
				{#if user.bio}
					<p class="bio">Bio: {user.bio}</p>
				{:else}
					<p class="bio">No bio available</p>
				{/if}
				
				<!-- 用户统计信息 -->
				<div class="stats">
					<div class="stat-item">
						<span class="stat-value">{articles?.length || 0}</span>
						<span class="stat-label">Articles</span>
					</div>
					{#if interactions}
						<div class="stat-item">
							<span class="stat-value">{interactions.total_likes || 0}</span>
							<span class="stat-label">Likes Received</span>
						</div>
						<div class="stat-item">
							<span class="stat-value">{interactions.total_comments || 0}</span>
							<span class="stat-label">Comments Received</span>
						</div>
					{/if}
				</div>
			</div>
		</section>
		
		<!-- 用户文章列表 -->
		<section class="user-articles">
			<h2>{user.username}'s Articles</h2>
			{#if articles && articles.length > 0}
				<div class="article-list">
					{#each articles as article}
						<ArticleCard article={{
							id: article.id || article.article_id,
							title: article.title,
							content: article.content,
							created_at: article.created_at,
							likes_count: article.likes_count || article.likes || 0,
							comments_count: article.comments_count || article.comments || 0,
							favorites_count: article.favorites_count || article.favorites || 0,
							username: article.username || user.username,
							user_id: article.user_id || user.id,
							avatar_url: article.avatar_url || user.avatar_url
						}} />
					{/each}
				</div>
			{:else}
				<p class="no-articles">No articles published yet</p>
			{/if}
		</section>
	{/if}
</div>

<style>
	.user-profile-page {
		max-width: 1200px;
		margin: 0 auto;
		padding: 2rem;
	}
	
	.error-container,
	.loading {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: 50vh;
		text-align: center;
	}
	
	.profile-header {
		background: #fff;
		border-radius: 8px;
		box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
		padding: 2rem;
		margin-bottom: 2rem;
		display: flex;
		align-items: flex-start;
		gap: 2rem;
	}
	
	.avatar-container {
		flex-shrink: 0;
	}
	
	.avatar {
		width: 120px;
		height: 120px;
		border-radius: 50%;
		object-fit: cover;
		border: 3px solid #e2e8f0;
	}
	
	.profile-info {
		flex: 1;
	}
	
	.profile-info h1 {
		margin: 0 0 0.5rem 0;
		font-size: 1.875rem;
		font-weight: 600;
	}
	
	.bio {
		color: #4b5563;
		line-height: 1.6;
		margin-bottom: 1rem;
	}
	
	.join-date {
		color: #6b7280;
		font-size: 0.875rem;
		margin-bottom: 1.5rem;
	}
	
	.stats {
		display: flex;
		gap: 2rem;
	}
	
	.stat-item {
		display: flex;
		flex-direction: column;
		align-items: center;
	}
	
	.stat-value {
		font-size: 1.5rem;
		font-weight: 600;
		color: #1f2937;
	}
	
	.stat-label {
		color: #6b7280;
		font-size: 0.875rem;
	}
	
	.user-articles {
		background: #fff;
		border-radius: 8px;
		box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
		padding: 2rem;
	}
	
	.user-articles h2 {
		margin: 0 0 1.5rem 0;
		font-size: 1.5rem;
		font-weight: 600;
	}
	
	.article-list {
		display: grid;
		gap: 1.5rem;
	}
	
	/* ArticleCard组件已处理样式 */
	
	.no-articles {
		text-align: center;
		color: #6b7280;
		padding: 3rem 0;
	}
	
	@media (max-width: 768px) {
		.profile-header {
			flex-direction: column;
			align-items: center;
			text-align: center;
		}
		
		.stats {
			justify-content: center;
		}
	}
</style>