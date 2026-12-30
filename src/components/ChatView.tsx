import React, {useEffect, useState} from 'react';
import {Send, Search} from 'lucide-react';
import {type UserProfile} from '../types/wuna.ts';
import {authFetch} from '../lib/firebase.ts';

interface ChatViewProps {
  profile: UserProfile | null;
  initialPeerId?: number | null;
  onRequireAuth: () => void;
  onNotify: (msg: string) => void;
}

interface ChatSummary {
  id: number;
  updatedAt: string;
  peer: {id: number; username: string; displayName: string; avatarUrl: string} | null;
}

interface MessageRow {
  id: number;
  chatId: number;
  senderId: number;
  content: string;
  reaction: string;
  createdAt: string;
}

export const ChatView: React.FC<ChatViewProps> = ({
  profile,
  initialPeerId,
  onRequireAuth,
  onNotify,
}) => {
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [peers, setPeers] = useState<Array<{id: number; username: string; displayName: string}>>([]);
  const [activeChatId, setActiveChatId] = useState<number | null>(null);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');

  const loadChats = async () => {
    if (!profile) return;
    const res = await authFetch('/api/social/chats');
    const data = await res.json();
    setChats(data.chats || []);
    setPeers(data.availablePeers || []);
    if (!activeChatId && data.chats?.[0]) {
      setActiveChatId(data.chats[0].id);
    }
  };

  useEffect(() => {
    loadChats();
  }, [profile?.id]);

  useEffect(() => {
    if (!profile || !initialPeerId) return;
    authFetch('/api/social/chats/start', {
      method: 'POST',
      body: JSON.stringify({peerId: initialPeerId}),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.chat?.id) {
          setActiveChatId(d.chat.id);
          loadChats();
        }
      });
  }, [initialPeerId, profile?.id]);

  const loadMessages = async (chatId: number) => {
    const res = await authFetch(`/api/social/chats/${chatId}/messages`);
    const data = await res.json();
    setMessages(data.messages || []);
  };

  useEffect(() => {
    if (!activeChatId || !profile) return;
    loadMessages(activeChatId);
  }, [activeChatId, profile?.id]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChatId || !text.trim()) return;
    const res = await authFetch(`/api/social/chats/${activeChatId}/messages`, {
      method: 'POST',
      body: JSON.stringify({content: text}),
    });
    if (res.ok) {
      setText('');
      loadMessages(activeChatId);
    } else {
      onNotify('Gagal mengirim pesan.');
    }
  };

  const react = async (messageId: number, reaction: string) => {
    const res = await authFetch(`/api/social/messages/${messageId}/react`, {
      method: 'POST',
      body: JSON.stringify({reaction}),
    });
    if (res.ok && activeChatId) loadMessages(activeChatId);
  };

  if (!profile) {
    return (
      <div className="py-16 text-center space-y-4">
        <h1 className="text-3xl font-medium">WUNA Chat</h1>
        <p className="text-sm text-[#525C54] dark:text-[#B8C2B8]">
          Masuk untuk mengirim pesan pribadi kepada peneliti dan anggota komunitas WUNA.
        </p>
        <button
          onClick={onRequireAuth}
          className="px-6 py-3 rounded-full bg-[#263D32] text-[#F1E9DC] text-sm font-medium cursor-pointer"
        >
          Masuk dengan Google
        </button>
      </div>
    );
  }

  const filteredMessages = search.trim()
    ? messages.filter((m) => m.content.toLowerCase().includes(search.toLowerCase()))
    : messages;

  return (
    <div className="space-y-6 pb-16">
      <header className="space-y-1">
        <h1 className="text-3xl font-medium text-[#242923] dark:text-[#F1E9DC]">WUNA Chat</h1>
        <p className="text-xs text-[#525C54] dark:text-[#B8C2B8]">
          Pesan pribadi tersimpan di database server melalui HTTPS. Saat ini belum menerapkan enkripsi end-to-end.
        </p>
      </header>

      <div className="grid md:grid-cols-12 gap-5 min-h-[460px]">
        <aside className="md:col-span-4 rounded-2xl bg-white dark:bg-[#202520] border border-[#263D32]/10 dark:border-[#D9E2D8]/10 p-4 space-y-4">
          <div className="space-y-2">
            <h2 className="text-xs font-semibold text-[#525C54] dark:text-[#B8C2B8]">Percakapan</h2>
            {chats.length === 0 ? (
              <p className="text-xs text-[#525C54]">Belum ada percakapan aktif.</p>
            ) : (
              chats.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setActiveChatId(c.id)}
                  className={`w-full text-left p-3 rounded-xl text-sm cursor-pointer transition ${
                    activeChatId === c.id ? 'bg-[#263D32] text-[#F1E9DC]' : 'hover:bg-[#EFEAE0] dark:hover:bg-[#293029]'
                  }`}
                >
                  <div className="font-medium truncate">{c.peer?.displayName || 'Anggota'}</div>
                  <div className="text-xs opacity-75 truncate">@{c.peer?.username}</div>
                </button>
              ))
            )}
          </div>

          {peers.length > 0 && (
            <div className="pt-3 border-t border-[#263D32]/10 dark:border-[#D9E2D8]/10 space-y-2">
              <h2 className="text-xs font-semibold text-[#525C54] dark:text-[#B8C2B8]">Mulai Chat Baru</h2>
              {peers.map((p) => (
                <button
                  key={p.id}
                  onClick={async () => {
                    const res = await authFetch('/api/social/chats/start', {
                      method: 'POST',
                      body: JSON.stringify({peerId: p.id}),
                    });
                    const d = await res.json();
                    if (d.chat?.id) {
                      setActiveChatId(d.chat.id);
                      loadChats();
                    }
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs hover:bg-[#EFEAE0] dark:hover:bg-[#293029] cursor-pointer"
                >
                  {p.displayName} (@{p.username})
                </button>
              ))}
            </div>
          )}
        </aside>

        <section className="md:col-span-8 rounded-2xl bg-white dark:bg-[#202520] border border-[#263D32]/10 dark:border-[#D9E2D8]/10 flex flex-col overflow-hidden">
          <div className="p-3 border-b border-[#263D32]/10 dark:border-[#D9E2D8]/10 flex items-center gap-2">
            <Search className="w-4 h-4 text-[#525C54]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari pesan dalam percakapan..."
              className="flex-1 bg-transparent text-xs focus:outline-none"
            />
          </div>

          <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[360px]">
            {!activeChatId ? (
              <p className="text-xs text-[#525C54] text-center py-12">Pilih atau mulai percakapan di sebelah kiri.</p>
            ) : filteredMessages.length === 0 ? (
              <p className="text-xs text-[#525C54] text-center py-12">Belum ada pesan.</p>
            ) : (
              filteredMessages.map((m) => {
                const mine = m.senderId === profile.id;
                return (
                  <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm ${
                        mine
                          ? 'bg-[#263D32] text-[#F1E9DC]'
                          : 'bg-[#EFEAE0] dark:bg-[#293029] text-[#242923] dark:text-[#F1E9DC]'
                      }`}
                    >
                      <p>{m.content}</p>
                      <div className="text-[10px] opacity-70 mt-1 font-mono-tabular">
                        {new Date(m.createdAt).toLocaleTimeString('id-ID', {hour: '2-digit', minute: '2-digit'})}
                        {m.reaction && ` · ${m.reaction}`}
                      </div>
                    </div>
                    <div className="flex gap-2 text-[10px] text-[#525C54] mt-1">
                      {['Setuju', 'Menarik'].map((r) => (
                        <button
                          key={r}
                          onClick={() => react(m.id, m.reaction === r ? '' : r)}
                          className="hover:underline cursor-pointer"
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={sendMessage} className="p-3 border-t border-[#263D32]/10 dark:border-[#D9E2D8]/10 flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Tulis pesan pribadi..."
              disabled={!activeChatId}
              className="flex-1 px-4 py-2.5 rounded-full bg-[#F7F3EC] dark:bg-[#293029] text-sm focus:outline-none min-h-[44px]"
            />
            <button
              type="submit"
              disabled={!activeChatId || !text.trim()}
              className="p-3 rounded-full bg-[#263D32] text-[#F1E9DC] cursor-pointer disabled:opacity-40"
              aria-label="Kirim pesan"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
