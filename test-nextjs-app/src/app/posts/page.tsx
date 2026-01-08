'use client';

import { useEffect, useState } from 'react';

interface Post {
  id: number;
  title: string;
  content: string;
  author: string;
  createdAt: string;
}

export default function PostsPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/posts')
      .then(res => res.json())
      .then(data => {
        setPosts(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch posts:', err);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <div className="p-8">로딩 중...</div>;
  }

  return (
    <main className="p-8">
      <h1 className="text-3xl font-bold mb-6">게시물 목록</h1>

      {posts.length === 0 ? (
        <p>게시물이 없습니다.</p>
      ) : (
        <div className="space-y-4">
          {posts.map(post => (
            <div key={post.id} className="border p-4 rounded-lg">
              <h2 className="text-xl font-semibold">{post.title}</h2>
              <p className="text-gray-600 mt-2">{post.content}</p>
              <p className="text-sm text-gray-500 mt-2">작성자: {post.author}</p>
            </div>
          ))}
        </div>
      )}

      <a href="/" className="mt-8 inline-block text-blue-600 hover:underline">
        홈으로 돌아가기
      </a>
    </main>
  );
}
