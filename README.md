# 블리고 (Bligo) - 대학생 실시간 학과 방명록 서비스

대학생들이 학과 축제, 종강, 졸업식 등의 추억을 실시간 카드 형태로 나누고 아카이빙할 수 있는 반응형 디지털 방명록 서비스입니다.

## 🚀 시작하기

### 1. 패키지 설치 및 로컬 서버 실행
프로젝트 폴더 내에서 아래 명령어를 실행하여 로컬 서버를 구동합니다.

```bash
# 패키지 의존성 설치
npm install

# 개발 서버 실행
npm run dev
```

서버 실행 후 브라우저에서 [http://localhost:3000](http://localhost:3000)으로 접속하세요.
* *참고*: 백엔드(Supabase) 연동 없이 실행할 경우, 브라우저의 `LocalStorage`를 활용해 기능이 정상 가동(임시 모드)됩니다.

---

## ⚡ Supabase 실시간 연동 가이드

진짜 데이터베이스(Supabase)와 연동하여 실시간 다중 접속 동기화 및 영구 아카이빙을 사용하려면 아래 단계를 따르세요.

### Step 1. Supabase 프로젝트 개설
1. [Supabase 공식 홈페이지](https://supabase.com)에 로그인 후 새로운 프로젝트를 생성합니다.

### Step 2. 데이터베이스 테이블 및 실시간 설정
1. 생성된 Supabase 프로젝트 대시보드의 좌측 메뉴에서 **SQL Editor**를 누르고 **New Query**를 만듭니다.
2. 프로젝트 루트 폴더에 생성된 [supabase_setup.sql](file:///c:/Users/OWNER/Desktop/prd/supabase_setup.sql) 파일의 전체 내용을 복사하여 SQL Editor에 붙여넣은 뒤 **Run** 버튼을 클릭하여 실행합니다.
   * 이 스크립트는 `spaces`, `cards`, `reactions`, `comments` 테이블을 생성하고, RLS 보안 정책 및 실시간 데이터 스트리밍(Realtime Channels)을 켜줍니다.

### Step 3. 환경 변수 설정
1. 프로젝트 루트에 있는 [.env.local](file:///c:/Users/OWNER/Desktop/prd/.env.local) 파일을 엽니다.
2. Supabase 대시보드 -> **Settings** -> **API** 메뉴에서 `Project URL`과 `Anon public key`를 복사하여 아래 형식에 맞게 입력하고 저장합니다.

```env
NEXT_PUBLIC_SUPABASE_URL=여기에_Project_URL_입력
NEXT_PUBLIC_SUPABASE_ANON_KEY=여기에_Anon_public_key_입력
```

### Step 4. 서버 재실행
환경 변수 변경을 적용하기 위해 기존 구동 중인 로컬 서버 터미널에서 `Ctrl + C`를 누르고 다시 `npm run dev`를 실행합니다.

---

## 🎨 기술 스택 및 구조
- **Frontend**: Next.js 14+ (App Router, TypeScript)
- **Styling**: Vanilla CSS (테마 로더 및 3D CSS 마이크로 인터랙션 구현)
- **Backend / Database**: Supabase PostgreSQL + Supabase Realtime
- **Export**: html2canvas & jspdf (롤링페이퍼 보드 고화질 이미지/PDF 로컬 소장 다운로드)
