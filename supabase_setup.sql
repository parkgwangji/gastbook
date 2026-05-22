-- ==========================================
-- '블리고(Bligo)' Supabase 데이터베이스 구축용 SQL 스크립트
-- Supabase 대시보드 -> SQL Editor -> New Query에 붙여넣어 실행하세요.
-- ==========================================

-- 1. spaces 테이블 생성 (방명록 보드 공간)
CREATE TABLE IF NOT EXISTS spaces (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(100) NOT NULL,
    admin_password_hash VARCHAR(255) NOT NULL,
    theme VARCHAR(50) NOT NULL DEFAULT 'default',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. cards 테이블 생성 (방명록 개별 카드)
CREATE TABLE IF NOT EXISTS cards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    space_id UUID REFERENCES spaces(id) ON DELETE CASCADE NOT NULL,
    author_nickname VARCHAR(50) NOT NULL,
    content TEXT NOT NULL,
    bg_color VARCHAR(30) NOT NULL DEFAULT '#ffffff',
    image_url TEXT,
    is_private BOOLEAN DEFAULT false NOT NULL,
    card_password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. reactions 테이블 생성 (카드별 이모지 반응)
CREATE TABLE IF NOT EXISTS reactions (
    id BIGSERIAL PRIMARY KEY,
    card_id UUID REFERENCES cards(id) ON DELETE CASCADE NOT NULL,
    emoji_type VARCHAR(20) NOT NULL, -- 'heart', 'party', 'sad', 'thumbs_up'
    count INT DEFAULT 0 NOT NULL,
    CONSTRAINT unique_card_emoji UNIQUE (card_id, emoji_type)
);

-- 4. comments 테이블 생성 (카드 상세보기 내 댓글)
CREATE TABLE IF NOT EXISTS comments (
    id BIGSERIAL PRIMARY KEY,
    card_id UUID REFERENCES cards(id) ON DELETE CASCADE NOT NULL,
    author_nickname VARCHAR(50) NOT NULL,
    content VARCHAR(300) NOT NULL,
    comment_password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ==========================================
-- 보안 설정 (Row Level Security - RLS) 활성화
-- ==========================================
ALTER TABLE spaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;

-- 공용 읽기 및 생성 권한 부여 (테스트용 간소화 정책)
-- 실제 프로덕션 적용 시 도메인 또는 작성자 규칙에 맞게 가다듬을 수 있습니다.

-- spaces RLS Policies
CREATE POLICY "Allow public read spaces" ON spaces FOR SELECT USING (true);
CREATE POLICY "Allow public insert spaces" ON spaces FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update/delete spaces" ON spaces FOR ALL USING (true);

-- cards RLS Policies
CREATE POLICY "Allow public read cards" ON cards FOR SELECT USING (true);
CREATE POLICY "Allow public insert cards" ON cards FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public delete cards" ON cards FOR DELETE USING (true);

-- reactions RLS Policies
CREATE POLICY "Allow public read reactions" ON reactions FOR SELECT USING (true);
CREATE POLICY "Allow public insert/upsert reactions" ON reactions FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update reactions" ON reactions FOR UPDATE USING (true);

-- comments RLS Policies
CREATE POLICY "Allow public read comments" ON comments FOR SELECT USING (true);
CREATE POLICY "Allow public insert comments" ON comments FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public delete comments" ON comments FOR DELETE USING (true);

-- ==========================================
-- 실시간 동기화 (Supabase Realtime) 채널 테이블 등록
-- ==========================================
begin;
  -- 기존 설정 삭제 시 충돌 방지
  drop publication if exists supabase_realtime;
  
  -- 새 퍼블리케이션 생성 및 테이블 바인딩
  create publication supabase_realtime for table cards, reactions, comments;
commit;
