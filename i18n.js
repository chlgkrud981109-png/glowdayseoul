/* ════════════════════════════════════════════════════════════════════════
   Glow Day Seoul — preview v6.2 language pack (EN · 한국어 · 中文 · 日本語)

   UI4 maps every English UI string (the key) to [ko, zh, ja].
   English itself is the key, so EN needs no table.
   NOTE4 maps the 107 shop one-liners (KV catalog `note`) to [ko, zh, ja].
   station() rewrites English station strings (e.g. "Seongsu Exit 3") into
   natural Korean / Simplified Chinese / Japanese.
   Booking DMs (Korean) are never translated — they go to the salon as-is.
   ════════════════════════════════════════════════════════════════════════ */
window.GDS_I18N = (function () {
  'use strict';

  var IDX = { ko: 0, zh: 1, ja: 2 };
  var SHORT = { en: 'EN', ko: '한국어', zh: '中文', ja: '日本語' };
  var HTML_LANG = { en: 'en', ko: 'ko', zh: 'zh-CN', ja: 'ja' };

  var HOOD4 = {
    seongsu: ['성수', '圣水洞', '聖水'],
    hongdae: ['홍대', '弘大', 'ホンデ'],
    myeongdong: ['명동', '明洞', '明洞'],
    gangnam: ['강남', '江南', '江南']
  };

  /* Focused + expanding areas shown as region pills on Home */
  var REGION4 = {
    apgujeong: ['압구정·청담', '狎鸥亭·清潭', 'アプグジョン・チョンダム'],
    sinsa: ['신사·가로수길', '新沙·林荫路', 'シンサ・カロスギル'],
    yeonnam: ['연남', '延南洞', 'ヨンナム'],
    hannam: ['한남·이태원', '汉南·梨泰院', 'ハンナム・イテウォン'],
    jamsil: ['잠실', '蚕室', 'チャムシル'],
    euljiro: ['을지로·종로', '乙支路·钟路', 'ウルジロ・ジョンノ']
  };

  var CAT4 = {
    color: { short: ['퍼스널컬러', '个人色彩', 'パーソナルカラー'], name: ['퍼스널컬러 진단', '个人色彩诊断', 'パーソナルカラー診断'] },
    headspa: { short: ['헤드스파', '头疗SPA', 'ヘッドスパ'], name: ['헤드스파', '头疗SPA', 'ヘッドスパ'] },
    nails: { short: ['네일', '美甲', 'ネイル'], name: ['젤네일', '凝胶美甲', 'ジェルネイル'] },
    oliveyoung: { short: ['올리브영', 'Olive Young', 'オリーブヤング'], name: ['올리브영', 'Olive Young', 'オリーブヤング'] },
    makeup: { short: ['메이크업', '化妆', 'メイク'], name: ['메이크업', '韩式化妆', 'メイク'] },
    photo: { short: ['프로필 사진', '形象照', 'プロフィール写真'], name: ['프로필 사진', '形象照', 'プロフィール写真'] }
  };

  var CHIP4 = {
    all: ['전체', '全部', 'すべて'],
    color: ['퍼스널컬러', '个人色彩', 'パーソナルカラー'],
    headspa: ['헤드스파', '头疗SPA', 'ヘッドスパ'],
    nails: ['네일', '美甲', 'ネイル'],
    makeup: ['메이크업', '化妆', 'メイク'],
    photo: ['프로필 촬영', '写真', '写真撮影']
  };

  /* short = pill / row / plan button; plain = Haetae lead */
  var DUR4 = {
    '2-3h': { short: ['2–3시간 코스', '2–3小时', '2〜3時間'], plain: ['2–3시간', '2–3小时', '2〜3時間'] },
    half: { short: ['반일 코스', '半日游', '半日プラン'], plain: ['반나절', '半日', '半日'] },
    full: { short: ['종일 코스', '一日游', '1日プラン'], plain: ['하루 종일', '全天', '1日'] }
  };

  var UI4 = {
    /* ── shell / header ────────────────────────────────────────────────── */
    'Skip to content': ['본문으로 건너뛰기', '跳到正文', '本文へスキップ'],
    'EN': ['영어', '英语', '英語'],
    'Guides': ['가이드', '攻略', 'ガイド'],
    'Language': ['언어', '语言', '言語'],
    'Glow Day Seoul — Seoul K-beauty day planner': ['Glow Day Seoul — 서울 K-뷰티 하루 플래너', 'Glow Day Seoul — 首尔韩妆一日行程规划', 'Glow Day Seoul — ソウルKビューティー1日プランナー'],
    'Planner only — nothing is booked or charged here.': ['일정만 짜 주는 플래너예요. 여기서 예약하거나 결제하지 않아요.', '这里只做行程规划，不会预约或收款。', 'プランのみ。ここでの予約・決済はありません。'],
    /* v7 */
    'Your Seoul beauty day,': ['서울 뷰티 하루,', '首尔变美一日，', 'ソウルの美容デー、'],
    'ready to go.': ['다 짜 뒀어요.', '已经排好了。', 'もう組んであります。'],
    'Books in English': ['영어 예약 가능', '可用英文预约', '英語で予約可'],
    'all {n} book in English': ['{n}곳 모두 영어 예약 가능', '{n} 家都可用英文预约', '{n}か所とも英語で予約可'],
    '{k} of {n} book in English': ['{n}곳 중 {k}곳 영어 예약 가능', '{n} 家中 {k} 家可用英文预约', '{n}か所中{k}か所が英語で予約可'],
    '{k} of {n} booked': ['{n}곳 중 {k}곳 예약했어요', '{n} 家中已约好 {k} 家', '{n}か所中{k}か所 予約済み'],
    'All booked. See you in Seoul!': ['모두 예약했어요. 서울에서 만나요!', '全部约好了，首尔见！', 'すべて予約済み。ソウルで会いましょう！'],
    'Mark as booked': ['예약했어요', '标记为已预约', '予約済みにする'],
    'Booked': ['예약 완료', '已预约', '予約済み'],
    'Show in Korean': ['한국어로 보여주기', '用韩语出示', '韓国語で見せる'],
    'Korean cards': ['한국어 카드', '韩语卡片', '韓国語カード'],
    'Show your phone in a taxi, at the desk, or when you’re late.': ['택시에서, 샵에 도착해서, 늦을 때 화면을 보여 주세요.', '坐出租车、到店或迟到时，出示手机即可。', 'タクシーで、受付で、遅れそうな時に画面を見せてください。'],
    'What to say': ['상황 고르기', '选择场景', '場面を選ぶ'],
    'Taxi': ['택시', '出租车', 'タクシー'],
    'Arriving': ['도착', '到店', '到着'],
    'Running late': ['늦을 때', '迟到', '遅れそう'],
    'Sensitive skin': ['예민한 피부', '敏感肌', '敏感肌'],
    'Paying': ['결제', '付款', '支払い'],
    'Please take me here.': ['여기로 가 주세요.', '请带我去这里。', 'ここまでお願いします。'],
    'Hello, I have a {time} booking. I don’t speak much Korean, so please speak slowly.': ['{time}에 예약했고, 한국어가 서툴다고 알려요.', '你好，我预约了 {time}。我不太会韩语，请慢慢说。', 'こんにちは、{time}に予約しています。韓国語が得意ではないので、ゆっくりお願いします。'],
    'Sorry, I’m running about 10 minutes late. Is that okay?': ['10분 정도 늦는데 괜찮은지 물어봐요.', '抱歉，我大约会晚到 10 分钟，可以吗？', 'すみません、10分ほど遅れそうです。大丈夫ですか？'],
    'My skin is sensitive. Please use gentle products.': ['피부가 예민하니 순한 제품을 부탁해요.', '我的皮肤敏感，请使用温和的产品。', '肌が敏感です。刺激の少ない製品でお願いします。'],
    'Can I pay with a foreign card?': ['해외 카드로 결제할 수 있는지 물어봐요.', '可以用海外银行卡付款吗？', '海外発行のカードで支払えますか？'],
    'Your visit': ['방문 정보', '到访信息', '訪問情報'],
    'We put this in every Korean message. It stays on this phone.': ['모든 한국어 메시지에 넣어 드려요. 이 휴대폰에만 저장돼요.', '会填入每条韩语消息，仅保存在这部手机上。', 'すべての韓国語メッセージに入ります。この端末にのみ保存されます。'],
    'Name': ['이름', '姓名', 'お名前'],
    'Date': ['날짜', '日期', '日付'],
    'People': ['인원', '人数', '人数'],
    'Done': ['완료', '完成', '完了'],
    'Add your name and date': ['이름과 날짜 넣기', '填写姓名和日期', 'お名前と日付を入れる'],
    'Edit': ['수정', '修改', '編集'],
    '{n} people': ['{n}명', '{n} 人', '{n}名'],
    '1 person': ['1명', '1 人', '1名'],
    'Did you get the booking?': ['예약하셨나요?', '预约成功了吗？', '予約できましたか？'],
    'Not yet': ['아직이요', '还没有', 'まだです'],
    'Yes, it’s booked': ['네, 예약했어요', '是的，约好了', 'はい、予約しました'],
    'Korean message copied.': ['한국어 메시지를 복사했어요.', '韩语消息已复制。', '韓国語メッセージをコピーしました。'],
    'Save and go to booking': ['저장하고 예약하러 가기', '保存并去预约', '保存して予約へ'],
    'Go to booking': ['예약하러 가기', '去预约', '予約へ進む'],
    'Change': ['변경', '更换', '変更'],
    'Book on {site}': ['{site}에서 예약', '在 {site} 预约', '{site}で予約'],
    'Book online': ['온라인으로 예약', '在线预约', 'オンラインで予約'],
    'Copy DM & open Instagram': ['DM 복사하고 인스타 열기', '复制私信并打开 Instagram', 'DMをコピーしてInstagramへ'],
    'Open in Naver Map': ['네이버 지도에서 보기', '在 Naver 地图打开', 'NAVERマップで見る'],
    'Message in Korean': ['한국어 메시지', '韩语消息', '韓国語メッセージ'],
    'Copy': ['복사', '复制', 'コピー'],
    'Check on the booking page': ['예약 페이지에서 확인', '请在预约页面查看', '予約ページで確認'],
    'Nearest station': ['가까운 역', '最近车站', '最寄り駅'],
    'Copy {n} Instagram DMs': ['인스타 DM {n}개 복사', '复制 {n} 条 Instagram 私信', 'Instagram DMを{n}件コピー'],
    'Copied.': ['복사했어요.', '已复制。', 'コピーしました。'],
    'Select the text and copy it manually.': ['텍스트를 선택해서 직접 복사해 주세요.', '请选中文字后手动复制。', 'テキストを選択して手動でコピーしてください。'],

    /* ── splash ────────────────────────────────────────────────────────── */
    'Your Seoul glow day starts here.': ['서울에서 빛나는 하루, 지금 시작해요.', '在首尔，开启闪闪发光的一天。', 'ソウルで輝く一日を、ここから。'],

    /* ── Discover ──────────────────────────────────────────────────────── */
    'Edit your plan': ['일정 변경', '修改行程', 'プランを変更'],
    '{hood} · {dur}': ['{hood} · {dur}', '{hood} · {dur}', '{hood} · {dur}'],
    '{n} stops · Edit plan': ['{n}곳 · 일정 변경', '{n}站 · 修改行程', '{n}か所 · プラン変更'],
    '{n} stop · Edit plan': ['{n}곳 · 일정 변경', '{n}站 · 修改行程', '{n}か所 · プラン変更'],
    '{n} stops': ['{n}곳', '{n}站', '{n}か所'],
    '{n} stop': ['{n}곳', '{n}站', '{n}か所'],
    'Search salons, treatments, or areas...': ['살롱, 시술, 동네 검색...', '搜索沙龙、项目或商圈...', 'サロン・メニュー・エリアを検索...'],
    'Search salons, treatments, or areas': ['살롱, 시술, 동네 검색', '搜索沙龙、项目或商圈', 'サロン・メニュー・エリアを検索'],
    'Clear search': ['검색어 지우기', '清除搜索', '検索をクリア'],
    'Salons': ['살롱', '沙龙', 'サロン'],
    'Area': ['지역', '地区', 'エリア'],
    'All Seoul': ['서울 전체', '首尔全部', 'ソウル全体'],
    '{n} salons': ['살롱 {n}곳', '{n} 家沙龙', '{n}店舗'],
    '{n} salon': ['살롱 {n}곳', '{n} 家沙龙', '{n}店舗'],
    '{n} salons in {hood}': ['{hood} 살롱 {n}곳', '{hood} {n} 家沙龙', '{hood}のサロン {n}店舗'],
    '{n} salon in {hood}': ['{hood} 살롱 {n}곳', '{hood} {n} 家沙龙', '{hood}のサロン {n}店舗'],
    '{n} salons across Seoul': ['서울 전체 살롱 {n}곳', '首尔全部 {n} 家沙龙', 'ソウル全体 {n}店舗'],
    '{n} salon across Seoul': ['서울 전체 살롱 {n}곳', '首尔全部 {n} 家沙龙', 'ソウル全体 {n}店舗'],
    '{n} salons across four neighbourhoods': ['4개 동네 {n}곳', '4个商圈共 {n} 家', '4エリア {n}店舗'],
    '{n} in {hood} · {total} across Seoul': ['{hood} {n}곳 · 서울 전체 {total}곳', '{hood} {n}家 · 首尔共 {total}家', '{hood} {n}店舗 · ソウル全{total}店舗'],
    'No salons match.': ['조건에 맞는 살롱이 없어요.', '没有符合条件的沙龙。', '条件に合うサロンがありません。'],
    'Try another word, or widen to All Seoul.': ['다른 검색어를 입력하거나 서울 전체로 넓혀 보세요.', '换个关键词，或扩大到首尔全部试试。', '別のキーワードで検索するか、ソウル全体に広げてみてください。'],
    'Show all salons': ['전체 살롱 보기', '查看全部沙龙', 'すべてのサロンを見る'],
    'Popular beauty courses': ['인기 뷰티 코스', '热门美容行程', '人気のビューティーコース'],
    'Top-rated in {hood}': ['{hood} 인기 살롱', '{hood}高分沙龙', '{hood}の人気サロン'],
    'Browse all {n} salons': ['{n}곳 전체 보기', '查看全部 {n} 家沙龙', '全{n}店舗を見る'],
    'Free Korean DM kit': ['무료 한국어 예약 DM 키트', '免费韩语预约私信模板', '韓国語予約DMキット無料'],
    'Open plan & Copy Korean DMs': ['일정 열고 예약 DM 복사하기', '打开行程并复制韩语预约私信', 'プランを開いて韓国語DMをコピー'],
    'Save this course': ['이 코스 저장', '收藏此行程', 'このコースを保存'],
    'Timeline preview': ['일정 미리보기', '行程预览', 'タイムライン予告'],
    '{title}, {n} stops, {dur} — open in My Day': ['{title}, {n}곳, {dur} — 내 일정에서 열기', '{title}，{n}站，{dur} — 在我的行程中打开', '{title}、{n}か所、{dur} — マイプランで開く'],
    '{title}, {n} stop, {dur} — open in My Day': ['{title}, {n}곳, {dur} — 내 일정에서 열기', '{title}，{n}站，{dur} — 在我的行程中打开', '{title}、{n}か所、{dur} — マイプランで開く'],
    '{name}, {cat} — open details': ['{name}, {cat} — 상세 보기', '{name}，{cat} — 查看详情', '{name}、{cat} — 詳細を見る'],
    '{name}, {cat} in {hood} — open details': ['{name}, {hood} {cat} — 상세 보기', '{name}，{hood}{cat} — 查看详情', '{name}、{hood}の{cat} — 詳細を見る'],
    '{name}, {cat} at {time} — open details': ['{name}, {time} {cat} — 상세 보기', '{name}，{time} {cat} — 查看详情', '{name}、{time} {cat} — 詳細を見る'],
    '{name}, {n} salons': ['{name}, 살롱 {n}곳', '{name}，{n} 家沙龙', '{name}、{n}店舗'],
    '+ Add': ['+ 담기', '+ 加入', '+ 追加'],
    'In My Day': ['일정에 있음', '已在行程', 'プランに追加済み'],
    'Added to My Day — {name} at {time}': ['내 일정에 담았어요 — {time} {name}', '已加入我的行程 — {time} {name}', 'マイプランに追加しました — {time} {name}'],
    'Switched to Full day — added {name} at {time}': ['종일 코스로 바꿨어요 — {time} {name} 추가', '已切换为全天行程 — 加入 {time} {name}', '1日プランに変更 — {time} {name} を追加しました'],
    '{hood}, Seoul': ['{hood} 일대', '{hood}，首尔', '{hood}・ソウル'],

    /* course titles + standard plan titles */
    'Seongsu Colour & Head Spa': ['성수 컬러 & 헤드스파', '圣水洞 个人色彩 & 头疗SPA', '聖水 カラー & ヘッドスパ'],
    'Hongdae K-Beauty Makeover': ['홍대 K-뷰티 메이크오버', '弘大 K-Beauty 变身妆造', 'ホンデ Kビューティーメイクオーバー'],
    'Myeongdong Express Glow': ['명동 익스프레스 뷰티', '明洞 快速焕颜', '明洞 エクスプレスビューティー'],
    'Gangnam Skin & Glass Nail': ['강남 스킨 & 글래스 네일', '江南 皮肤护理 & 玻璃美甲', '江南 スキン & グラスネイル'],
    '1-Day Glow': ['1일 뷰티 코스', '一日焕颜之旅', '1日ビューティーコース'],
    '3-Hour Glow': ['3시간 뷰티 코스', '3小时焕颜之旅', '3時間ビューティーコース'],
    'Full-Day Glow': ['종일 뷰티 코스', '全天焕颜之旅', '終日ビューティーコース'],

    /* ── My Day ────────────────────────────────────────────────────────── */
    'Olive Young': ['올리브영', 'Olive Young', 'オリーブヤング'],
    'Olive Young — open details': ['올리브영 — 상세 보기', 'Olive Young — 查看详情', 'オリーブヤング — 詳細を見る'],
    'Skincare run · {hood}': ['올리브영 쇼핑 · {hood}', '护肤采购 · {hood}', 'スキンケア用品の買い出し · {hood}'],
    'Skincare run': ['올리브영 쇼핑', '护肤采购', 'スキンケア用品の買い出し'],
    '{n} min': ['{n}분', '{n}分钟', '{n}分'],
    '{n} stops · {range}': ['{n}곳 · {range}', '{n}站 · {range}', '{n}か所 · {range}'],
    '{n} stop · {range}': ['{n}곳 · {range}', '{n}站 · {range}', '{n}か所 · {range}'],
    'Copy all {n} Korean DMs': ['한국어 예약 DM {n}개 모두 복사', '一键复制 {n} 条韩语预约私信', '{n}件の韓国語予約DMをコピー'],
    'Browse all {n} in {hood}': ['{hood} {n}곳 전체 보기', '查看{hood}全部 {n} 家', '{hood}の全{n}店舗を見る'],
    'Taxi card (Korean)': ['택시 카드 (한국어)', '出租车卡片（韩语）', 'タクシーカード（韓国語）'],
    'All {n} Korean DMs copied — swap [이름] for your name': ['한국어 DM {n}개를 복사했어요 — [이름]을 본인 이름으로 바꿔 주세요', '已复制全部 {n} 条韩语私信 — 请把 [이름] 换成你的名字', '韓国語DM {n}件をコピーしました — [이름] を自分の名前に変えてください'],
    'Korean DM copied — swap [이름] for your name': ['한국어 DM을 복사했어요 — [이름]을 본인 이름으로 바꿔 주세요', '已复制韩语私信 — 请把 [이름] 换成你的名字', '韓国語DMをコピーしました — [이름] を自分の名前に変えてください'],

    /* ── Plan sheet ────────────────────────────────────────────────────── */
    'Plan your day': ['일정 짜기', '规划你的一天', 'プランを立てる'],
    'Where you’re staying and how long you have — your feed and My Day update right away.': ['머무는 동네와 남은 시간을 고르면 피드와 내 일정이 바로 바뀌어요.', '选择你住的商圈和可用时间，首页推荐和我的行程会立即更新。', '滞在エリアと使える時間を選ぶと、フィードとマイプランがすぐに更新されます。'],
    'Close plan': ['일정 닫기', '关闭规划', 'プランを閉じる'],
    'Neighbourhood': ['동네', '商圈', 'エリア'],
    'How long you have': ['남은 시간', '可用时长', '使える時間'],
    'Popular': ['인기', '热门', '人気'],
    '{n} stops · {dur}': ['{n}곳 · {dur}', '{n}站 · {dur}', '{n}か所 · {dur}'],
    'See my {hood} · {dur} plan': ['{hood} · {dur} 일정 보기', '查看我的{hood} · {dur}行程', '{hood}・{dur}を表示'],

    /* ── Explore + Filter sheet ────────────────────────────────────────── */
    'Back': ['뒤로', '返回', '戻る'],
    '{hood} salons': ['{hood} 살롱', '{hood}沙龙', '{hood}のサロン'],
    'All Seoul salons': ['서울 전체 살롱', '首尔全部沙龙', 'ソウル全店舗'],
    'Search salons or treatments': ['살롱이나 시술 검색', '搜索沙龙或项目', 'サロンやメニューを検索'],
    'Search salons': ['살롱 검색', '搜索沙龙', 'サロンを検索'],
    'Filter': ['필터', '筛选', '絞り込み'],
    'Filter · {n}': ['필터 · {n}', '筛选 · {n}', '絞り込み · {n}'],
    'Try a different word or clear the filters.': ['다른 검색어를 입력하거나 필터를 지워 보세요.', '换个关键词，或清除筛选条件。', '別のキーワードで検索するか、フィルターをクリアしてください。'],
    'Close filters': ['필터 닫기', '关闭筛选', '絞り込みを閉じる'],
    'Treatment': ['시술', '项目', 'メニュー'],
    'Booking': ['예약', '预约', '予約'],
    'Online booking': ['온라인 예약', '在线预约', 'オンライン予約'],
    'English OK': ['영어 가능', '英语服务', '英語対応'],
    'Sort by': ['정렬', '排序', '並び替え'],
    'Recommended': ['추천순', '推荐', 'おすすめ順'],
    'Most popular': ['인기순', '最受欢迎', '人気順'],
    'A–Z': ['A–Z', 'A–Z', 'A–Z'],
    'Show {n} salons': ['{n}곳 보기', '查看 {n} 家沙龙', '{n}店舗を見る'],
    'All': ['전체', '全部', 'すべて'],

    /* ── PDP ───────────────────────────────────────────────────────────── */
    'Close details': ['상세 닫기', '关闭详情', '詳細を閉じる'],
    '{cat} · {min} min': ['{cat} · {min}분', '{cat} · {min}分钟', '{cat} · {min}分'],
    'Price': ['가격', '价格', '料金'],
    'Quoted in DM': ['DM에서 안내', '私信报价', 'DMで案内'],
    'Korean DM': ['한국어 DM', '韩语私信', '韓国語DM'],
    'Replace [이름] with your name. The date is set for next week.': ['[이름]을 본인 이름으로 바꿔 주세요. 날짜는 다음 주로 잡혀 있어요.', '请把 [이름] 换成你的名字。日期默认是下周。', '[이름] を自分の名前に変えてください。日付は来週に設定されています。'],
    'Copy Korean DM': ['한국어 DM 복사', '复制韩语私信', '韓国語DMをコピー'],
    'Book': ['예약', '预约', '予約'],
    'Instagram': ['Instagram', 'Instagram', 'Instagram'],
    'Map': ['지도', '地图', '地図'],
    'Change this slot': ['이 자리 변경', '更换这一站', 'この枠を変更'],
    'Put this in My Day': ['내 일정에 담기', '加入我的行程', 'マイプランに追加'],
    'Planner only — the salon quotes its own price in the DM.': ['플래너일 뿐이에요. 가격은 살롱이 DM에서 직접 안내해요.', '仅提供行程规划，价格由沙龙在私信中告知。', 'プランのみ。料金はサロンがDMで案内します。'],
    'Nearest store': ['가까운 매장', '最近门店', '最寄り店舗'],
    'No booking needed': ['예약 필요 없음', '无需预约', '予約不要'],
    'Open in Map': ['지도에서 열기', '在地图中打开', '地図で開く'],
    'Skincare run — nothing you buy here needs washing off.': ['올리브영 쇼핑 — 여기서 산 건 씻어낼 필요 없는 것들이에요.', '护肤采购 — 在这里买的东西都不需要洗掉。', 'スキンケア用品の買い出し — ここで買うものは洗い流す必要のないものばかり。'],
    'Bring your passport for the tax refund at the counter.': ['계산대에서 택스 리펀드 받으려면 여권을 챙겨 가세요.', '退税需要到柜台办理，请带上护照。', '免税手続きはカウンターなので、パスポートを持って行きましょう。'],

    /* ── Change-slot picker ────────────────────────────────────────────── */
    'Close salon picker': ['살롱 선택 닫기', '关闭沙龙选择', 'サロン選択を閉じる'],
    'Shuffle': ['셔플', '随机换一家', 'シャッフル'],
    'Change {cat}': ['{cat} 변경', '更换{cat}', '{cat}を変更'],
    'Your {time} slot — pick another salon, the rest of your day stays.': ['{time} 자리예요 — 다른 살롱을 골라도 나머지 일정은 그대로예요.', '你 {time} 的这一站 — 换一家沙龙，其他行程不变。', '{time} の枠 — 別のサロンを選んでも、ほかの予定はそのままです。'],
    'In {hood}': ['{hood}', '{hood}', '{hood}'],
    'Other neighbourhoods': ['다른 동네', '其他商圈', '他のエリア'],
    'My Day updated — {name} at {time}': ['내 일정을 바꿨어요 — {time} {name}', '我的行程已更新 — {time} {name}', 'マイプランを更新しました — {time} {name}'],
    'No other salon to shuffle to yet.': ['아직 바꿀 만한 다른 살롱이 없어요.', '暂时没有其他可替换的沙龙。', 'まだ他に替えられるサロンがありません。'],
    'Shuffled — {name}': ['바꿨어요 — {name}', '已随机更换 — {name}', 'シャッフルしました — {name}'],

    /* ── Taxi sheet (card body stays Korean for the driver) ────────────── */
    'Show your taxi driver': ['택시 기사님께 보여 주세요', '出示给出租车司机', 'タクシー運転手に見せる'],
    'Hold the screen up from the passenger seat.': ['조수석에서 화면을 들어 보여 주세요.', '坐在副驾驶位时举起屏幕给司机看。', '助手席から画面を見せてください。'],
    'Close taxi card': ['택시 카드 닫기', '关闭出租车卡片', 'タクシーカードを閉じる'],
    'Choose the destination': ['목적지 선택', '选择目的地', '目的地を選ぶ'],
    'Each stop shows the salon’s Korean name and its nearest station.': ['각 정류장마다 살롱의 한국어 이름과 가까운 역을 보여 줘요.', '每一站都会显示沙龙的韩文名称和最近的地铁站。', '各スポットの韓国語の店名と最寄り駅を表示します。'],

    /* ── Haetae ────────────────────────────────────────────────────────── */
    'Haetae': ['해태', 'Haetae', 'Haetae'],
    'Quick prompts': ['빠른 질문', '快捷提问', 'クイック質問'],
    'Neighbourhood and time': ['동네와 시간', '商圈和时间', 'エリアと時間'],
    'Ask Haetae': ['해태에게 묻기', '向 Haetae 提问', 'Haetaeに質問'],
    'Send': ['보내기', '发送', '送信'],
    'Main': ['메인', '主导航', 'メイン'],
    'Discover': ['탐색', '发现', '探索'],
    'My Day': ['내 일정', '我的行程', 'マイプラン'],
    'Seongsu · 4 hours': ['성수 · 4시간', '圣水洞 · 4小时', '聖水 · 4時間'],
    'Hongdae · half day': ['홍대 · 반나절', '弘大 · 半天', 'ホンデ · 半日'],
    'Skincare only': ['스킨케어만', '只做护肤', 'スキンケアだけ'],
    'Hi, I’m Haetae. Tell me where you’re staying and how long you have.': ['안녕하세요, <strong>해태</strong>예요. <strong>어디에 머무는지</strong>와 <strong>시간이 얼마나 있는지</strong> 알려 주세요.', '你好，我是 <strong>Haetae</strong>。告诉我你<strong>住在哪个商圈</strong>、<strong>有多少时间</strong>。', 'こんにちは、<strong>Haetae</strong> です。<strong>滞在エリア</strong>と<strong>使える時間</strong>を教えてください。'],
    'Tell me a neighbourhood and how long you have — for example “Seongsu, 4 hours”.': ['<strong>동네</strong>와 <strong>시간</strong>을 알려 주세요 — 예: “성수, 4시간”.', '告诉我<strong>商圈</strong>和<strong>可用时间</strong>——例如“圣水洞，4小时”。', '<strong>エリア</strong>と<strong>使える時間</strong>を教えてください — 例：「聖水、4時間」。'],
    'I couldn’t find salons for that in <strong>{hood}</strong> yet. Try “Seongsu · half day” or another treatment.': ['<strong>{hood}</strong>에는 아직 그 조건에 맞는 살롱이 없어요. “성수 · 반나절”이나 다른 시술로 찾아보세요.', '<strong>{hood}</strong>暂时没有符合条件的沙龙。试试“圣水洞 · 半日游”或其他项目。', '<strong>{hood}</strong>にはまだ該当するサロンがありません。「聖水 · 半日プラン」や別のメニューで試してみてください。'],
    'Here’s a Korean DM for <strong>{name}</strong> ({hood}).': ['<strong>{name}</strong> ({hood})에 보낼 한국어 DM이에요.', '这是发给 <strong>{name}</strong>（{hood}）的韩语私信。', '<strong>{name}</strong>（{hood}）に送る韓国語DMです。'],
    '<strong>{hood} · {dur}</strong> — {n} stops, {range}:': ['<strong>{hood} · {dur}</strong> — {n}곳, {range}:', '<strong>{hood} · {dur}</strong> — {n}站，{range}：', '<strong>{hood} · {dur}</strong> — {n}か所、{range}：'],
    '<strong>{hood} · {dur}</strong> — {n} stop, {range}:': ['<strong>{hood} · {dur}</strong> — {n}곳, {range}:', '<strong>{hood} · {dur}</strong> — {n}站，{range}：', '<strong>{hood} · {dur}</strong> — {n}か所、{range}：'],
    'Korean DM · {name} · {time}': ['한국어 DM · {name} · {time}', '韩语私信 · {name} · {time}', '韓国語DM · {name} · {time}'],
    'Add to My Day': ['내 일정에 담기', '加入我的行程', 'マイプランに追加'],
    'Ask Haetae for a plan first.': ['먼저 해태에게 일정을 물어봐 주세요.', '先向 Haetae 要一份行程吧。', 'まず Haetae にプランを聞いてください。'],
    'Added to My Day — {n} stops': ['내 일정에 담았어요 — {n}곳', '已加入我的行程 — {n}站', 'マイプランに追加しました — {n}か所'],
    'Added to My Day — {n} stop': ['내 일정에 담았어요 — {n}곳', '已加入我的行程 — {n}站', 'マイプランに追加しました — {n}か所'],

    /* ── v6 · 4-tab shell ─────────────────────────────────────────────── */
    'Home': ['홈', '首页', 'ホーム'],
    'Search': ['검색', '搜索', '検索'],
    'My Plan': ['일정', '行程', 'プラン'],
    'Settings': ['설정', '设置', '設定'],
    'Close': ['닫기', '关闭', '閉じる'],

    /* ── v6 · Home modular route builder ─────────────────────────────── */
    'Seoul K-beauty planner': ['서울 K-뷰티 플래너', '首尔 K-Beauty 规划', 'ソウル Kビューティープランナー'],
    'Build your glow day': ['글로우 데이를 조립해 보세요', '拼出你的闪耀一天', '輝く一日を組み立てよう'],
    'Pick a neighbourhood, switch treatments on, and swap any salon — your route assembles itself.': ['동네를 고르고, 원하는 시술을 톡톡 켜고, 샵만 바꿔 보세요 — 루트가 알아서 조립돼요.', '选商圈、点开想做的项目、随时换沙龙——路线会自动拼好。', 'エリアを選んでメニューをポンとオン、サロンはいつでも入れ替え——ルートが自動で組み上がります。'],
    'Where you want to spend the day': ['하루를 보낼 동네를 골라요', '选一个待一天的地方', '一日を過ごすエリアを選択'],
    'Treatments': ['시술', '项目', 'メニュー'],
    'Tap to switch treatment modules on or off': ['원하는 시술 모듈을 톡톡 켜고 끄세요', '点一下就能开关项目模块', 'メニューをタップでオン・オフ'],
    'Your route': ['내 루트', '你的路线', 'あなたのルート'],
    'No treatments on yet.': ['아직 켠 시술이 없어요.', '还没有开启任何项目。', 'まだメニューがオフです。'],
    'Switch one on above and your first stop appears here.': ['위에서 시술을 하나 켜면 첫 번째 스텝이 여기에 나타나요.', '在上面开启一个项目，第一站就会出现在这里。', '上でメニューをオンにすると、最初のステップがここに表示されます。'],
    '{n} min · {c} salon': ['{n}분 · {c}곳', '{n}分钟 · {c}家', '{n}分 · {c}店舗'],
    '{n} min · {c} salons': ['{n}분 · {c}곳', '{n}分钟 · {c}家', '{n}分 · {c}店舗'],
    'Change shop': ['샵 바꾸기', '换一家沙龙', 'サロンを変える'],
    'Change shop — {cat}': ['{cat} 샵 바꾸기', '更换{cat}沙龙', '{cat} のサロンを変える'],
    'Save to My Plan · Copy DMs': ['내 일정에 저장 · DM 복사', '保存到我的行程 · 复制私信', 'プランに保存・DMコピー'],
    'Update My Plan · Copy DMs': ['내 일정 업데이트 · DM 복사', '更新我的行程 · 复制私信', 'プランを更新・DMコピー'],
    'Saved to My Plan — {n} stops': ['내 일정에 저장했어요 — {n}곳', '已保存到我的行程 — {n} 站', 'プランに保存しました — {n}か所'],
    'My Plan updated — {n} stops': ['일정을 업데이트했어요 — {n}곳', '行程已更新 — {n} 站', 'プランを更新しました — {n}か所'],
    'Switch on at least one treatment first.': ['시술을 하나 이상 켜 주세요.', '请先开启至少一个项目。', 'メニューを1つ以上オンにしてください。'],
    'Added — {cat} · {name} at {time}': ['{cat} 켬 — {name} · {time}', '已开启 {cat} — {name} · {time}', '{cat} をオン — {name}・{time}'],
    'Removed — {cat}': ['{cat} 끔', '已关闭 {cat}', '{cat} をオフにしました'],
    '{hood} — {n} stops matched': ['{hood} — {n}곳 매칭', '{hood} — 已匹配 {n} 站', '{hood} — {n}か所がマッチ'],
    'Soon': ['준비 중', '即将上线', '準備中'],

    /* ── v6.2 region rail + category shop sheet ────────────────────────── */
    'Tap a treatment to pick a salon · use the circle to switch it on or off': ['시술을 누르면 샵을 고르고, 오른쪽 동그라미로 켜고 꺼요', '点项目选沙龙，点右侧圆圈开关', 'メニューをタップしてサロン選択、右の丸でオン・オフ'],
    'Pick a salon': ['샵 고르기', '选一家沙龙', 'サロンを選ぶ'],
    'Close salon list': ['샵 목록 닫기', '关闭沙龙列表', 'サロン一覧を閉じる'],
    'Search salons, stations, keywords...': ['샵 이름, 역, 키워드 검색...', '搜索沙龙、车站、关键词...', 'サロン名・駅・キーワードで検索...'],
    'Search salons, stations, keywords': ['샵 이름, 역, 키워드 검색', '搜索沙龙、车站、关键词', 'サロン名・駅・キーワードで検索'],
    'Most reviewed': ['리뷰 많은 순', '评价最多', 'レビューが多い順'],
    'Top rated': ['평점 순', '评分最高', '評価が高い順'],
    'Name A–Z': ['이름 순', '名称排序', '名前順'],
    'Selected': ['선택됨', '已选', '選択中'],
    '{n} reviews': ['리뷰 {n}', '评价 {n}', 'レビュー {n}'],
    'No salons match your search.': ['검색 결과가 없어요.', '没有符合的沙龙。', '該当するサロンがありません。'],
    'Choose a {cat} salon — {name}': ['{cat} 샵 고르기 — {name}', '选择{cat}沙龙 — {name}', '{cat} のサロンを選ぶ — {name}'],
    'Switch {cat} on': ['{cat} 켜기', '开启{cat}', '{cat} をオン'],
    'Switch {cat} off': ['{cat} 끄기', '关闭{cat}', '{cat} をオフ'],
    '{cat} on — {name} added at {time}': ['{cat} 켜짐 — {name}, {time}에 추가했어요', '已开启{cat} — {name} 加入 {time} 行程', '{cat} をオン — {name} を {time} に追加しました'],
    '{area} is still being curated — nearby {parent} favourites fill your route for now.': ['{area} — 아직 큐레이션 중이에요. 가까운 {parent} 인기 샵으로 루트를 채워 드려요.', '{area} 还在整理中 — 先用附近的 {parent} 人气沙龙填满行程。', '{area} はキュレーション中 — 近くの {parent} の人気サロンでルートを補います。'],
    '{area} is still being curated — its {n} own salons plus nearby {parent} favourites fill your route.': ['{area} — 아직 큐레이션 중이에요. 전용 샵 {n}곳과 가까운 {parent} 인기 샵을 함께 보여드려요.', '{area} 还在整理中 — 用 {n} 家专属沙龙加上附近 {parent} 的人气沙龙填满行程。', '{area} はキュレーション中 — 専用サロン{n}店と近くの{parent}の人気サロンでルートを補います。'],
    'No {cat} salons in {area} yet — showing popular {parent} salons nearby.': ['{area}에는 아직 {cat} 샵이 없어요 — 가까운 {parent} 인기 샵을 함께 보여드려요.', '{area} 还没有{cat}沙龙 — 为你展示附近的 {parent} 人气沙龙。', '{area} にはまだ{cat}のサロンがないため、近くの{parent}の人気サロンを表示しています。'],
    'Coming soon': ['준비 중', '即将上线', '準備中'],
    'Coming soon — no salons listed for this yet.': ['아직 준비 중인 시술이에요. 이 시술의 살롱은 곧 추가될게요.', '这个项目还在准备中，相关沙龙即将上线。', 'このメニューは準備中です。サロンは近日追加予定です。'],
    'Skin Care': ['스킨케어', '护肤', 'スキンケア'],
    'Lash & Brow': ['속눈썹 & 브로우', '美睫 & 眉形', 'まつげ・眉'],
    'K-Pop Hair': ['K-Pop 헤어', 'K-Pop 发型', 'K-POPヘア'],

    /* ── v6 · Search ──────────────────────────────────────────────────── */
    'Add {name} to My Plan': ['{name} 내 일정에 추가', '将 {name} 添加到我的行程', '{name} をプランに追加'],
    'In My Plan — {name}': ['{name} — 내 일정에 있음', '{name} — 已在行程中', '{name} — プランに追加済み'],
    '✓ In plan': ['✓ 일정에 있음', '✓ 已在行程', '✓ プラン済み'],
    'In My Plan': ['내 일정에 있음', '已在行程中', 'プランに追加済み'],
    '+ Add to My Plan': ['+ 내 일정에 추가', '+ 添加到我的行程', '+ プランに追加'],
    'Added to My Plan — {name} at {time}': ['내 일정에 추가했어요 — {name} · {time}', '已添加到我的行程 — {name} · {time}', 'プランに追加しました — {name}・{time}'],
    'Added to My Plan — {name} at {time} · plan moved to {hood}': ['내 일정에 추가했어요 — {name} · {time} · 일정 동네가 {hood}(으)로 바뀌었어요', '已添加到我的行程 — {name} · {time} · 行程已切换到 {hood}', 'プランに追加しました — {name}・{time}・プランは {hood} に移動'],
    'Already in My Plan — {name} at {time}': ['이미 내 일정에 있어요 — {name} · {time}', '已在你的行程中 — {name} · {time}', 'すでにプランにあります — {name}・{time}'],
    'Online booking · Instagram DM': ['온라인 예약 · 인스타그램 DM', '在线预约 · Instagram 私信', 'オンライン予約・Instagram DM'],
    'Instagram DM': ['인스타그램 DM', 'Instagram 私信', 'Instagram DM'],
    'Via Naver Map': ['네이버 지도로 확인', '通过 Naver 地图', 'Naver マップで確認'],
    'Location': ['위치', '位置', '場所'],

    /* ── v6 · My Plan ─────────────────────────────────────────────────── */
    'Nothing saved yet.': ['아직 저장된 일정이 없어요.', '还没有保存的行程。', 'まだ保存されたプランがありません。'],
    'Assemble a route on Home and save it — or add a salon from Search.': ['홈에서 루트를 조립해 저장하거나, 검색에서 마음에 드는 살롱을 추가해 보세요.', '在首页拼一条路线并保存，或在搜索里添加沙龙。', 'ホームでルートを組んで保存するか、検索からサロンを追加してください。'],
    'Build a route on Home': ['홈에서 루트 짜기', '去首页拼路线', 'ホームでルートを作る'],
    'Copy DM': ['DM 복사', '复制私信', 'DMコピー'],
    'Remove': ['빼기', '移除', '外す'],
    'Remove {name}': ['{name} 빼기', '移除 {name}', '{name} を外す'],
    'Removed {name} from My Plan': ['{name} — 내 일정에서 뺐어요', '已从行程中移除 {name}', '{name} をプランから外しました'],
    'Route updated — {name} at {time}': ['루트를 바꿨어요 — {name} · {time}', '路线已更新 — {name} · {time}', 'ルートを変更しました — {name}・{time}'],
    'Taxi card for your driver (Korean)': ['기사님용 한국어 택시 카드', '给司机的韩语出租车卡', '運転手向け韓国語タクシーカード'],

    /* ── v6 · Settings ────────────────────────────────────────────────── */
    'Guide': ['가이드', '攻略', 'ガイド'],
    'Seoul Beauty Guide': ['서울 뷰티 가이드', '首尔美妆攻略', 'ソウル ビューティーガイド'],
    'Neighbourhood guides, tips and etiquette': ['동네 가이드, 팁, 예절', '商圈攻略、小贴士与礼仪', 'エリアガイド・ヒント・マナー'],
    'About': ['앱 정보', '关于', 'このアプリについて'],
    'Service info': ['서비스 안내', '服务说明', 'サービスについて'],
    'How Glow Day Seoul works': ['Glow Day Seoul 사용 방법', 'Glow Day Seoul 怎么用', 'Glow Day Seoul の使い方'],
    'Data & sources': ['데이터 출처', '数据来源', 'データ出典'],
    '107 salons, ratings and links': ['살롱 107곳, 평점과 링크', '107 家沙龙、评分与链接', 'サロン107店・評価・リンク'],
    'Rated on listing': ['평점이 있는 살롱', '有评分的沙龙', '評価のあるサロン'],
    'Glow Day Seoul is a free planner for a K-beauty day in Seoul. Choose a neighbourhood, switch treatment modules on, swap any salon, and copy Korean booking messages written for each salon.': ['Glow Day Seoul은 서울 K-뷰티 하루 일정을 짜 주는 무료 플래너예요. 동네를 고르고, 시술 모듈을 켜고 끄고, 샵을 바꾼 뒤 각 살롱에 맞게 써 둔 한국어 예약 DM을 복사할 수 있어요.', 'Glow Day Seoul 是一款免费的首尔韩妆一日行程规划工具。选商圈、开关项目模块、更换沙龙，再复制为每家沙龙写好的韩语预约私信。', 'Glow Day Seoul はソウルのKビューティー1日プランを組む無料プランナーです。エリアを選び、メニューをオン・オフし、サロンを替えて、各サロン向けの韓国語予約DMをコピーできます。'],
    'Nothing is booked or paid here. Send each Korean DM to the salon on Instagram or its booking page — the salon confirms price and availability itself.': ['여기서 예약하거나 결제하는 건 없어요. 복사한 한국어 DM을 인스타그램이나 예약 페이지로 살롱에 보내면, 가격과 가능 시간은 살롱이 직접 확인해 줘요.', '这里不预约也不收款。把复制好的韩语私信通过 Instagram 或预约页面发给沙龙，价格和时段由沙龙直接确认。', 'ここでの予約・決済はありません。コピーした韓国語DMをInstagramか予約ページでサロンに送ると、料金と空き時間はサロンが確認してくれます。'],
    'The date in every DM is set to one week from today, and [이름] is where your name goes.': ['모든 DM의 날짜는 오늘부터 일주일 뒤로 되어 있고, [이름] 자리에 본인 이름을 넣으면 돼요.', '每条私信的日期默认是一周后，[이름] 处填上你的名字即可。', 'DMの日付は今日から1週間後に設定されていて、[이름] に自分の名前を入れてください。'],
    '107 salons across four neighbourhoods: Seongsu, Hongdae, Myeongdong and Gangnam (catalogue updated December 2026).': ['성수·홍대·명동·강남 4개 동네 살롱 107곳 (2026년 12월 카탈로그 기준).', '圣水、弘大、明洞、江南四个商圈共 107 家沙龙（目录更新于 2026 年 12 月）。', '聖水・ホンデ・明洞・江南の4エリア、サロン107店（2026年12月時点のカタログ）。'],
    '107 salons across four main neighbourhoods — Seongsu, Hongdae, Myeongdong and Gangnam — plus focused areas inside them (Apgujeong · Cheongdam, Sinsa · Garosu-gil) matched by station (catalogue updated December 2026).': ['성수·홍대·명동·강남 4개 큰 동네의 살롱 107곳과, 역 기준으로 나눈 세부 권역(압구정·청담, 신사·가로수길)을 함께 담았어요 (2026년 12월 카탈로그 기준).', '圣水、弘大、明洞、江南四大商圈共 107 家沙龙，并按车站细分为狎鸥亭·清潭、新沙·林荫路等区域（目录更新于 2026 年 12 月）。', '聖水・ホンデ・明洞・江南の4エリアのサロン107店に加え、駅をもとに細分化したエリア（アプグジョン・チョンダム、シンサ・カロスギル）を収録（2026年12月時点のカタログ）。'],
    'Ratings appear only where a listing has them (sourced from Creatrip). No rating, review count or photo is made up.': ['평점은 목록에 있는 살롱만 표시해요(출처: 크리에이트립). 평점, 리뷰 수, 사진을 지어내는 일은 없어요.', '只有列表里带评分的沙龙才显示评分（来源：Creatrip）。不会编造评分、评论数或照片。', '評価は掲載があるサロンのみ表示します（出典：Creatrip）。評価・レビュー数・写真をでっち上げることはありません。'],
    'Links go to each salon’s own Instagram or booking page. Treatment durations are typical values by treatment type, and walking gaps are 15 minutes with a 60-minute break before the third stop.': ['링크는 각 살롱의 인스타그램이나 예약 페이지로 연결돼요. 시술 시간은 시술 종류별 일반적인 값이고, 이동 시간은 15분, 세 번째 스텝 전에는 60분 휴식이 들어가요.', '链接会前往各家沙龙自己的 Instagram 或预约页面。项目时长按项目类型取常见值，步行间隔 15 分钟，第三站前留 60 分钟休息。', 'リンクは各サロンのInstagramまたは予約ページにつながります。施術時間はメニュー別の目安で、移動は15分、3つ目の前には60分の休憩が入ります。'],
    'Your language, plan and choices stay in this browser; the only cookie remembers the intro splash for 24 hours.': ['언어, 일정, 선택은 이 브라우저에만 저장돼요. 쿠키는 스플래시를 24시간 기억하는 용도 하나뿐이에요.', '语言、行程和选择只保存在这个浏览器里；唯一的 Cookie 只用来记住开场画面 24 小时。', '言語・プラン・選択はこのブラウザにのみ保存されます。Cookie はスプラッシュを24時間記憶するためだけのものです。']
  };

  /* ── shop one-liners (KV `note`) ─────────────────────────────────────── */
  var NOTE4 = {
    '15-step head spa at a styling bar; luggage storage available.': ['스타일링 바에서 받는 15단계 헤드스파, 짐 보관 가능.', '造型吧内的15步头疗，可寄存行李。', 'スタイリングバーで受ける15ステップのヘッドスパ。荷物預かりあり。'],
    '1:1 makeup matched to your skin tone and colour.': ['피부 톤과 컬러에 맞춘 1:1 메이크업.', '根据肤色和个人色彩定制的1对1化妆。', '肌色とパーソナルカラーに合わせたマンツーマンメイク。'],
    '1:1 scalp diagnosis; fixed prices, English spoken.': ['1:1 두피 진단, 정찰제, 영어 가능.', '1对1头皮诊断，明码标价，可用英语沟通。', 'マンツーマンの頭皮診断、固定料金、英語対応。'],
    '30-minute ID and profile photos, same-day pickup.': ['30분 증명사진·프로필 사진, 당일 수령.', '30分钟证件照和形象照，当天取件。', '30分の証明写真・プロフィール写真、当日受け取り。'],
    '8- or 16-step head spa at a hair salon near Exit 4.': ['4번 출구 근처 미용실에서 8단계 또는 16단계 헤드스파.', '4号出口附近的美发店，8步或16步头疗。', '4番出口近くのヘアサロンで8ステップまたは16ステップのヘッドスパ。'],
    'AI scalp analysis and step-by-step head spa.': ['AI 두피 분석과 단계별 헤드스파.', 'AI头皮分析加分步骤头疗。', 'AI頭皮分析とステップ別ヘッドスパ。'],
    'Adjective-card portraits with 1:1 retouching.': ['형용사 카드로 콘셉트를 잡는 프로필 사진, 1:1 보정.', '用形容词卡片定风格的形象照，1对1精修。', '形容詞カードで撮るプロフィール写真、マンツーマンレタッチ。'],
    'Adjective-card portraits; ID, colour background and light options.': ['형용사 카드 프로필 사진, 증명사진·컬러 배경·조명 선택 가능.', '形容词卡片形象照，可选证件照、彩色背景和灯光。', '形容詞カードのプロフィール写真。証明写真・カラーの背景・ライトを選択可能。'],
    'Aromatic ritual; ask for the short course.': ['아로마 리추얼, 짧은 코스도 있어요.', '芳香疗法护理，可询问短时课程。', 'アロマのリチュアル。ショートコースもあります。'],
    'Big, busy studio a step from Exit 10.': ['10번 출구 바로 앞, 크고 활기찬 스튜디오.', '10号出口旁的大型人气工作室。', '10番出口すぐの広くてにぎやかなスタジオ。'],
    'Boutique palette deck to take home.': ['부티크 감성의 퍼스널컬러 팔레트 카드를 집에 가져갈 수 있어요.', '可带走的精品色彩卡。', 'ブティック仕様のパレットカードを持ち帰り。'],
    'Bright portraits, quick turnaround.': ['밝은 느낌의 프로필 사진, 빠른 작업.', '明亮风格形象照，出片快。', '明るい印象のプロフィール写真、仕上がりが早い。'],
    'Calm studio, natural finish, no upsell.': ['차분한 스튜디오, 자연스러운 마무리, 추가 판매 없음.', '安静的工作室，自然妆效，不推销。', '落ち着いたスタジオ、自然な仕上がり、追加販売なし。'],
    'Celebrity hair and makeup studio in Cheongdam.': ['청담의 연예인 담당 헤어·메이크업 스튜디오.', '清潭洞明星御用发型化妆工作室。', 'チョンダムの芸能人御用達ヘア&メイクスタジオ。'],
    'Celebrity-favourite premium head spa with private rooms.': ['연예인들이 즐겨 찾는 프라이빗 룸 프리미엄 헤드스파.', '明星青睐的包间式高端头疗。', '芸能人にも人気の個室プレミアムヘッドスパ。'],
    'Celebrity-trained artist; daily and idol hair and makeup.': ['연예인 전담 아티스트의 데일리·아이돌 헤어·메이크업.', '明星培训出身的化妆师，擅长日常妆和偶像造型。', '芸能人を担当してきたアーティストによる日常・アイドルヘアメイク。'],
    'Clean gel work, two minutes from Ttukseom.': ['깔끔한 젤 시술, 뚝섬역에서 2분.', '干净利落的凝胶美甲，距纛岛站2分钟。', '丁寧なジェル施術、トゥクソム駅から2分。'],
    'Cleanest cheap gel: one colour, no fuss.': ['가성비 좋고 깔끔한 원컬러 젤, 군더더기 없음.', '便宜又干净的单色凝胶美甲，省心。', '安くてきれいなワンカラージェル、手間なし。'],
    'Colour analysis with styling help and shopping picks.': ['스타일링 조언과 쇼핑 추천까지 해 주는 컬러 진단.', '附穿搭建议和购物推荐的个人色彩诊断。', 'スタイリング相談とショッピング提案付きのカラー診断。'],
    'Colour and body-type analysis with a detailed report.': ['컬러와 체형 분석을 상세 리포트와 함께.', '个人色彩与体型分析，附详细报告。', 'カラーと骨格タイプを詳しいレポート付きで分析。'],
    'Colour plus body-shape analysis; good-value first visit.': ['컬러와 체형 분석을 한 번에, 첫 방문 가성비 좋아요.', '色彩加体型分析，首次体验性价比高。', 'カラーと骨格分析がセット、初回お得。'],
    'Colour plus body-shape analysis; makeup lesson optional.': ['컬러와 체형 분석, 메이크업 레슨은 선택.', '色彩与体型分析，可选化妆课程。', 'カラーと骨格分析、メイクレッスンはオプション。'],
    'Colour, body type and perfume DIY in one visit.': ['컬러·체형 분석·퍼퓸 DIY를 한 번에.', '色彩、体型分析和香水DIY一次搞定。', 'カラー・骨格・香水DIYが一度に。'],
    'Custom nail art at the Apgujeong branch.': ['압구정 지점의 맞춤 네일 아트.', '狎鸥亭分店的定制美甲。', 'アプグジョン店のカスタムネイルアート。'],
    'Custom nail art; a favourite with idols and stylists.': ['맞춤 네일 아트, 아이돌과 스타일리스트들이 즐겨 찾아요.', '定制美甲，偶像和造型师的心头好。', 'カスタムネイルアート、アイドルやスタイリストにも人気。'],
    'Dedicated scalp and hair-loss centre with a 60-min head spa.': ['두피·탈모 전문 센터, 60분 헤드스파.', '头皮与脱发专门中心，60分钟头疗。', '頭皮・薄毛専門センター、60分ヘッドスパ。'],
    'Design-led gel nails; 5 min from Seoul Forest, 7 min from Ttukseom.': ['디자인이 강한 젤네일, 서울숲 5분·뚝섬 7분.', '设计感强的凝胶美甲，距首尔林5分钟、纛岛7分钟。', 'デザイン重視のジェルネイル、ソウルの森から5分・トゥクソムから7分。'],
    'Detailed nail art; book ahead.': ['정교한 네일 아트, 예약 필수.', '精致美甲，建议提前预约。', '繊細なネイルアート、事前予約を。'],
    'Editorial artist: quick hands, lovely on camera.': ['화보 같은 손길, 사진발 잘 받는 메이크업.', '杂志风化妆师，手法利落，上镜好看。', '雑誌風メイクのアーティスト。手早く、写真映え抜群。'],
    'Editorial profile photos, friendly price.': ['화보 느낌 프로필 사진, 착한 가격.', '杂志风形象照，价格友好。', '雑誌風プロフィール写真、リーズナブル。'],
    'Efficient diagnosis, printed palette to shop from.': ['빠르고 효율적인 진단, 쇼핑용 팔레트 카드 제공.', '高效诊断，附可带去购物的印刷色卡。', '効率的な診断、買い物に使えるパレットカード付き。'],
    'Fast gel one-colour or bold art, near Exit 9.': ['9번 출구 근처, 원컬러부터 과감한 아트까지 빠른 젤네일.', '9号出口附近，单色或大胆款式都能快速搞定。', '9番出口近く。ワンカラーも大胆アートもスピーディーに。'],
    'Fast, kind diagnosis, one minute from Exit 3.': ['3번 출구에서 1분, 친절하고 빠른 진단.', '3号出口1分钟，诊断快又亲切。', '3番出口から1分、親切でスピーディーな診断。'],
    'Fast, precise diagnosis with a printed palette.': ['빠르고 정확한 진단, 출력 팔레트 제공.', '快速精准的诊断，附印刷色卡。', '速くて正確な診断、印刷パレット付き。'],
    'Film-toned portraits, warm and honest.': ['필름 감성 프로필 사진, 따뜻하고 자연스러워요.', '胶片质感形象照，温暖自然。', 'フィルム風のプロフィール写真、温かく自然。'],
    'Fine-art studio portraits in Hongdae.': ['홍대의 파인아트 스튜디오 프로필.', '弘大的艺术写真工作室。', 'ホンデのファインアートスタジオ撮影。'],
    'Fixed-price gel one-colour between stops.': ['정찰제 원컬러 젤, 일정 사이에 들르기 좋아요.', '明码标价的单色凝胶美甲，适合行程间隙。', '固定料金のワンカラージェル、移動の合間に。'],
    'Focused personal colour analysis for detail-lovers.': ['디테일을 좋아한다면 집중 퍼스널컬러 진단.', '适合细节控的深度个人色彩诊断。', 'こだわり派向けのじっくりパーソナルカラー診断。'],
    'Foot bath, body scrub and head spa in central Myeongdong.': ['명동 한복판에서 족욕·바디 스크럽·헤드스파.', '明洞中心，泡脚、身体磨砂加头疗。', 'ミョンドン中心部でフットバス・ボディスクラブ・ヘッドスパ。'],
    'Friendly nail bar; walk-ins usually fine.': ['친절한 네일 바, 보통 예약 없이도 가능.', '友好的美甲店，通常可直接到店。', 'フレンドリーなネイルバー、基本は飛び込みOK。'],
    'Full-glam makeup — the evening is the point.': ['저녁이 목적이라면 풀 글램 메이크업.', '为晚上聚会准备的精致全妆。', '夜のお出かけ向けのフルグラムメイク。'],
    'Gangnam main branch; friendly, thorough diagnosis.': ['강남 본점, 친절하고 꼼꼼한 진단.', '江南总店，亲切细致的诊断。', 'カンナム本店、親切で丁寧な診断。'],
    'Gel nails, skincare and foot spa in one stop.': ['젤네일·스킨케어·풋스파를 한 번에.', '美甲、护肤和足疗一次完成。', 'ジェルネイル・スキンケア・フットスパが一度に。'],
    'Hair and makeup plus scalp care in Sinsa.': ['신사에서 헤어·메이크업과 두피 케어까지.', '新沙，发型化妆加头皮护理。', 'シンサでヘア&メイクと頭皮ケア。'],
    'Hair and makeup together, camera-ready.': ['헤어와 메이크업을 한 번에, 카메라 앞에서도 완벽하게.', '发型化妆一站搞定，直接上镜。', 'ヘアメイクをまとめて、カメラ前でも完璧。'],
    'Hair and makeup with a personal colour test included.': ['퍼스널컬러 진단이 포함된 헤어·메이크업.', '含个人色彩诊断的发型化妆。', 'パーソナルカラー診断付きのヘア&メイク。'],
    'Hair salon with professional makeup; English, Japanese, Chinese.': ['전문 메이크업이 있는 미용실, 영어·일본어·중국어 가능.', '带专业化妆的美发店，可讲英语、日语、中文。', 'プロのメイク付きヘアサロン、英語・日本語・中国語対応。'],
    'Hair, makeup and head spa; Japanese-speaking staff.': ['헤어·메이크업·헤드스파, 일본어 가능 직원.', '发型、化妆和头疗，有日语店员。', 'ヘア・メイク・ヘッドスパ、日本語対応スタッフ在籍。'],
    'Hair, makeup and studio in Dosan.': ['도산의 헤어·메이크업·스튜디오를 한 번에.', '岛山的发型、化妆和摄影一站式。', 'ドサンのヘア・メイク・スタジオ撮影。'],
    'Hand and foot gel nails, 6 min from Hapjeong Exit 6.': ['핸드·페디 젤네일, 합정 6번 출구에서 6분.', '手足凝胶美甲，距合井6号出口6分钟。', 'ハンド・フットのジェルネイル、ハプチョン6番出口から6分。'],
    'Hand-performed premium scalp care in Sinsa.': ['신사에서 손으로 직접 하는 프리미엄 두피 케어.', '新沙，纯手法高端头皮护理。', 'シンサの手技によるプレミアム頭皮ケア。'],
    'Head spa with a facial added, in Cheongdam.': ['청담에서 페이셜까지 함께 하는 헤드스파.', '清潭洞，头疗加面部护理。', 'チョンダムでヘッドスパにフェイシャルも追加。'],
    'Healing head spa a short walk from Hongik Univ. Station.': ['홍대입구역에서 걷지 얼마 안 되는 힐링 헤드스파.', '距弘大入口站步行几分钟的治愈系头疗。', 'ホンデ入口駅から少し歩いた癒し系ヘッドスパ。'],
    'Hongdae K-beauty makeup shop for daily looks.': ['데일리 메이크업을 위한 홍대 K-뷰티 메이크업 숍.', '弘大韩式美妆店，主打日常妆。', '日常メイク向けのホンデKビューティーメイクショップ。'],
    'ID and profile photos with hair and makeup on site.': ['증명사진·프로필 사진을 현장 헤어·메이크업과 함께.', '证件照和形象照，店内可当场做发型化妆。', '証明写真・プロフィール写真をヘアメイク付きで現地撮影。'],
    'ID and profile photos with same-day pickup.': ['증명사진·프로필 사진, 당일 수령.', '证件照和形象照，当天取件。', '証明写真・プロフィール写真、当日受け取り。'],
    'ID, business and concept profiles; optional hair and makeup.': ['증명사진·비즈니스·콘셉트 프로필, 헤어·메이크업은 선택.', '证件照、商务照和概念形象照，可选发型化妆。', '証明写真・ビジネス・コンセプトプロフィール、ヘアメイクはオプション。'],
    'ID, passport and concept photos with same-day retouching.': ['증명·여권·콘셉트 사진, 당일 보정.', '证件照、护照照和概念照，当天精修。', '証明・パスポート・コンセプト写真、当日レタッチ。'],
    'ID, passport and natural profile photos with careful retouching.': ['증명·여권·내추럴 프로필 사진, 꼼꼼한 보정.', '证件照、护照照和自然风形象照，精修细致。', '証明・パスポート・自然体のプロフィール写真、丁寧なレタッチ。'],
    'K-beauty clean or idol hair and makeup; colour test add-on.': ['K-뷰티 클린 또는 아이돌 헤어·메이크업, 컬러 테스트 추가 가능.', '韩式清透妆或偶像风妆发，可加色彩测试。', 'Kビューティーのクリーン系またはアイドル系ヘアメイク、カラーテスト追加可。'],
    'Large colour lab with a detailed report to take home.': ['상세 리포트를 받아 갈 수 있는 대형 컬러 랩.', '大型色彩实验室，附可带走的详细报告。', '詳しいレポートを持ち帰れる大型カラーラボ。'],
    'Large hair studio with scalp diagnosis and head spa.': ['두피 진단과 헤드스파가 있는 대형 헤어 스튜디오.', '大型美发工作室，含头皮诊断和头疗。', '頭皮診断とヘッドスパ付きの大型ヘアスタジオ。'],
    'Late-opening Myeongdong gel nail bar (11:00-22:00).': ['늦게까지 여는 명동 젤네일 바 (11:00–22:00).', '营业到很晚的明洞美甲店（11:00–22:00）。', '遅くまで営業するミョンドンのジェルネイルバー（11:00–22:00）。'],
    'Light-handed makeup at a fair price.': ['적당한 가격에 과하지 않은 메이크업.', '价格公道的清透淡妆。', '良心的な価格で軽めの仕上がりメイク。'],
    'Makeup salon in Cheongdam by Park Chul.': ['박철 원장의 청담 메이크업 살롱.', '清潭洞 Park Chul 化妆沙龙。', 'パク・チョルのチョンダムメイクサロン。'],
    'Minimal nail art, unusually precise shaping.': ['미니멀한 네일 아트, 유난히 정교한 쉐입.', '极简美甲，修型格外精准。', 'ミニマルなネイルアート、驚くほど丁寧な形の仕上げ。'],
    'Minimal, well-priced gel near Seolleung.': ['선릉 근처 가성비 좋은 미니멀 젤네일.', '宣陵附近，简约又实惠的凝胶美甲。', 'ソルルン近くのミニマルでお手頃なジェル。'],
    'Nail art and eyelash perm in a Hongdae studio.': ['홍대 스튜디오의 네일 아트와 속눈썹 펌.', '弘大工作室，美甲加睫毛烫卷。', 'ホンデのスタジオでネイルアートとまつ毛パーマ。'],
    'Nail salon by COEX Mall, Gangnam.': ['강남 코엑스몰 옆 네일 살롱.', '江南 COEX 商场旁的沙龙。', 'カンナムCOEXモール隣のネイルサロン。'],
    'Natural-light portraits that still look like you.': ['자연광 속에서도 나다운 모습 그대로.', '自然光形象照，依然像你自己。', '自然光の中でもありのままの自分らしさ。'],
    'Neighbourhood head spa near Gangnam Station.': ['강남역 근처 동네 헤드스파.', '江南站附近的社区头疗店。', 'カンナム駅近くの街のヘッドスパ。'],
    'Neutral backdrop, soft light, one good portrait.': ['무채색 배경, 부드러운 조명, 잘 나온 한 장.', '中性背景、柔和灯光，拍一张好照片。', 'ニュートラルな背景と柔らかな光で、いい一枚を。'],
    'One minute from Myeongdong Station; 1,000+ gel colours.': ['명동역에서 1분, 1,000가지 넘는 젤 컬러.', '距明洞站1分钟，有1000多种凝胶颜色。', 'ミョンドン駅から1分、1,000色以上のジェルカラー。'],
    'Opens with a proper scalp analysis.': ['제대로 된 두피 분석으로 시작.', '从正规头皮分析开始。', 'きちんとした頭皮分析からスタート。'],
    'Original in-depth method with a practical makeup lesson.': ['독자적인 심화 진단과 실용적인 메이크업 레슨.', '原创深度分析，加实用化妆课。', 'オリジナルの本格メソッドと実用的なメイクレッスン。'],
    'Passport, profile and hanbok portraits, 2F near Exit 10.': ['여권·프로필·한복 사진, 10번 출구 근처 2층.', '护照照、形象照和韩服写真，10号出口附近2楼。', 'パスポート・プロフィール・韓服写真、10番出口近くの2階。'],
    'Personal colour, image consulting and one-day certification.': ['퍼스널컬러·이미지 컨설팅·원데이 수료증.', '个人色彩、形象咨询加一日结业证书。', 'パーソナルカラー・イメージコンサル・1日認定コース。'],
    'Photo studio with makeup and hair styling.': ['메이크업과 헤어 스타일링이 있는 사진관.', '含化妆和发型造型的照相馆。', 'メイクとヘアスタイリング付きの写真館。'],
    'Photo-ready face, hair touched up too.': ['사진 잘 받는 얼굴, 헤어 손질까지.', '上镜妆容，发型也一并打理。', '写真映えする顔、ヘアも仕上げ。'],
    'Precise gel nails in a small, tidy studio.': ['작고 깔끔한 스튜디오에서 정교한 젤네일.', '小而整洁的工作室，凝胶美甲很精细。', '小さく整ったスタジオで丁寧なジェルネイル。'],
    'Premium draping, full colour report — the splurge.': ['프리미엄 드레이핑과 전체 컬러 리포트 — 아낌없이 쓰는 곳.', '高端色彩诊断，完整色彩报告——值得犒劳自己。', 'プレミアムなドレーピングと充実のカラーレポート — ここぞの出費に。'],
    'Premium film-look portraits — the splurge that shows.': ['프리미엄 필름 감성 프로필 — 티가 나는 지출.', '高端胶片感形象照——一眼看得出值得花钱。', 'プレミアムなフィルム風プロフィール — 違いが見える贅沢。'],
    'Private 1:1 hair and makeup by Cheongdam-trained designers.': ['청담에서 수련한 디자이너의 프라이빗 1:1 헤어·메이크업.', '清潭洞培训出身的设计师的私享1对1妆发。', 'チョンダムで修業したデザイナーによるプライベート1:1ヘアメイク。'],
    'Private 1:1 room for head spa and skin care.': ['헤드스파와 스킨케어를 위한 프라이빗 1:1 룸.', '头疗和护肤的私密1对1包间。', 'ヘッドスパとスキンケアのプライベート1:1ルーム。'],
    'Private 1:1 studio, one client per time slot.': ['프라이빗 1:1 스튜디오, 시간대당 한 팀만.', '私密1对1工作室，每个时段只接待一位客人。', 'プライベート1:1スタジオ、1枠につきお一人。'],
    'Profile and ID shots in half an hour.': ['30분이면 끝나는 프로필·증명사진.', '半小时拍完形象照和证件照。', '30分で終わるプロフィール・証明写真。'],
    'Profile and colour ID photos in Gangnam.': ['강남에서 프로필·컬러 증명사진.', '江南，形象照和彩色证件照。', 'カンナムでプロフィール・カラー証明写真。'],
    'Profile and colour ID photos with 1:1 retouch.': ['1:1 보정이 포함된 프로필·컬러 증명사진.', '含1对1精修的形象照和彩色证件照。', '1:1レタッチ付きのプロフィール・カラー証明写真。'],
    'Profile shots with retouching, six minutes out.': ['6분 거리, 보정이 포함된 프로필 촬영.', '6分钟路程，含精修的形象照。', '6分の距離、レタッチ付きプロフィール撮影。'],
    'Quick gel, no appointment drama.': ['예약 스트레스 없는 빠른 젤네일.', '快速美甲，不用为预约费心。', '予約の手間なしでサッとジェル。'],
    'Quiet, clinical studio by Seoul Forest.': ['서울숲 옆, 조용하고 깔끔한 스튜디오.', '首尔林旁安静整洁的工作室。', 'ソウルの森そばの静かで清潔なスタジオ。'],
    'Quietest scalp room in Apgujeong.': ['압구정에서 가장 조용한 두피 케어 룸.', '狎鸥亭最安静的头皮护理室。', 'アプグジョンで最も静かな頭皮ケアルーム。'],
    'Reliable full scalp treatment, three minutes out.': ['3분 거리, 믿음직한 풀 두피 케어.', '3分钟路程，靠谱的全套头皮护理。', '3分の距離、安心のフル頭皮ケア。'],
    'Scalp specialist: cleaning, scaling and hair-loss care.': ['두피 전문: 클렌징, 각질 케어, 탈모 케어.', '头皮专家：清洁、去角质和防脱护理。', '頭皮専門：クレンジング・角質ケア・薄毛ケア。'],
    'Scalp-first hair lab with 15- and 18-step head spa courses.': ['두피부터 챙기는 헤어 랩, 15·18단계 헤드스파 코스.', '从头皮开始的发质实验室，15步和18步头疗课程。', '頭皮から整えるヘアラボ、15・18ステップのヘッドスパコース。'],
    'Seasonal gel art and extensions, 210 m from Ttukseom Station.': ['계절 네일 아트와 연장, 뚝섬역에서 210m.', '季节款美甲和延长甲，距纛岛站210米。', '季節のネイルアートとエクステ、トゥクソム駅から210m。'],
    'Signature relaxing head spa and head bath, 3 min from Exit 4.': ['4번 출구에서 3분, 시그니처 릴랙싱 헤드스파·헤드 배스.', '距4号出口3分钟，招牌放松头疗和头部浴。', '4番出口から3分、看板メニューのリラックスヘッドスパとヘッドバス。'],
    'Sihyunhada portraits at the Gangnam studio.': ['강남 지점의 시현하다 스타일 프로필.', '江南分店的 Sihyunhada 风格形象照。', 'カンナム店のシヒョンハダ風プロフィール写真。'],
    'Soft everyday finish, session-based room.': ['부드러운 데일리 마무리, 예약제 단독 룸.', '柔和日常妆效，按时段预约的独立空间。', 'やわらかな日常仕上げ、予約制の個室。'],
    'Spa-grade rooms, long ritual, top price band.': ['스파급 룸에서 하는 긴 리추얼, 최상위 가격대.', 'SPA 级房间，长时间护理，价格属最高档。', 'スパ級の個室で長めのリチュアル、最上位価格帯。'],
    'Starts with a proper scalp reading.': ['제대로 된 두피 진단으로 시작해요.', '从正规头皮检测开始。', 'きちんと頭皮を診断するところから始まります。'],
    'Steam, scalp massage, a wash that rinses clean.': ['스팀, 두피 마사지, 깔끔하게 헹궈 내는 세안.', '蒸汽、头皮按摩，洗净清爽。', 'スチームに頭皮マッサージ、さっぱり洗い流すシャンプー。'],
    'Three-tier best, second-best and worst colour breakdown.': ['베스트·세컨드·워스트 3단계 컬러 분석.', '最佳、次佳、最差三档色彩分析。', 'ベスト・セカンド・ワーストの3段階カラー診断。'],
    'Tiny studio, soft dewy finish.': ['작은 스튜디오, 촉촉한 물광 마무리.', '小巧工作室，水润清透妆效。', '小さなスタジオ、うるツヤの仕上がり。'],
    'Unhurried draping in a soft pink studio.': ['분홍빛 스튜디오에서 여유롭게 하는 드레이핑.', '粉色工作室里从容细致的色彩测试。', 'ピンクのスタジオでゆったりドレーピング。'],
    'Warm, explanatory — best for a first diagnosis.': ['따뜻하고 설명이 잘 되는 곳 — 첫 진단에 좋아요.', '氛围温暖、讲解细致——适合第一次做诊断。', '温かく丁寧に説明してくれるので、初めての診断に最適。'],
    'Waterfall head spa; English and Chinese spoken.': ['워터폴 헤드스파, 영어·중국어 가능.', '瀑布式头疗，可讲英语和中文。', '滝のようなヘッドスパ、英語・中国語対応。']
  };

  /* ── station strings ─────────────────────────────────────────────────── */
  var PL = {
    'Seongsu': ['성수', '圣水', '聖水'],
    'Ttukseom': ['뚝섬', '纛岛', 'トゥクソム'],
    'Seoul Forest': ['서울숲', '首尔林', 'ソウルの森'],
    'Hongik Univ.': ['홍대입구', '弘大入口', 'ホンデ入口'],
    'Sangsu': ['상수', '上水', 'サンス'],
    'Myeongdong': ['명동', '明洞', 'ミョンドン'],
    'Euljiro 1-ga': ['을지로입구', '乙支路入口', 'ウルジロ入口'],
    'Apgujeong Rodeo': ['압구정로데오', '狎鸥亭罗德奥', 'アプグジョンロデオ'],
    'Apgujeong': ['압구정', '狎鸥亭', 'アプグジョン'],
    'Cheongdam': ['청담', '清潭', 'チョンダム'],
    'Gangnam': ['강남', '江南', 'カンナム'],
    'Gangnam-gu Office': ['강남구청', '江南区厅', '江南区庁'],
    'Hapjeong': ['합정', '合井', 'ハプチョン'],
    'Nonhyeon': ['논현', '论岘', 'ノンヒョン'],
    'Samseong': ['삼성', '三成', 'サムソン'],
    'COEX': ['코엑스', 'COEX', 'COEX'],
    'Seolleung': ['선릉', '宣陵', 'ソルルン'],
    'Sinnonhyeon': ['신논현', '新论岘', 'シンノンヒョン'],
    'Sinsa': ['신사', '新沙', 'シンサ'],
    'Dosan': ['도산', '岛山', 'ドサン'],
    'Seogyo-dong': ['서교동', '西桥洞', 'ソギョ洞']
  };
  function pl(name, i) { return PL[name] ? PL[name][i] : name; }
  function exits(raw, i) {
    return String(raw).split('·').join(i === 0 ? ', ' : (i === 1 ? '、' : '・'));
  }
  function station(s, lang) {
    var i = IDX[lang];
    if (i == null || !s) return s;
    var m;
    if ((m = s.match(/^(\d+) min from (.+)$/))) {
      var p = pl(m[2], i), n = m[1];
      return i === 0 ? p + '에서 도보 ' + n + '분' : (i === 1 ? '距' + p + '步行' + n + '分钟' : p + 'から徒歩' + n + '分');
    }
    if ((m = s.match(/^(\d+) m from (.+)$/))) {
      var p2 = pl(m[2], i), n2 = m[1];
      return i === 0 ? p2 + '에서 ' + n2 + 'm' : (i === 1 ? '距' + p2 + ' ' + n2 + '米' : p2 + 'から' + n2 + 'm');
    }
    if ((m = s.match(/^Near (.+?) Exit ([\d·]+)$/))) {
      var p3 = pl(m[1], i), x3 = exits(m[2], i);
      return i === 0 ? p3 + '역 ' + x3 + '번 출구 근처' : (i === 1 ? p3 + '站' + x3 + '号出口附近' : p3 + '駅' + x3 + '番出口近く');
    }
    if ((m = s.match(/^Near Exit ([\d·]+)$/))) {
      var x4 = exits(m[1], i);
      return i === 0 ? x4 + '번 출구 근처' : (i === 1 ? x4 + '号出口附近' : x4 + '番出口近く');
    }
    if ((m = s.match(/^(.+?) Exit ([\d·]+) area$/))) {
      var p5 = pl(m[1], i), x5 = exits(m[2], i);
      return i === 0 ? p5 + '역 ' + x5 + '번 출구 일대' : (i === 1 ? p5 + '站' + x5 + '号出口一带' : p5 + '駅' + x5 + '番出口エリア');
    }
    if ((m = s.match(/^(.+?) Exit ([\d·]+)$/))) {
      var p6 = pl(m[1], i), x6 = exits(m[2], i);
      return i === 0 ? p6 + '역 ' + x6 + '번 출구' : (i === 1 ? p6 + '站 ' + x6 + '号出口' : p6 + '駅 ' + x6 + '番出口');
    }
    if ((m = s.match(/^Near (.+?) Stn$/))) {
      var p7 = pl(m[1], i);
      return i === 0 ? p7 + '역 근처' : (i === 1 ? p7 + '站附近' : p7 + '駅近く');
    }
    if ((m = s.match(/^(.+?) Stn$/))) {
      var p8 = pl(m[1], i);
      return i === 0 ? p8 + '역' : (i === 1 ? p8 + '站' : p8 + '駅');
    }
    if ((m = s.match(/^Near (.+)$/))) {
      var p9 = pl(m[1], i);
      return i === 0 ? p9 + ' 근처' : (i === 1 ? p9 + '附近' : p9 + '近く');
    }
    if ((m = s.match(/^(.+?) · (.+) area$/))) {
      return pl(m[1], i) + '·' + pl(m[2], i) + (i === 0 ? ' 일대' : (i === 1 ? '一带' : 'エリア'));
    }
    if ((m = s.match(/^(.+) area$/))) {
      return pl(m[1], i) + (i === 0 ? ' 일대' : (i === 1 ? '一带' : 'エリア'));
    }
    if ((m = s.match(/^(.+?) · (.+)$/))) {
      return pl(m[1], i) + '·' + pl(m[2], i);
    }
    if (PL[s]) return PL[s][i];
    return s;
  }

  /* ── lookup builders ─────────────────────────────────────────────────── */
  var UI = { en: {}, ko: {}, zh: {}, ja: {} };
  Object.keys(UI4).forEach(function (k) {
    UI.ko[k] = UI4[k][0];
    UI.zh[k] = UI4[k][1];
    UI.ja[k] = UI4[k][2];
  });
  var NOTE = { en: {}, ko: {}, zh: {}, ja: {} };
  Object.keys(NOTE4).forEach(function (k) {
    NOTE.ko[k] = NOTE4[k][0];
    NOTE.zh[k] = NOTE4[k][1];
    NOTE.ja[k] = NOTE4[k][2];
  });

  function ui(key, lang) {
    if (!lang || lang === 'en' || !UI[lang]) return key;
    return UI[lang][key] != null ? UI[lang][key] : key;
  }
  function note(en, lang) {
    if (!lang || lang === 'en' || !NOTE[lang]) return en;
    return NOTE[lang][en] != null ? NOTE[lang][en] : en;
  }

  return {
    LANGS: ['en', 'ko', 'zh', 'ja'],
    IDX: IDX, SHORT: SHORT, HTML_LANG: HTML_LANG,
    UI4: UI4, NOTE4: NOTE4, UI: UI,
    HOOD4: HOOD4, CAT4: CAT4, CHIP4: CHIP4, DUR4: DUR4, REGION4: REGION4,
    ui: ui, note: note, station: station
  };
})();
