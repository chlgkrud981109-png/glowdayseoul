/* Glow Day Seoul — content data
   Venues: 4 neighbourhoods x 5 categories x 2 picks = 40
   Prices: public listings, checked December 2026, KRW. They stay here only so the
   planner can rank rooms against a level — no price is ever rendered. The UI says
   "Price in DM", and every booking DM asks the salon to confirm its course price.
   Korean text lives ONLY in booking DM templates and the show-this cards.
*/
window.GDS = (function () {
  const RATE = 1400;

  const neighborhoods = [
    {
      id: 'seongsu',
      name: 'Seongsu',
      short: 'Seongsu',
      station: 'Seongsu Station',
      line: 'Line 2',
      desc: 'Converted warehouses, pop-ups, and the calmest studios in Seoul.',
      long: 'Seongsu is where old factories became studios. Expect concrete, daylight, quiet rooms and artists who work by appointment only.'
    },
    {
      id: 'hongdae',
      name: 'Hongdae & Yeonnam',
      short: 'Hongdae',
      station: 'Hongik Univ. Station',
      line: 'Line 2 · AREX · Gyeongui',
      desc: 'Student energy, indie cafés, and salons that stay open late.',
      long: 'Hongdae and Yeonnam sit next to each other and share one station. Younger studios, more English, and a good café between every stop.'
    },
    {
      id: 'myeongdong',
      name: 'Myeongdong',
      short: 'Myeongdong',
      station: 'Myeongdong Station',
      line: 'Line 4',
      desc: 'The beauty department store of Seoul — everything within four blocks.',
      long: 'Myeongdong is the most walkable version of this day: colour, scalp care, nails, makeup and the biggest Olive Young, all inside four blocks.'
    },
    {
      id: 'gangnam',
      name: 'Gangnam & Sinsa',
      short: 'Gangnam',
      station: 'Sinsa Station',
      line: 'Line 3 · Shinbundang',
      desc: 'Apgujeong and Sinsa polish; the premium end of the city.',
      long: 'Sinsa, Apgujeong and Cheongdam are the premium side of K-beauty: bigger rooms, longer rituals, higher prices, very polished results.'
    }
  ];

  const categories = [
    {
      id: 'color',
      name: 'Personal colour analysis',
      short: 'Personal colour',
      quizDesc: 'Your palette, in about 90 minutes.',
      ko: '퍼스널컬러 진단',
      duration: 75,
      why: 'First, so every choice after it — tint, cushion, nail colour, even the makeup artist’s palette — starts from your own colours.',
      tip: 'Arrive bare-faced, with no tinted sunscreen. Ask for your result card in English.'
    },
    {
      id: 'headspa',
      name: 'Head spa & scalp care',
      short: 'Head spa',
      quizDesc: 'Steam, massage, and a scalp reset.',
      ko: '헤드스파',
      duration: 60,
      why: 'Before makeup, never after: water and steam undo a finished face. It also leaves your hair clean and easy to style.',
      tip: 'Say if your scalp is sensitive, and ask whether styling is included in the price.'
    },
    {
      id: 'nails',
      name: 'Gel nails',
      short: 'Gel nails',
      quizDesc: 'Colour that survives the trip.',
      ko: '젤네일',
      duration: 60,
      why: 'A calm, seated hour in the middle of the day — and your hands are the prop in every photo that follows.',
      tip: 'Bring one reference photo. Ask for gel one-colour if you want the fixed price.'
    },
    {
      id: 'oliveyoung',
      name: 'Olive Young haul',
      short: 'Olive Young',
      quizDesc: 'The skincare run, with a plan.',
      ko: '올리브영',
      duration: 40,
      booking: false,
      why: 'Between nails and makeup: nothing you buy here needs washing off before the next stop.',
      tip: 'Bring your passport — most stores process the tax refund at the counter.'
    },
    {
      id: 'makeup',
      name: 'K-beauty makeup',
      short: 'Makeup',
      quizDesc: 'A face that photographs well.',
      ko: '메이크업',
      duration: 60,
      why: 'Late in the day, on purpose: a makeup appointment is only worth it if you walk straight out into the evening or a camera.',
      tip: 'Bring the colours from your personal colour card, and ask for a finish you can repeat at home.'
    },
    {
      id: 'photo',
      name: 'Profile photo studio',
      short: 'Profile photo',
      quizDesc: 'One good portrait of you.',
      ko: '프로필 사진',
      duration: 45,
      why: 'The last stop, in full makeup, with light that does the work. This is the photo you keep.',
      tip: 'Ask how long retouching takes and whether you get the files the same day.'
    }
  ];

  // price: [low, high] in KRW, [value, null] = "from", null = price on request
  const venues = [
    // ── Seongsu ────────────────────────────────────────────────────────────
    { hood: 'seongsu', cat: 'color', name: 'ColorLover', ko: '컬러버', ig: 'colorlover_consulting', price: [64900, 64900],
      station: 'Seongsu Stn Exit 3', note: 'The fastest, kindest way into your palette — one minute from Exit 3.' },
    { hood: 'seongsu', cat: 'color', name: 'In The Pink', ko: '인더핑크', ig: 'in_the_pink_color', price: [220000, 220000],
      station: 'Near Seongsu Stn', note: 'A long, unhurried draping session in a soft pink studio.' },

    { hood: 'seongsu', cat: 'headspa', name: 'Day’er Seongsu', ko: '데이어 성수', ig: 'dayer__official', price: [89000, 185000],
      station: 'Ttukseom Stn Exit 6·7', note: 'The neighbourhood benchmark: steam, scalp massage and a wash that actually rinses clean.' },
    { hood: 'seongsu', cat: 'headspa', name: 'FUSS Seongsu', ko: '퍼스 성수', ig: null, price: [77000, 77000],
      station: 'Seoul Forest Stn Exit 2', note: 'Small studio by Seoul Forest with a quiet, clinical feel.' },

    { hood: 'seongsu', cat: 'makeup', name: 'LIU MAKEUP', ko: '리우 메이크업', ig: 'liumakeup.kr', price: [80000, null],
      station: 'Near Seongsu Stn', note: 'Editorial-leaning artist who works quickly and photographs beautifully.' },
    { hood: 'seongsu', cat: 'makeup', name: 'Moatte', ko: '모아뜨', ig: 'moatte__makeup', price: null,
      station: 'Seongsu Stn Exit 1', note: 'Tiny studio with a soft, dewy finish. Ask for the current price list.' },

    { hood: 'seongsu', cat: 'nails', name: '5x5 Nail Studio', ko: '오오네일', ig: '5x5nailstudio', price: [60000, 60000],
      station: 'Ttukseom Stn Exit 5', note: 'Clean gel work, two minutes from Ttukseom.' },
    { hood: 'seongsu', cat: 'nails', name: 'AFOV Nail', ko: '아포브', ig: 'afov.nail', price: [50000, null],
      station: 'About 590m from Seongsu Stn', note: 'Minimal nail-art studio with unusually precise shaping.' },

    { hood: 'seongsu', cat: 'photo', name: 'EYESU Studio', ko: '아이즈유', ig: 'eyesu.official', price: [80000, 80000],
      station: 'Seongsu Stn Exit 3', note: 'Natural-light profile shots that still look like you.' },
    { hood: 'seongsu', cat: 'photo', name: 'Stick Around Studio', ko: '스틱어라운드', ig: 'stickaround_flick', price: [99000, null],
      station: 'Near Seoul Forest Stn', note: 'Film-toned portraits with a warm, honest look.' },

    // ── Hongdae & Yeonnam ─────────────────────────────────────────────────
    { hood: 'hongdae', cat: 'color', name: 'Colour of You', ko: '컬러오브유', ig: 'color_of_you_', price: [120000, null],
      station: 'Hongik Univ. Stn Exit 2', note: 'A warm, explanatory consult — good if this is your first diagnosis.' },
    { hood: 'hongdae', cat: 'color', name: 'Yours Truly', ko: '유트룰리', ig: 'yourstruly_color', price: [100000, 100000],
      station: 'Seogyo-dong', note: 'Boutique studio with a carefully made palette deck to take home.' },

    { hood: 'hongdae', cat: 'headspa', name: 'Head Spa Seoul', ko: '헤드스파서울', ig: 'headspa_seoul', price: [120000, 120000],
      station: 'Hongik Univ. Stn Exit 3', note: 'Reliable full scalp treatment, three minutes from Exit 3.' },
    { hood: 'hongdae', cat: 'headspa', name: 'THE SEOL:HA', ko: '더설하', ig: 'theseolha_spa', price: [158000, 362000],
      station: 'Hongik Univ. Stn Exit 3', note: 'Spa-grade rooms and a long ritual at the top of the price band.' },

    { hood: 'hongdae', cat: 'makeup', name: 'Daylean Makeup', ko: '데이린 메이크업', ig: 'daylean_makeup', price: [159000, 159000],
      station: '5 min walk from Hongik Univ. Stn', note: 'Studio makeup built for photos, with hair touched up as well.' },
    { hood: 'hongdae', cat: 'makeup', name: 'MAREROOM', ko: '마레룸', ig: 'mareroom.reservation', price: [80000, 125000],
      station: 'Hongik Univ. Stn Exit 2', note: 'Session-based makeup room with a soft, everyday finish.' },

    { hood: 'hongdae', cat: 'nails', name: 'Hey Objet', ko: '헤이오브제', ig: 'hey.objet', price: [40000, null],
      station: 'Hongik Univ. Stn area', note: 'Friendly neighbourhood nail bar; walk-ins usually possible.' },
    { hood: 'hongdae', cat: 'nails', name: 'Signicho Nail', ko: '시그니초네일 홍대점', ig: 'signicho_hongdae', price: [29000, 29000],
      station: 'Sangsu Stn area', note: 'The cleanest cheap gel in the area — one-colour, no fuss.' },

    { hood: 'hongdae', cat: 'photo', name: 'Time On Me Studio', ko: '타임온미', ig: 'timeonmestudio', price: [100000, 100000],
      station: 'Hongik Univ. Stn Exit 1 area', note: 'Bright studio portraits with a quick turnaround.' },
    { hood: 'hongdae', cat: 'photo', name: 'Studio Photobi', ko: '포토바이 홍대', ig: 'photobi.studio', price: [60000, 60000],
      station: 'Hongik Univ. Stn Exit 8', note: 'Profile and ID-clean shots, in and out in half an hour.' },

    // ── Myeongdong ────────────────────────────────────────────────────────
    { hood: 'myeongdong', cat: 'color', name: 'MyColorLab', ko: '마이컬러랩', ig: 'mycolorlab', price: [120000, null],
      station: 'Euljiro 1-ga Stn Exit 3', note: 'Efficient diagnosis with a printed palette you can shop from.' },
    { hood: 'myeongdong', cat: 'color', name: 'COLOR HOLIC', ko: '컬러홀릭 명동점', ig: 'colorholic_official', price: [150000, 150000],
      station: 'Myeongdong Stn Exit 10', note: 'Big, busy colour studio a step from Exit 10.' },

    { hood: 'myeongdong', cat: 'headspa', name: 'MOCLOCK', ko: '모클락 명동점', ig: 'moclock_myeongdong', price: [98000, null],
      station: 'Myeongdong Stn Exit 5', note: 'Scalp-care chain that starts with a proper scalp reading.' },
    { hood: 'myeongdong', cat: 'headspa', name: 'ARGYOL', ko: '아르결 명동점', ig: 'argyol_official', price: [119000, 173000],
      station: 'Myeongdong Stn Exit 4', note: 'Aromatic scalp ritual; ask for the shorter course if you are on a schedule.' },

    { hood: 'myeongdong', cat: 'makeup', name: 'COCOREA', ko: '코코리아 명동', ig: 'cocoreamakeup', price: [158000, null],
      station: 'Myeongdong Stn Exit 6', note: 'Full-glam studio makeup — best if the evening is the point.' },
    { hood: 'myeongdong', cat: 'makeup', name: 'The Bom', ko: '더봄', ig: 'studio_thebom_', price: [120000, 120000],
      station: 'Near Myeongdong Stn Exit 2·3', note: 'Calm studio, natural finish, no upsell.' },

    { hood: 'myeongdong', cat: 'nails', name: 'ZIA NAIL', ko: '지아네일', ig: 'zia_nail_md', price: [40000, 40000],
      station: 'Myeongdong Stn Exit 6·8', note: 'Fixed-price gel one-colour — ideal between two shopping stops.' },
    { hood: 'myeongdong', cat: 'nails', name: 'Pro Beauty', ko: '프로뷰티', ig: 'md_probeauty', price: [40000, 40000],
      station: 'Near Myeongdong Stn Exit 6', note: 'Quick gel service, no appointment drama.' },

    { hood: 'myeongdong', cat: 'photo', name: 'Cube Studio', ko: '큐브스튜디오', ig: 'cube.photostudio', price: [60000, 60000],
      station: 'Myeongdong Stn Exit 6', note: 'Profile shots with retouching, six minutes from the station.' },
    { hood: 'myeongdong', cat: 'photo', name: 'Ohn Studio', ko: '온스튜디오', ig: 'ohnstudio_seoul', price: [60000, 60000],
      station: 'Near Myeongdong Stn Exit 8', note: 'Neutral backdrop, soft light, one good portrait.' },

    // ── Gangnam & Sinsa ───────────────────────────────────────────────────
    { hood: 'gangnam', cat: 'color', name: 'Colour Signal', ko: '컬러시그널', ig: 'color_signal_official', price: [150000, null],
      station: 'Sinsa Stn Exit 8', note: 'Fast, precise diagnosis with a printed palette.' },
    { hood: 'gangnam', cat: 'color', name: 'Ocollor Sinsa', ko: '오콜로르 신사점', ig: 'ocollor_official', price: [225000, null],
      station: 'Sinsa Stn Exit 7', note: 'Premium draping and a full colour report — the splurge option.' },

    { hood: 'gangnam', cat: 'headspa', name: 'Scalpit', ko: '스칼프잇', ig: 'scalpit_global', price: [210000, 210000],
      station: '7 min walk from Apgujeong Rodeo Stn', note: 'Signature scalp programme in the quietest room in Apgujeong.' },
    { hood: 'gangnam', cat: 'headspa', name: 'Hyoir', ko: '효이르헤드스파 강남점', ig: 'headspa___hyoir', price: [120000, null],
      station: 'Sinsa Stn Exit 8', note: 'Sinsa head spa that opens with a proper scalp analysis.' },

    { hood: 'gangnam', cat: 'makeup', name: 'Cheongdam Lovey', ko: '청담러비', ig: 'lovey_hair_makeup', price: [132000, 132000],
      station: 'Near Apgujeong Rodeo Stn', note: 'Hair and makeup together: camera-ready, very clean.' },
    { hood: 'gangnam', cat: 'makeup', name: 'ROLLING JAY', ko: '롤링제이 청담', ig: 'rollingjay_official', price: [110000, null],
      station: 'Gangnam-gu Office Stn Exit 4', note: 'Current, light-handed makeup styling at a fair price.' },

    { hood: 'gangnam', cat: 'nails', name: 'UNISTELLA', ko: '유니스텔라', ig: 'nail_unistella', price: [70000, 200000],
      station: '6 min walk from Apgujeong Rodeo Stn', note: 'Detailed nail art; book ahead, this one fills up.' },
    { hood: 'gangnam', cat: 'nails', name: 'Krasny Nail', ko: '크라스니네일', ig: 'krasnyspace', price: [50000, null],
      station: 'Seolleung Stn Exit 4', note: 'Minimal, well-priced gel sets near Seolleung.' },

    { hood: 'gangnam', cat: 'photo', name: 'Studio Moki', ko: '스튜디오모키', ig: 'anders_su', price: [50000, 50000],
      station: 'Apgujeong Rodeo Stn Exit 5', note: 'Editorial profile photos at a genuinely friendly price.' },
    { hood: 'gangnam', cat: 'photo', name: 'OCTOBEE Studio', ko: '옥토비스튜디오', ig: 'octobee_film', price: [290000, null],
      station: 'Sinsa Stn Exit 8', note: 'Premium film-look portraits — the one splurge that shows.' }
  ];

  // Show-this cards: big Korean line + English meaning. Shown at the salon.
  const cards = [
    { id: 'c1', cat: 'color', title: 'Bare face, no sunscreen',
      ko: '맨얼굴로 왔어요. 선크림은 바르지 않았어요.',
      en: 'I came bare-faced, with no sunscreen on.' },
    { id: 'c2', cat: 'color', title: 'English result card',
      ko: '결과지를 영어로 받을 수 있을까요?',
      en: 'Could I get the result card in English?' },
    { id: 'c3', cat: 'headspa', title: 'Sensitive scalp',
      ko: '두피가 예민해요. 자극이 적은 코스로 부탁드려요.',
      en: 'My scalp is sensitive — please use the gentlest option.' },
    { id: 'c4', cat: 'headspa', title: 'Styling included?',
      ko: '스타일링도 포함되어 있나요?',
      en: 'Is styling included?' },
    { id: 'c5', cat: 'nails', title: 'Copy this photo',
      ko: '이 사진처럼 해 주세요. 손톱은 짧게 정리해 주세요.',
      en: 'Please copy this photo, and keep my nails short.' },
    { id: 'c6', cat: 'makeup', title: 'Everyday, not heavy',
      ko: '너무 진하지 않게, 데일리로 어울리게 부탁드려요.',
      en: 'Not too heavy — something I can wear every day.' },
    { id: 'c7', cat: 'makeup', title: 'Match my palette',
      ko: '제 퍼스널컬러 결과지 색으로 맞춰 주세요.',
      en: 'Please match it to the colours on my personal colour card.' },
    { id: 'c8', cat: 'photo', title: 'Light and natural',
      ko: '배경은 밝은 톤으로, 자연스러운 표정으로 찍고 싶어요.',
      en: 'A light background, and natural expressions, please.' }
  ];

  // Booking DM templates per category. {venue} {name} {date} {time} {party} are filled in.
  const dm = {
    color: {
      ko: '안녕하세요! {venue}에 퍼스널컬러 진단 예약 문의드립니다.\n{date} {time}, {party}명 예약 가능할까요?\n예약 이름은 {name}입니다.\n결과지를 영어로도 받을 수 있을까요? 코스 금액도 함께 알려 주세요.',
      en: 'Hello! I would like to book a personal colour analysis at {venueEn}. Would {date} at {time} work for {party}? The booking name is {name}. Could I receive the result card in English? And could you confirm the course price?'
    },
    headspa: {
      ko: '안녕하세요! {venue}에 헤드스파 예약 문의드립니다.\n{date} {time}, {party}명 예약 가능할까요?\n예약 이름은 {name}입니다.\n두피가 예민해서 자극이 적은 코스로 부탁드립니다. 스타일링 포함 여부와 코스 금액도 알려 주세요.',
      en: 'Hello! I would like to book a head spa at {venueEn}. Would {date} at {time} work for {party}? The booking name is {name}. My scalp is sensitive, so please use a gentle course — and let me know whether styling is included and what the course costs.'
    },
    nails: {
      ko: '안녕하세요! {venue}에 젤네일 예약 문의드립니다.\n{date} {time}, {party}명 예약 가능할까요?\n예약 이름은 {name}입니다.\n젤 원컬러로 생각하고 있고, 디자인을 추가하면 금액이 얼마인지도 알려 주세요.',
      en: 'Hello! I would like to book gel nails at {venueEn}. Would {date} at {time} work for {party}? The booking name is {name}. I have gel one-colour in mind — and could you tell me the price if I add a design?'
    },
    makeup: {
      ko: '안녕하세요! {venue}에 메이크업 예약 문의드립니다.\n{date} {time}, {party}명 예약 가능할까요?\n예약 이름은 {name}입니다.\n퍼스널컬러 결과지 색에 맞춰서, 너무 진하지 않게 부탁드립니다. 코스 금액도 함께 알려 주세요.',
      en: 'Hello! I would like to book makeup at {venueEn}. Would {date} at {time} work for {party}? The booking name is {name}. Please match the colours on my personal colour card, and keep it not too heavy. Could you also confirm the course price?'
    },
    photo: {
      ko: '안녕하세요! {venue}에 프로필 사진 촬영 예약 문의드립니다.\n{date} {time}, {party}명 예약 가능할까요?\n예약 이름은 {name}입니다.\n밝은 배경으로 자연스러운 표정 위주로 찍고 싶습니다. 보정본은 언제 받을 수 있나요? 코스 금액도 함께 알려 주세요.',
      en: 'Hello! I would like to book a profile photo session at {venueEn}. Would {date} at {time} work for {party}? The booking name is {name}. I would like a light background and natural expressions — when would the retouched files be ready? Could you also confirm the course price?'
    }
  };

  const comfortTail = {
    none: {
      ko: '\n제가 한국어를 잘 못해서, 답장을 영어로 주시면 감사하겠습니다.',
      en: 'I do not speak much Korean, so an English reply would help a lot.'
    },
    little: {
      ko: '\n한국어는 조금 합니다. 천천히 답장 주시면 감사하겠습니다.',
      en: 'I speak a little Korean — a slow reply is fine.'
    },
    comfortable: { ko: '', en: '' }
  };

  const oliveYoungTips = [
    'Bring your passport. Most stores process the tax refund at the counter, not at the airport.',
    'Start at the “Best” endcap — it is the shelf ranked by actual sales, not by advertising.',
    'The 1+1 stickers are the real discount. Two of the same beats one of something new.',
    'Buy sheet masks, sunscreen and cleansing balm here; buy nothing a salon will wash off in an hour.',
    'Ask for samples at the counter. Staff usually add two or three without being asked twice.'
  ];

  const prepTips = [
    'Book personal colour first and keep the result card — every artist after it will ask.',
    'Arrive bare-faced and un-sunscreened for colour; arrive with clean, dry hair for the head spa.',
    'Leave 15–20 minutes between stops. The walking is short, the lifts are not.',
    'Send the Korean DM the day before, not the morning of. Most studios answer within a few hours.',
    'Keep some cash in won for the small studios that do not take foreign cards.'
  ];

  const checklist = [
    'Personal colour booked and result card requested in English',
    'Head spa booked with a note about scalp sensitivity',
    'Nails booked, reference photo saved',
    'Olive Young shopping list written (passport in bag)',
    'Makeup and photo slots booked back to back'
  ];

  // appended to every Google Maps search so the query resolves to Seoul, not another city
  const mapsSuffix = '서울';

  // every Korean word the DM formatter needs, kept here so the app code stays English-only
  const ko = {
    weekdays: ['일', '월', '화', '수', '목', '금', '토'],
    month: '월', day: '일',
    am: '오전', pm: '오후',
    datePlaceholder: '[날짜]', timePlaceholder: '[시간]'
  };

  return { RATE, mapsSuffix, ko, neighborhoods, categories, venues, cards, dm, comfortTail, oliveYoungTips, prepTips, checklist };
})();
