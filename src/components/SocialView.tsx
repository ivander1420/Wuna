import React, {useEffect, useState} from 'react';
import {Heart, Repeat2, Bookmark, MessageSquare, Pin, Trash2, Flag, Send} from 'lucide-react';
import {type SocialPost, type UserProfile} from '../types/wuna.ts';
import {authFetch} from '../lib/firebase.ts';

interface SocialViewProps {
  profile: UserProfile | null;
  onRequireAuth: () => void;
  onNotify: (msg: string) => void;
  onStartChat: (memberId: number) => void;
}

const FEED_TABS = [
  {key: 'for_you', label: 'For You'},
  {key: 'following', label: 'Following'},
  {key: 'latest', label: 'Latest'},
  {key: 'cultural', label: 'Budaya'},
  {key: 'discussions', label: 'Diskusi'},
  {key: 'questions', label: 'Pertanyaan'},
];

interface MemberItem {
  id: number;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  isPrivate: boolean;
  isFollowing: boolean;
  isPending: boolean;
  isSelf: boolean;
}

export const SocialView: React.FC<SocialViewProps> = ({
  profile,
  onRequireAuth,
  onNotify,
  onStartChat,
}) => {
  const [tab, setTab] = useState('for_you');
  const [tagFilter, setTagFilter] = useState('');
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [trending, setTrending] = useState<Array<{name: string; count: number}>>([]);
  const [members, setMembers] = useState<MemberItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [content, setContent] = useState('');
  const [postType, setPostType] = useState<'post' | 'cultural' | 'question' | 'discussion'>('cultural');
  const [visibility, setVisibility] = useState<'public' | 'followers' | 'private'>('public');
  const [posting, setPosting] = useState(false);

  const [replyOpenId, setReplyOpenId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState('');

  const loadFeed = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({tab});
      if (tagFilter) params.set('tag', tagFilter);
      const res = await (profile
        ? authFetch(`/api/social/feed?${params.toString()}`)
        : fetch(`/api/social/feed?${params.toString()}`));
      const data = await res.json();
      setPosts(data.posts || []);
      setTrending(data.trending || []);
    } finally {
      setLoading(false);
    }
  };

  const loadMembers = async () => {
    const res = await (profile ? authFetch('/api/social/members') : fetch('/api/social/members'));
    const data = await res.json();
    setMembers(data.members || []);
  };

  useEffect(() => {
    loadFeed();
    loadMembers();
  }, [tab, tagFilter, profile?.id]);

  const handlePublish = async (e: React.FormEvent, asDraft = false) => {
    e.preventDefault();
    if (!profile) {
      onRequireAuth();
      return;
    }
    if (!content.trim()) return;
    setPosting(true);
    try {
      const res = await authFetch('/api/social/posts', {
        method: 'POST',
        body: JSON.stringify({content, postType, visibility, isDraft: asDraft}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirim posting.');
      setContent('');
      onNotify(asDraft ? 'Tersimpan sebagai draf.' : 'Posting berhasil diterbitkan.');
      if (!asDraft) loadFeed();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengirim posting.');
    } finally {
      setPosting(false);
    }
  };

  const interact = async (postId: number, type: 'like' | 'repost' | 'bookmark') => {
    if (!profile) {
      onRequireAuth();
      return;
    }
    const res = await authFetch(`/api/social/posts/${postId}/interact`, {
      method: 'POST',
      body: JSON.stringify({type}),
    });
    if (res.ok) loadFeed();
  };

  const sendReply = async (postId: number) => {
    if (!profile) {
      onRequireAuth();
      return;
    }
    if (!replyText.trim()) return;
    const res = await authFetch(`/api/social/posts/${postId}/reply`, {
      method: 'POST',
      body: JSON.stringify({content: replyText}),
    });
    if (res.ok) {
      setReplyText('');
      setReplyOpenId(null);
      loadFeed();
    }
  };

  const togglePin = async (postId: number) => {
    const res = await authFetch(`/api/social/posts/${postId}/pin`, {method: 'POST'});
    if (res.ok) loadFeed();
  };

  const deletePost = async (postId: number) => {
    const res = await authFetch(`/api/social/posts/${postId}`, {method: 'DELETE'});
    if (res.ok) {
      onNotify('Posting dihapus.');
      loadFeed();
    }
  };

  const reportPost = async (postId: number) => {
    if (!profile) {
      onRequireAuth();
      return;
    }
    const res = await authFetch('/api/social/reports', {
      method: 'POST',
      body: JSON.stringify({targetType: 'post', targetId: postId, reason: 'Perlu pemeriksaan moderasi'}),
    });
    if (res.ok) onNotify('Laporan dikirim ke moderator WUNA.');
  };

  const toggleFollow = async (targetId: number) => {
    if (!profile) {
      onRequireAuth();
      return;
    }
    const res = await authFetch(`/api/social/follow/${targetId}`, {method: 'POST'});
    if (res.ok) {
      loadMembers();
      loadFeed();
    }
  };

  return (
    <div className="space-y-6 pb-16">
      <header className="space-y-1">
        <h1 className="text-3xl sm:text-4xl font-medium text-[#242923] dark:text-[#F1E9DC]">
          WUNA Social
        </h1>
        <p className="text-sm text-[#525C54] dark:text-[#C5CFC7]">
          Ruang berbagi cerita budaya, pertanyaan sejarah, dan diskusi komunitas Muna.
        </p>
      </header>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-5">
          {/* Composer */}
          <form
            onSubmit={(e) => handlePublish(e, false)}
            className="p-5 rounded-2xl bg-white dark:bg-[#202520] border border-[#263D32]/10 dark:border-[#D9E2D8]/10 space-y-3"
          >
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={3}
              placeholder={
                profile
                  ? 'Bagikan cerita budaya, dokumentasi desa, atau gunakan #hashtag...'
                  : 'Masuk untuk menulis kiriman dan berdiskusi bersama komunitas WUNA.'
              }
              className="w-full bg-transparent text-sm resize-none focus:outline-none placeholder:text-[#525C54]/70"
            />
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#263D32]/10 dark:border-[#D9E2D8]/10">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  value={postType}
                  onChange={(e) => setPostType(e.target.value as typeof postType)}
                  className="px-3 py-1.5 rounded-lg bg-[#EFEAE0] dark:bg-[#293029]"
                >
                  <option value="cultural">Budaya</option>
                  <option value="discussion">Diskusi</option>
                  <option value="question">Pertanyaan</option>
                  <option value="post">Umum</option>
                </select>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as typeof visibility)}
                  className="px-3 py-1.5 rounded-lg bg-[#EFEAE0] dark:bg-[#293029]"
                >
                  <option value="public">Publik</option>
                  <option value="followers">Pengikut</option>
                  <option value="private">Privat</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => handlePublish(e, true)}
                  className="px-3.5 py-2 rounded-full text-xs text-[#525C54] dark:text-[#C5CFC7] hover:bg-[#EFEAE0] dark:hover:bg-[#293029] cursor-pointer"
                >
                  Draft
                </button>
                <button
                  type="submit"
                  disabled={posting}
                  className="px-5 py-2 rounded-full bg-[#263D32] dark:bg-[#F1E9DC] text-[#F1E9DC] dark:text-[#242923] text-xs font-medium cursor-pointer min-h-[40px]"
                >
                  {posting ? 'Mengirim...' : 'Terbitkan'}
                </button>
              </div>
            </div>
          </form>

          {/* Feed tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {FEED_TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => {
                  setTab(t.key);
                  setTagFilter('');
                }}
                className={`px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                  tab === t.key && !tagFilter
                    ? 'bg-[#263D32] text-[#F1E9DC] dark:bg-[#F1E9DC] dark:text-[#242923]'
                    : 'bg-[#EFEAE0] dark:bg-[#202520] text-[#525C54] dark:text-[#C5CFC7]'
                }`}
              >
                {t.label}
              </button>
            ))}
            {tagFilter && (
              <button
                onClick={() => setTagFilter('')}
                className="px-3 py-2 rounded-full text-xs bg-[#B69A72] text-[#242923] cursor-pointer"
              >
                #{tagFilter} ×
              </button>
            )}
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2].map((i) => <div key={i} className="h-32 rounded-2xl bg-[#EFEAE0] dark:bg-[#293029] animate-pulse" />)}
            </div>
          ) : posts.length === 0 ? (
            <div className="py-12 text-center rounded-2xl border border-dashed border-[#263D32]/20 dark:border-[#D9E2D8]/20 text-sm text-[#525C54] dark:text-[#B8C2B8]">
              Belum ada kiriman pada kanal ini. Jadilah yang pertama berbagi cerita budaya Muna.
            </div>
          ) : (
            <div className="space-y-4">
              {posts.map((post) => (
                <article
                  key={post.id}
                  className="p-5 rounded-2xl bg-white dark:bg-[#202520] border border-[#263D32]/10 dark:border-[#D9E2D8]/10 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#263D32] text-[#F1E9DC] flex items-center justify-center font-serif-editorial text-sm overflow-hidden shrink-0">
                        {post.author.avatarUrl ? (
                          <img src={post.author.avatarUrl} alt={post.author.displayName} className="w-full h-full object-cover" />
                        ) : (
                          post.author.displayName.slice(0, 1).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">
                          {post.author.displayName}
                          {post.isPinned && <span className="ml-2 text-[11px] text-[#B69A72]">Disematkan</span>}
                        </div>
                        <div className="text-xs text-[#525C54] dark:text-[#B8C2B8]">
                          @{post.author.username} · {post.postType} ·{' '}
                          {new Date(post.createdAt).toLocaleDateString('id-ID')}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {profile?.id === post.authorId && (
                        <>
                          <button
                            onClick={() => togglePin(post.id)}
                            className="p-2 rounded-full hover:bg-[#EFEAE0] dark:hover:bg-[#293029] cursor-pointer"
                            title="Sematkan"
                          >
                            <Pin className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deletePost(post.id)}
                            className="p-2 rounded-full hover:bg-[#EFEAE0] dark:hover:bg-[#293029] cursor-pointer"
                            title="Hapus"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      {profile && profile.id !== post.authorId && (
                        <button
                          onClick={() => reportPost(post.id)}
                          className="p-2 rounded-full hover:bg-[#EFEAE0] dark:hover:bg-[#293029] cursor-pointer"
                          title="Laporkan"
                        >
                          <Flag className="w-4 h-4 text-[#525C54]" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed whitespace-pre-line">{post.content}</p>

                  {post.hashtags?.length > 0 && (
                    <div className="flex flex-wrap gap-2 text-xs text-[#263D32] dark:text-[#A9CEB6]">
                      {post.hashtags.map((h) => (
                        <button key={h} onClick={() => setTagFilter(h)} className="hover:underline cursor-pointer">
                          #{h}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-5 pt-2 border-t border-[#263D32]/8 dark:border-[#D9E2D8]/8 text-xs text-[#525C54] dark:text-[#B8C2B8]">
                    <button onClick={() => interact(post.id, 'like')} className={`inline-flex items-center gap-1.5 cursor-pointer min-h-[36px] ${post.stats.liked ? 'text-[#7A422B] dark:text-[#E2A98E] font-medium' : ''}`}>
                      <Heart className="w-4 h-4" />
                      <span className="font-mono-tabular">{post.stats.likes}</span>
                    </button>
                    <button onClick={() => setReplyOpenId(replyOpenId === post.id ? null : post.id)} className="inline-flex items-center gap-1.5 cursor-pointer min-h-[36px]">
                      <MessageSquare className="w-4 h-4" />
                      <span className="font-mono-tabular">{post.replies.length}</span>
                    </button>
                    <button onClick={() => interact(post.id, 'repost')} className={`inline-flex items-center gap-1.5 cursor-pointer min-h-[36px] ${post.stats.reposted ? 'text-[#263D32] dark:text-[#A9CEB6] font-medium' : ''}`}>
                      <Repeat2 className="w-4 h-4" />
                      <span className="font-mono-tabular">{post.stats.reposts}</span>
                    </button>
                    <button onClick={() => interact(post.id, 'bookmark')} className={`inline-flex items-center gap-1.5 cursor-pointer min-h-[36px] ml-auto ${post.stats.bookmarked ? 'text-[#B69A72]' : ''}`}>
                      <Bookmark className="w-4 h-4" />
                    </button>
                  </div>

                  {post.replies.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-[#263D32]/8 dark:border-[#D9E2D8]/8">
                      {post.replies.map((r) => (
                        <div key={r.id} className="text-xs bg-[#F7F3EC] dark:bg-[#293029] p-3 rounded-xl">
                          <span className="font-medium">{r.author.displayName}</span>{' '}
                          <span className="text-[#525C54] dark:text-[#B8C2B8]">@{r.author.username}</span>
                          <p className="mt-1">{r.content}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {replyOpenId === post.id && (
                    <div className="flex items-center gap-2 pt-2">
                      <input
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Tulis balasan..."
                        className="flex-1 px-3.5 py-2 rounded-full bg-[#EFEAE0] dark:bg-[#293029] text-xs focus:outline-none min-h-[40px]"
                      />
                      <button
                        onClick={() => sendReply(post.id)}
                        className="p-2.5 rounded-full bg-[#263D32] text-[#F1E9DC] cursor-pointer"
                        aria-label="Kirim balasan"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Right rail: real trending hashtags & community members */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="p-5 rounded-2xl bg-white dark:bg-[#202520] border border-[#263D32]/10 dark:border-[#D9E2D8]/10 space-y-3">
            <h2 className="text-base font-medium">Topik Aktif</h2>
            {trending.length === 0 ? (
              <p className="text-xs text-[#525C54] dark:text-[#B8C2B8]">
                Trending dihitung otomatis dari hashtag pada posting nyata komunitas.
              </p>
            ) : (
              <ul className="space-y-2 text-sm">
                {trending.map((t) => (
                  <li key={t.name} className="flex items-center justify-between">
                    <button onClick={() => setTagFilter(t.name)} className="font-medium hover:underline cursor-pointer">
                      #{t.name}
                    </button>
                    <span className="font-mono-tabular text-xs text-[#525C54] dark:text-[#B8C2B8]">
                      {t.count} pos
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-[#202520] border border-[#263D32]/10 dark:border-[#D9E2D8]/10 space-y-3">
            <h2 className="text-base font-medium">Anggota Komunitas</h2>
            {members.length === 0 ? (
              <p className="text-xs text-[#525C54] dark:text-[#B8C2B8]">
                Anggota akan tampil setelah bergabung menggunakan akun Google.
              </p>
            ) : (
              <ul className="space-y-3">
                {members.map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{m.displayName}</div>
                      <div className="text-[#525C54] dark:text-[#B8C2B8] truncate">@{m.username}</div>
                    </div>
                    {!m.isSelf && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => toggleFollow(m.id)}
                          className={`px-3 py-1.5 rounded-full cursor-pointer ${
                            m.isFollowing || m.isPending
                              ? 'bg-[#EFEAE0] dark:bg-[#293029]'
                              : 'bg-[#263D32] text-[#F1E9DC]'
                          }`}
                        >
                          {m.isFollowing ? 'Mengikuti' : m.isPending ? 'Diminta' : 'Ikuti'}
                        </button>
                        {profile && (
                          <button
                            onClick={() => onStartChat(m.id)}
                            className="px-2.5 py-1.5 rounded-full border border-[#263D32]/20 cursor-pointer"
                          >
                            Pesan
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
