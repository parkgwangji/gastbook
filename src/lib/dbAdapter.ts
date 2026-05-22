import { supabase } from './supabaseClient';

export interface Space {
  id: string;
  title: string;
  theme: string;
  created_at: string;
}

export interface Card {
  id: string;
  space_id: string;
  author_nickname: string;
  content: string;
  bg_color: string;
  image_url?: string;
  is_private: boolean;
  created_at: string;
}

export interface Comment {
  id: string;
  card_id: string;
  author_nickname: string;
  content: string;
  created_at: string;
}

export interface Reaction {
  card_id: string;
  emoji_type: string;
  count: number;
}

// Helper to generate UUIDs locally
const generateLocalId = () => {
  return 'local_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now().toString(36);
};

const isServer = typeof window === 'undefined';

// --- LocalStorage Fallback Helper Functions ---
const getLocalData = (key: string): any[] => {
  if (isServer) return [];
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
};

const saveLocalData = (key: string, data: any[]) => {
  if (isServer) return;
  localStorage.setItem(key, JSON.stringify(data));
};

// --- API Adaptor ---
export const dbAdapter = {
  isSupabaseEnabled: () => {
    return !!supabase;
  },

  // 1. SPACES
  createSpace: async (title: string, adminPasswordHash: string, theme: string): Promise<Space> => {
    if (supabase) {
      const { data, error } = await supabase
        .from('spaces')
        .insert([{ title, admin_password_hash: adminPasswordHash, theme }])
        .select()
        .single();
      if (error) throw error;
      return data;
    } else {
      const newSpace: Space = {
        id: generateLocalId(),
        title,
        theme,
        created_at: new Date().toISOString(),
      };
      const spaces = getLocalData('bligo_spaces');
      spaces.push({ ...newSpace, admin_password_hash: adminPasswordHash });
      saveLocalData('bligo_spaces', spaces);
      return newSpace;
    }
  },

  getSpace: async (id: string): Promise<Space | null> => {
    if (supabase) {
      const { data, error } = await supabase
        .from('spaces')
        .select('*')
        .eq('id', id)
        .single();
      if (error) return null;
      return data;
    } else {
      const spaces = getLocalData('bligo_spaces');
      const space = spaces.find((s) => s.id === id);
      return space || null;
    }
  },

  verifySpaceAdmin: async (spaceId: string, passwordHash: string): Promise<boolean> => {
    if (supabase) {
      // 보안상 RPC 또는 API 서버에서 패스워드를 비교해야 하지만,
      // 여기서는 빠른 프로토타이핑을 위해 직접 비교 쿼리를 활용
      const { data, error } = await supabase
        .from('spaces')
        .select('id')
        .eq('id', spaceId)
        .eq('admin_password_hash', passwordHash)
        .single();
      if (error || !data) return false;
      return true;
    } else {
      const spaces = getLocalData('bligo_spaces');
      const space = spaces.find((s) => s.id === spaceId);
      return space ? space.admin_password_hash === passwordHash : false;
    }
  },

  // 2. CARDS
  createCard: async (
    spaceId: string,
    authorNickname: string,
    content: string,
    bgColor: string,
    imageUrl: string,
    isPrivate: boolean,
    cardPasswordHash: string
  ): Promise<Card> => {
    if (supabase) {
      const { data, error } = await supabase
        .from('cards')
        .insert([
          {
            space_id: spaceId,
            author_nickname: authorNickname,
            content,
            bg_color: bgColor,
            image_url: imageUrl || null,
            is_private: isPrivate,
            card_password_hash: cardPasswordHash,
          },
        ])
        .select()
        .single();
      if (error) throw error;
      return data;
    } else {
      const newCard: Card = {
        id: generateLocalId(),
        space_id: spaceId,
        author_nickname: authorNickname,
        content,
        bg_color: bgColor,
        image_url: imageUrl || undefined,
        is_private: isPrivate,
        created_at: new Date().toISOString(),
      };
      const cards = getLocalData('bligo_cards');
      cards.push({ ...newCard, card_password_hash: cardPasswordHash });
      saveLocalData('bligo_cards', cards);
      return newCard;
    }
  },

  getCards: async (spaceId: string): Promise<Card[]> => {
    if (supabase) {
      const { data, error } = await supabase
        .from('cards')
        .select('*')
        .eq('space_id', spaceId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    } else {
      const cards = getLocalData('bligo_cards');
      return cards
        .filter((c) => c.space_id === spaceId)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
  },

  deleteCard: async (cardId: string, passwordHash: string, isSpaceAdmin: boolean = false): Promise<boolean> => {
    if (supabase) {
      if (isSpaceAdmin) {
        const { error } = await supabase.from('cards').delete().eq('id', cardId);
        return !error;
      } else {
        const { data, error } = await supabase
          .from('cards')
          .delete()
          .eq('id', cardId)
          .eq('card_password_hash', passwordHash)
          .select();
        return !error && data && data.length > 0;
      }
    } else {
      const cards = getLocalData('bligo_cards');
      const cardIndex = cards.findIndex((c) => c.id === cardId);
      if (cardIndex === -1) return false;
      
      const card = cards[cardIndex];
      if (isSpaceAdmin || card.card_password_hash === passwordHash) {
        cards.splice(cardIndex, 1);
        saveLocalData('bligo_cards', cards);
        return true;
      }
      return false;
    }
  },

  // 3. COMMENTS
  createComment: async (
    cardId: string,
    authorNickname: string,
    content: string,
    commentPasswordHash: string
  ): Promise<Comment> => {
    if (supabase) {
      const { data, error } = await supabase
        .from('comments')
        .insert([
          {
            card_id: cardId,
            author_nickname: authorNickname,
            content,
            comment_password_hash: commentPasswordHash,
          },
        ])
        .select()
        .single();
      if (error) throw error;
      return data;
    } else {
      const newComment: Comment = {
        id: generateLocalId(),
        card_id: cardId,
        author_nickname: authorNickname,
        content,
        created_at: new Date().toISOString(),
      };
      const comments = getLocalData('bligo_comments');
      comments.push({ ...newComment, comment_password_hash: commentPasswordHash });
      saveLocalData('bligo_comments', comments);
      return newComment;
    }
  },

  getComments: async (cardId: string): Promise<Comment[]> => {
    if (supabase) {
      const { data, error } = await supabase
        .from('comments')
        .select('*')
        .eq('card_id', cardId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data;
    } else {
      const comments = getLocalData('bligo_comments');
      return comments
        .filter((c) => c.card_id === cardId)
        .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    }
  },

  deleteComment: async (commentId: string, passwordHash: string): Promise<boolean> => {
    if (supabase) {
      const { data, error } = await supabase
        .from('comments')
        .delete()
        .eq('id', commentId)
        .eq('comment_password_hash', passwordHash)
        .select();
      return !error && data && data.length > 0;
    } else {
      const comments = getLocalData('bligo_comments');
      const commentIndex = comments.findIndex((c) => c.id === commentId);
      if (commentIndex === -1) return false;

      const comment = comments[commentIndex];
      if (comment.comment_password_hash === passwordHash) {
        comments.splice(commentIndex, 1);
        saveLocalData('bligo_comments', comments);
        return true;
      }
      return false;
    }
  },

  // 4. REACTIONS
  getReactions: async (cardId: string): Promise<Record<string, number>> => {
    if (supabase) {
      const { data, error } = await supabase
        .from('reactions')
        .select('emoji_type, count')
        .eq('card_id', cardId);
      
      const result: Record<string, number> = { heart: 0, party: 0, sad: 0, thumbs_up: 0 };
      if (error) return result;
      
      data.forEach((r) => {
        result[r.emoji_type] = r.count;
      });
      return result;
    } else {
      const reactions = getLocalData('bligo_reactions');
      const cardReactions = reactions.filter((r) => r.card_id === cardId);
      const result: Record<string, number> = { heart: 0, party: 0, sad: 0, thumbs_up: 0 };
      
      cardReactions.forEach((r) => {
        result[r.emoji_type] = r.count;
      });
      return result;
    }
  },

  toggleReaction: async (cardId: string, emojiType: string): Promise<number> => {
    if (supabase) {
      // 1. 단일 이모지 로드
      const { data, error } = await supabase
        .from('reactions')
        .select('count')
        .eq('card_id', cardId)
        .eq('emoji_type', emojiType)
        .single();

      const currentCount = data ? data.count : 0;
      const newCount = currentCount + 1; // 단순 토글 업 (유저별 중복방지는 클라이언트 local로 체크)

      const { error: upsertError } = await supabase
        .from('reactions')
        .upsert({ card_id: cardId, emoji_type: emojiType, count: newCount }, { onConflict: 'card_id,emoji_type' });

      if (upsertError) throw upsertError;
      return newCount;
    } else {
      const reactions = getLocalData('bligo_reactions');
      const reactionIndex = reactions.findIndex((r) => r.card_id === cardId && r.emoji_type === emojiType);
      
      let newCount = 1;
      if (reactionIndex !== -1) {
        newCount = reactions[reactionIndex].count + 1;
        reactions[reactionIndex].count = newCount;
      } else {
        reactions.push({ card_id: cardId, emoji_type: emojiType, count: newCount });
      }
      
      saveLocalData('bligo_reactions', reactions);
      return newCount;
    }
  },

  // 5. REALTIME SUBSCRIPTION BINDING
  subscribeToChanges: (spaceId: string, onUpdate: () => void) => {
    if (supabase) {
      const channel = supabase
        .channel(`space-${spaceId}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'cards', filter: `space_id=eq.${spaceId}` },
          () => onUpdate()
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'reactions' },
          () => onUpdate()
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'comments' },
          () => onUpdate()
        )
        .subscribe();
      
      return () => {
        if (supabase) {
          supabase.removeChannel(channel);
        }
      };
    } else {
      // 로컬 스토리지 변경 이벤트를 구독하여 다중 탭 간 실시간 연동 지원
      const handleStorageChange = (e: StorageEvent) => {
        if (e.key === 'bligo_cards' || e.key === 'bligo_reactions' || e.key === 'bligo_comments') {
          onUpdate();
        }
      };
      window.addEventListener('storage', handleStorageChange);
      return () => {
        window.removeEventListener('storage', handleStorageChange);
      };
    }
  }
};
