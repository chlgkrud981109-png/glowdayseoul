/* Glow Day Seoul — zero-redeploy shop catalog (Cloudflare Pages Function)
   Route: GET /api/shops   (also HEAD)

   Reads the catalog from Workers KV (GDS_KV, key "shops_catalog_v1") when it is
   populated, and otherwise falls back to the built-in 40 curated salons — the
   same list as data.js, with truthful flags derived from each booking link:

     online_booking  the salon has its own online booking page (bookingUrl)
     dm_only         no booking page; Instagram DM is the way in (ig handle)
     en_ok           the booking path is an English-language page (URL evidence)
     popular         curated editor shortlist — NOT review counts
     rating / review_count   null until real review data is written to KV

   KV record shape (shops_catalog_v1, JSON):
     { "version": 1, "updated_at": "2026-12-25T00:00:00Z",
       "shops": [ { "id": "colorlover", ...shop fields..., "rating": 4.7, "review_count": 128 } ] }

   A KV shop with a known id overrides that built-in record (field by field);
   an unknown id is appended. Invalid KV data is ignored, so a bad write can
   never break the page — the built-in catalog is always a valid answer.
   No review counts or ratings are invented: those fields stay null until KV
   carries real numbers. */

const KV_KEY = 'shops_catalog_v1';
const CATALOG_VERSION = 1;

const HOOD_IDS = ["seongsu","hongdae","myeongdong","gangnam"];
const CAT_IDS = ["color","headspa","nails","oliveyoung","makeup","photo"];

const NEIGHBORHOODS = [
  {
    "id": "seongsu",
    "name": "Seongsu",
    "short": "Seongsu",
    "ko": "성수",
    "station": "Seongsu Station",
    "stationShort": "Seongsu Stn",
    "stationKo": "성수역",
    "line": "Line 2",
    "desc": "Converted warehouses, pop-ups, and the calmest studios in Seoul.",
    "long": "Seongsu is where old factories became studios. Expect concrete, daylight, quiet rooms and artists who work by appointment only."
  },
  {
    "id": "hongdae",
    "name": "Hongdae & Yeonnam",
    "short": "Hongdae",
    "ko": "홍대입구",
    "station": "Hongik Univ. Station",
    "stationShort": "Hongik Univ. Stn",
    "stationKo": "홍대입구역",
    "line": "Line 2 · AREX · Gyeongui",
    "desc": "Student energy, indie cafés, and salons that stay open late.",
    "long": "Hongdae and Yeonnam sit next to each other and share one station. Younger studios, more English, and a good café between every stop."
  },
  {
    "id": "myeongdong",
    "name": "Myeongdong",
    "short": "Myeongdong",
    "ko": "명동",
    "station": "Myeongdong Station",
    "stationShort": "Myeongdong Stn",
    "stationKo": "명동역",
    "line": "Line 4",
    "desc": "The beauty department store of Seoul — everything within four blocks.",
    "long": "Myeongdong is the most walkable version of this day: colour, scalp care, nails, makeup and the biggest Olive Young, all inside four blocks."
  },
  {
    "id": "gangnam",
    "name": "Gangnam & Sinsa",
    "short": "Gangnam",
    "ko": "신사",
    "station": "Sinsa Station",
    "stationShort": "Sinsa Stn",
    "stationKo": "신사역",
    "line": "Line 3 · Shinbundang",
    "desc": "Apgujeong and Sinsa polish; the premium end of the city.",
    "long": "Sinsa, Apgujeong and Cheongdam are the premium side of K-beauty: bigger rooms, longer rituals, higher prices, very polished results."
  }
];

const CATEGORIES = [
  {
    "id": "color",
    "name": "Personal colour analysis",
    "short": "Personal colour",
    "ko": "퍼스널컬러 진단",
    "duration": 75,
    "booking": true,
    "icon": "palette",
    "why": "First, so every later colour choice starts from your own.",
    "tip": "Come bare-faced, no tinted sunscreen. Ask for the English card.",
    "quizDesc": "Your palette, in about 90 minutes."
  },
  {
    "id": "headspa",
    "name": "Head spa & scalp care",
    "short": "Head spa",
    "ko": "헤드스파",
    "duration": 60,
    "booking": true,
    "icon": "droplet",
    "why": "Steam and water undo a finished face, so it goes before makeup.",
    "tip": "Say if your scalp is sensitive. Ask if styling is included.",
    "quizDesc": "Steam, massage, and a scalp reset."
  },
  {
    "id": "nails",
    "name": "Gel nails",
    "short": "Gel nails",
    "ko": "젤네일",
    "duration": 60,
    "booking": true,
    "icon": "sparkle",
    "why": "A seated hour mid-day — your hands are in every photo after.",
    "tip": "Bring one reference photo. Ask for gel one-colour.",
    "quizDesc": "Colour that survives the trip."
  },
  {
    "id": "oliveyoung",
    "name": "Olive Young haul",
    "short": "Olive Young",
    "ko": "올리브영",
    "duration": 40,
    "booking": false,
    "icon": "bag",
    "why": "Between nails and makeup: nothing here needs washing off.",
    "tip": "Bring your passport for the tax refund at the counter.",
    "quizDesc": "The skincare run, with a plan."
  },
  {
    "id": "makeup",
    "name": "K-beauty makeup",
    "short": "Makeup",
    "ko": "메이크업",
    "duration": 60,
    "booking": true,
    "icon": "lipstick",
    "why": "Worth it only if you walk straight into the evening or a camera.",
    "tip": "Bring your colour card. Ask for a finish you can repeat.",
    "quizDesc": "A face that photographs well."
  },
  {
    "id": "photo",
    "name": "Profile photo studio",
    "short": "Profile photo",
    "ko": "프로필 사진",
    "duration": 45,
    "booking": true,
    "icon": "camera",
    "why": "Last, in full makeup, with light that does the work.",
    "tip": "Ask when the retouched files arrive.",
    "quizDesc": "One good portrait of you."
  }
];

const BUILTIN_SHOPS = [
  {
    "id": "colorlover",
    "name": "ColorLover",
    "ko": "컬러버",
    "hood": "seongsu",
    "cat": "color",
    "station": "Seongsu Exit 3",
    "note": "Fast, kind diagnosis, one minute from Exit 3.",
    "ig": "colorlover_consulting",
    "bookingUrl": null,
    "online_booking": false,
    "dm_only": true,
    "en_ok": false,
    "popular": true,
    "pop_rank": 1,
    "rating": null,
    "review_count": null
  },
  {
    "id": "in-the-pink",
    "name": "In The Pink",
    "ko": "인더핑크",
    "hood": "seongsu",
    "cat": "color",
    "station": "Near Seongsu Stn",
    "note": "Unhurried draping in a soft pink studio.",
    "ig": "in_the_pink_color",
    "bookingUrl": "https://www.inthepink-color.com/",
    "online_booking": true,
    "dm_only": false,
    "en_ok": false,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "dayer-seongsu",
    "name": "Day’er Seongsu",
    "ko": "데이어 성수",
    "hood": "seongsu",
    "cat": "headspa",
    "station": "Ttukseom Exit 6·7",
    "note": "Steam, scalp massage, a wash that rinses clean.",
    "ig": "dayer__official",
    "bookingUrl": "https://www.fresha.com/a/dayer-hair-seongsu-deieo-seongsu-seoulteugbyeolsi-wangsibriro8gil-18-1-sisx7hnl",
    "online_booking": true,
    "dm_only": false,
    "en_ok": true,
    "popular": true,
    "pop_rank": 2,
    "rating": null,
    "review_count": null
  },
  {
    "id": "fuss-seongsu",
    "name": "FUSS Seongsu",
    "ko": "퍼스 성수",
    "hood": "seongsu",
    "cat": "headspa",
    "station": "Seoul Forest Exit 2",
    "note": "Quiet, clinical studio by Seoul Forest.",
    "ig": null,
    "bookingUrl": "https://creatrip.com/en/spot/15314",
    "online_booking": true,
    "dm_only": false,
    "en_ok": true,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "liu-makeup",
    "name": "LIU MAKEUP",
    "ko": "리우 메이크업",
    "hood": "seongsu",
    "cat": "makeup",
    "station": "Near Seongsu Stn",
    "note": "Editorial artist: quick hands, lovely on camera.",
    "ig": "liumakeup.kr",
    "bookingUrl": "https://book.liumakeup.com/en",
    "online_booking": true,
    "dm_only": false,
    "en_ok": true,
    "popular": true,
    "pop_rank": 3,
    "rating": null,
    "review_count": null
  },
  {
    "id": "moatte",
    "name": "Moatte",
    "ko": "모아뜨",
    "hood": "seongsu",
    "cat": "makeup",
    "station": "Seongsu Exit 1",
    "note": "Tiny studio, soft dewy finish.",
    "ig": "moatte__makeup",
    "bookingUrl": null,
    "online_booking": false,
    "dm_only": true,
    "en_ok": false,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "5x5-nail-studio",
    "name": "5x5 Nail Studio",
    "ko": "오오네일",
    "hood": "seongsu",
    "cat": "nails",
    "station": "Ttukseom Exit 5",
    "note": "Clean gel work, two minutes from Ttukseom.",
    "ig": "5x5nailstudio",
    "bookingUrl": null,
    "online_booking": false,
    "dm_only": true,
    "en_ok": false,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "afov-nail",
    "name": "AFOV Nail",
    "ko": "아포브",
    "hood": "seongsu",
    "cat": "nails",
    "station": "590 m from Seongsu",
    "note": "Minimal nail art, unusually precise shaping.",
    "ig": "afov.nail",
    "bookingUrl": null,
    "online_booking": false,
    "dm_only": true,
    "en_ok": false,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "eyesu-studio",
    "name": "EYESU Studio",
    "ko": "아이즈유",
    "hood": "seongsu",
    "cat": "photo",
    "station": "Seongsu Exit 3",
    "note": "Natural-light portraits that still look like you.",
    "ig": "eyesu.official",
    "bookingUrl": "https://www.eyesu.co.kr/",
    "online_booking": true,
    "dm_only": false,
    "en_ok": false,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "stick-around-studio",
    "name": "Stick Around Studio",
    "ko": "스틱어라운드",
    "hood": "seongsu",
    "cat": "photo",
    "station": "Near Seoul Forest",
    "note": "Film-toned portraits, warm and honest.",
    "ig": "stickaround_flick",
    "bookingUrl": "https://stickaround.co.kr/",
    "online_booking": true,
    "dm_only": false,
    "en_ok": false,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "colour-of-you",
    "name": "Colour of You",
    "ko": "컬러오브유",
    "hood": "hongdae",
    "cat": "color",
    "station": "Hongik Univ. Exit 2",
    "note": "Warm, explanatory — best for a first diagnosis.",
    "ig": "color_of_you_",
    "bookingUrl": null,
    "online_booking": false,
    "dm_only": true,
    "en_ok": false,
    "popular": true,
    "pop_rank": 4,
    "rating": null,
    "review_count": null
  },
  {
    "id": "yours-truly",
    "name": "Yours Truly",
    "ko": "유트룰리",
    "hood": "hongdae",
    "cat": "color",
    "station": "Seogyo-dong",
    "note": "Boutique palette deck to take home.",
    "ig": "yourstruly_color",
    "bookingUrl": "https://toodoo.kr/class/H8JImtgl7WmGksfIoaie",
    "online_booking": true,
    "dm_only": false,
    "en_ok": false,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "head-spa-seoul",
    "name": "Head Spa Seoul",
    "ko": "헤드스파서울",
    "hood": "hongdae",
    "cat": "headspa",
    "station": "Hongik Univ. Exit 3",
    "note": "Reliable full scalp treatment, three minutes out.",
    "ig": "headspa_seoul",
    "bookingUrl": "https://naver.me/GeUpsZNl",
    "online_booking": true,
    "dm_only": false,
    "en_ok": false,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "the-seol-ha",
    "name": "THE SEOL:HA",
    "ko": "더설하",
    "hood": "hongdae",
    "cat": "headspa",
    "station": "Hongik Univ. Exit 3",
    "note": "Spa-grade rooms, long ritual, top price band.",
    "ig": "theseolha_spa",
    "bookingUrl": "https://theseolhaspa.com/en",
    "online_booking": true,
    "dm_only": false,
    "en_ok": true,
    "popular": true,
    "pop_rank": 5,
    "rating": null,
    "review_count": null
  },
  {
    "id": "daylean-makeup",
    "name": "Daylean Makeup",
    "ko": "데이린 메이크업",
    "hood": "hongdae",
    "cat": "makeup",
    "station": "5 min from Hongik Univ.",
    "note": "Photo-ready face, hair touched up too.",
    "ig": "daylean_makeup",
    "bookingUrl": "https://www.seoulmakeupsalon.kr/en",
    "online_booking": true,
    "dm_only": false,
    "en_ok": true,
    "popular": true,
    "pop_rank": 6,
    "rating": null,
    "review_count": null
  },
  {
    "id": "mareroom",
    "name": "MAREROOM",
    "ko": "마레룸",
    "hood": "hongdae",
    "cat": "makeup",
    "station": "Hongik Univ. Exit 2",
    "note": "Soft everyday finish, session-based room.",
    "ig": "mareroom.reservation",
    "bookingUrl": "https://creatrip.com/en/spot/14957",
    "online_booking": true,
    "dm_only": false,
    "en_ok": true,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "hey-objet",
    "name": "Hey Objet",
    "ko": "헤이오브제",
    "hood": "hongdae",
    "cat": "nails",
    "station": "Hongik Univ. area",
    "note": "Friendly nail bar; walk-ins usually fine.",
    "ig": "hey.objet",
    "bookingUrl": "https://heyobjet.com/reservation",
    "online_booking": true,
    "dm_only": false,
    "en_ok": false,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "signicho-nail",
    "name": "Signicho Nail",
    "ko": "시그니초네일 홍대점",
    "hood": "hongdae",
    "cat": "nails",
    "station": "Sangsu area",
    "note": "Cleanest cheap gel: one colour, no fuss.",
    "ig": "signicho_hongdae",
    "bookingUrl": "https://m.booking.naver.com/booking/13/bizes/1107026",
    "online_booking": true,
    "dm_only": false,
    "en_ok": false,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "time-on-me-studio",
    "name": "Time On Me Studio",
    "ko": "타임온미",
    "hood": "hongdae",
    "cat": "photo",
    "station": "Hongik Univ. Exit 1",
    "note": "Bright portraits, quick turnaround.",
    "ig": "timeonmestudio",
    "bookingUrl": "https://creatrip.com/en/spot/11138",
    "online_booking": true,
    "dm_only": false,
    "en_ok": true,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "studio-photobi",
    "name": "Studio Photobi",
    "ko": "포토바이 홍대",
    "hood": "hongdae",
    "cat": "photo",
    "station": "Hongik Univ. Exit 8",
    "note": "Profile and ID shots in half an hour.",
    "ig": "photobi.studio",
    "bookingUrl": "https://booking.naver.com/booking/12/bizes/650979",
    "online_booking": true,
    "dm_only": false,
    "en_ok": false,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "mycolorlab",
    "name": "MyColorLab",
    "ko": "마이컬러랩",
    "hood": "myeongdong",
    "cat": "color",
    "station": "Euljiro 1-ga Exit 3",
    "note": "Efficient diagnosis, printed palette to shop from.",
    "ig": "mycolorlab",
    "bookingUrl": "https://www.mycolorlab.com/visitorGuide",
    "online_booking": true,
    "dm_only": false,
    "en_ok": false,
    "popular": true,
    "pop_rank": 7,
    "rating": null,
    "review_count": null
  },
  {
    "id": "color-holic",
    "name": "COLOR HOLIC",
    "ko": "컬러홀릭 명동점",
    "hood": "myeongdong",
    "cat": "color",
    "station": "Myeongdong Exit 10",
    "note": "Big, busy studio a step from Exit 10.",
    "ig": "colorholic_official",
    "bookingUrl": null,
    "online_booking": false,
    "dm_only": true,
    "en_ok": false,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "moclock",
    "name": "MOCLOCK",
    "ko": "모클락 명동점",
    "hood": "myeongdong",
    "cat": "headspa",
    "station": "Myeongdong Exit 5",
    "note": "Starts with a proper scalp reading.",
    "ig": "moclock_myeongdong",
    "bookingUrl": "https://creatrip.com/en/spot/15880",
    "online_booking": true,
    "dm_only": false,
    "en_ok": true,
    "popular": true,
    "pop_rank": 8,
    "rating": null,
    "review_count": null
  },
  {
    "id": "argyol",
    "name": "ARGYOL",
    "ko": "아르결 명동점",
    "hood": "myeongdong",
    "cat": "headspa",
    "station": "Myeongdong Exit 4",
    "note": "Aromatic ritual; ask for the short course.",
    "ig": "argyol_official",
    "bookingUrl": "https://www.fresha.com/a/argyol-myeongdong-seoul-116-1-toegye-ro-trwvr5mq",
    "online_booking": true,
    "dm_only": false,
    "en_ok": true,
    "popular": true,
    "pop_rank": 9,
    "rating": null,
    "review_count": null
  },
  {
    "id": "cocorea",
    "name": "COCOREA",
    "ko": "코코리아 명동",
    "hood": "myeongdong",
    "cat": "makeup",
    "station": "Myeongdong Exit 6",
    "note": "Full-glam makeup — the evening is the point.",
    "ig": "cocoreamakeup",
    "bookingUrl": "https://creatrip.com/en/spot/14876",
    "online_booking": true,
    "dm_only": false,
    "en_ok": true,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "the-bom",
    "name": "The Bom",
    "ko": "더봄",
    "hood": "myeongdong",
    "cat": "makeup",
    "station": "Near Exit 2·3",
    "note": "Calm studio, natural finish, no upsell.",
    "ig": "studio_thebom_",
    "bookingUrl": "https://www.thebom.day/",
    "online_booking": true,
    "dm_only": false,
    "en_ok": false,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "zia-nail",
    "name": "ZIA NAIL",
    "ko": "지아네일",
    "hood": "myeongdong",
    "cat": "nails",
    "station": "Myeongdong Exit 6·8",
    "note": "Fixed-price gel one-colour between stops.",
    "ig": "zia_nail_md",
    "bookingUrl": "https://www.myeongdongnailsalon.kr/en",
    "online_booking": true,
    "dm_only": false,
    "en_ok": true,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "pro-beauty",
    "name": "Pro Beauty",
    "ko": "프로뷰티",
    "hood": "myeongdong",
    "cat": "nails",
    "station": "Near Exit 6",
    "note": "Quick gel, no appointment drama.",
    "ig": "md_probeauty",
    "bookingUrl": "https://myeongdongprobeauty.com/en/",
    "online_booking": true,
    "dm_only": false,
    "en_ok": true,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "cube-studio",
    "name": "Cube Studio",
    "ko": "큐브스튜디오",
    "hood": "myeongdong",
    "cat": "photo",
    "station": "Myeongdong Exit 6",
    "note": "Profile shots with retouching, six minutes out.",
    "ig": "cube.photostudio",
    "bookingUrl": "https://seolletrip.com/en/shop/snap/cube-studio",
    "online_booking": true,
    "dm_only": false,
    "en_ok": true,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "ohn-studio",
    "name": "Ohn Studio",
    "ko": "온스튜디오",
    "hood": "myeongdong",
    "cat": "photo",
    "station": "Near Exit 8",
    "note": "Neutral backdrop, soft light, one good portrait.",
    "ig": "ohnstudio_seoul",
    "bookingUrl": "https://creatrip.com/en/spot/15413",
    "online_booking": true,
    "dm_only": false,
    "en_ok": true,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "colour-signal",
    "name": "Colour Signal",
    "ko": "컬러시그널",
    "hood": "gangnam",
    "cat": "color",
    "station": "Sinsa Exit 8",
    "note": "Fast, precise diagnosis with a printed palette.",
    "ig": "color_signal_official",
    "bookingUrl": "https://www.colorsignal.co.kr/RESERVATION",
    "online_booking": true,
    "dm_only": false,
    "en_ok": false,
    "popular": true,
    "pop_rank": 10,
    "rating": null,
    "review_count": null
  },
  {
    "id": "ocollor-sinsa",
    "name": "Ocollor Sinsa",
    "ko": "오콜로르 신사점",
    "hood": "gangnam",
    "cat": "color",
    "station": "Sinsa Exit 7",
    "note": "Premium draping, full colour report — the splurge.",
    "ig": "ocollor_official",
    "bookingUrl": "https://en.colozart.com/64",
    "online_booking": true,
    "dm_only": false,
    "en_ok": true,
    "popular": true,
    "pop_rank": 11,
    "rating": null,
    "review_count": null
  },
  {
    "id": "scalpit",
    "name": "Scalpit",
    "ko": "스칼프잇",
    "hood": "gangnam",
    "cat": "headspa",
    "station": "7 min from Apgujeong Rodeo",
    "note": "Quietest scalp room in Apgujeong.",
    "ig": "scalpit_global",
    "bookingUrl": "https://scalpitheadspa.com/",
    "online_booking": true,
    "dm_only": false,
    "en_ok": false,
    "popular": true,
    "pop_rank": 12,
    "rating": null,
    "review_count": null
  },
  {
    "id": "hyoir",
    "name": "Hyoir",
    "ko": "효이르헤드스파 강남점",
    "hood": "gangnam",
    "cat": "headspa",
    "station": "Sinsa Exit 8",
    "note": "Opens with a proper scalp analysis.",
    "ig": "headspa___hyoir",
    "bookingUrl": null,
    "online_booking": false,
    "dm_only": true,
    "en_ok": false,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "cheongdam-lovey",
    "name": "Cheongdam Lovey",
    "ko": "청담러비",
    "hood": "gangnam",
    "cat": "makeup",
    "station": "Near Apgujeong Rodeo",
    "note": "Hair and makeup together, camera-ready.",
    "ig": "lovey_hair_makeup",
    "bookingUrl": "https://www.cheongdamlovey.com/",
    "online_booking": true,
    "dm_only": false,
    "en_ok": false,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "rolling-jay",
    "name": "ROLLING JAY",
    "ko": "롤링제이 청담",
    "hood": "gangnam",
    "cat": "makeup",
    "station": "Gangnam-gu Office Exit 4",
    "note": "Light-handed makeup at a fair price.",
    "ig": "rollingjay_official",
    "bookingUrl": "https://creatrip.com/en/spot/14803",
    "online_booking": true,
    "dm_only": false,
    "en_ok": true,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "unistella",
    "name": "UNISTELLA",
    "ko": "유니스텔라",
    "hood": "gangnam",
    "cat": "nails",
    "station": "6 min from Apgujeong Rodeo",
    "note": "Detailed nail art; book ahead.",
    "ig": "nail_unistella",
    "bookingUrl": null,
    "online_booking": false,
    "dm_only": true,
    "en_ok": false,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "krasny-nail",
    "name": "Krasny Nail",
    "ko": "크라스니네일",
    "hood": "gangnam",
    "cat": "nails",
    "station": "Seolleung Exit 4",
    "note": "Minimal, well-priced gel near Seolleung.",
    "ig": "krasnyspace",
    "bookingUrl": "https://creatrip.com/en/spot/14683",
    "online_booking": true,
    "dm_only": false,
    "en_ok": true,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "studio-moki",
    "name": "Studio Moki",
    "ko": "스튜디오모키",
    "hood": "gangnam",
    "cat": "photo",
    "station": "Apgujeong Rodeo Exit 5",
    "note": "Editorial profile photos, friendly price.",
    "ig": "anders_su",
    "bookingUrl": "https://studiomoki.co.kr/en/",
    "online_booking": true,
    "dm_only": false,
    "en_ok": true,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  },
  {
    "id": "octobee-studio",
    "name": "OCTOBEE Studio",
    "ko": "옥토비스튜디오",
    "hood": "gangnam",
    "cat": "photo",
    "station": "Sinsa Exit 8",
    "note": "Premium film-look portraits — the splurge that shows.",
    "ig": "octobee_film",
    "bookingUrl": "https://creatrip.com/en/spot/14246",
    "online_booking": true,
    "dm_only": false,
    "en_ok": true,
    "popular": false,
    "pop_rank": null,
    "rating": null,
    "review_count": null
  }
];

function slug(s) {
  return String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'shop';
}

function str(v, max) {
  if (typeof v !== 'string') return null;
  const s = v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
  return s ? s.slice(0, max) : null;
}

function mkShop(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const hood = HOOD_IDS.indexOf(raw.hood) > -1 ? raw.hood : null;
  const cat = CAT_IDS.indexOf(raw.cat) > -1 ? raw.cat : null;
  const name = str(raw.name, 80);
  if (!name || !hood || !cat) return null;

  let ig = str(raw.ig, 60);
  if (ig) ig = ig.replace(/^@+/, '').replace(/[^A-Za-z0-9._]/g, '') || null;

  let bookingUrl = str(raw.bookingUrl, 400);
  if (bookingUrl && !/^https:\/\//i.test(bookingUrl)) bookingUrl = null;

  let rating = (raw.rating === null || raw.rating === undefined || raw.rating === '') ? NaN : Number(raw.rating);
  rating = (Number.isFinite(rating) && rating > 0 && rating <= 5) ? Math.round(rating * 10) / 10 : null;
  let reviews = (raw.review_count === null || raw.review_count === undefined || raw.review_count === '') ? NaN : Number(raw.review_count);
  reviews = (Number.isFinite(reviews) && reviews >= 0) ? Math.floor(reviews) : null;

  let popRank = Number(raw.pop_rank);
  popRank = (Number.isFinite(popRank) && popRank > 0) ? Math.floor(popRank) : null;

  return {
    id: slug(raw.id || name),
    name: name,
    ko: str(raw.ko, 60) || '',
    hood: hood,
    cat: cat,
    station: str(raw.station, 80) || '',
    note: str(raw.note, 160) || '',
    ig: ig,
    bookingUrl: bookingUrl,
    online_booking: !!bookingUrl,
    dm_only: !bookingUrl && !!ig,
    en_ok: raw.en_ok === true,
    popular: raw.popular === true || popRank !== null,
    pop_rank: popRank,
    rating: rating,
    review_count: reviews
  };
}

function builtinCatalog() {
  const out = [];
  for (let i = 0; i < BUILTIN_SHOPS.length; i++) {
    const s = mkShop(BUILTIN_SHOPS[i]);
    if (s) out.push(s);
  }
  return out;
}

function mergeCatalog(kvRecord) {
  const base = builtinCatalog();
  if (!kvRecord || typeof kvRecord !== 'object' || !Array.isArray(kvRecord.shops) || !kvRecord.shops.length) {
    return { shops: base, source: 'builtin', kvCount: 0 };
  }
  const byId = {};
  base.forEach(function (s) { byId[s.id] = s; });
  let kvCount = 0;
  kvRecord.shops.forEach(function (raw) {
    if (!raw || typeof raw !== 'object') return;
    const id = slug(raw.id || raw.name || '');
    const existing = byId[id];
    const merged = mkShop(Object.assign({}, existing || {}, raw, { id: id }));
    if (!merged) return;
    // review numbers only come from KV; never from the built-in list
    if (existing) {
      merged.rating = (raw.rating != null) ? merged.rating : existing.rating;
      merged.review_count = (raw.review_count != null) ? merged.review_count : existing.review_count;
    }
    byId[id] = merged;
    kvCount++;
  });
  const shops = [];
  Object.keys(byId).forEach(function (k) { shops.push(byId[k]); });
  return { shops: shops, source: 'kv', kvCount: kvCount };
}

function json(body, status, cacheControl) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControl || 'public, max-age=60',
      'X-Robots-Tag': 'noindex, nofollow',
      'Access-Control-Allow-Origin': '*'
    }
  });
}

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: { 'Allow': 'GET, HEAD, OPTIONS', 'Access-Control-Allow-Origin': '*' } });
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ ok: false, error: 'method_not_allowed' }, 405, 'no-store');
  }

  let kvRecord = null;
  let kvError = null;
  let updatedAt = null;
  if (env && env.GDS_KV) {
    try {
      kvRecord = await env.GDS_KV.get(KV_KEY, 'json');
      if (kvRecord && typeof kvRecord === 'object') {
        updatedAt = str(kvRecord.updated_at, 40);
      }
    } catch (e) {
      kvError = 'kv_read_failed';
    }
  } else {
    kvError = 'kv_binding_missing';
  }

  let merged;
  try {
    merged = mergeCatalog(kvRecord);
  } catch (e) {
    merged = { shops: builtinCatalog(), source: 'builtin', kvCount: 0 };
  }

  const withReviews = merged.shops.filter(function (s) { return s.review_count != null; }).length;

  const body = {
    ok: true,
    catalog: KV_KEY,
    version: CATALOG_VERSION,
    source: merged.source,
    kv_error: kvError,
    updated_at: updatedAt || '2026-12-25T00:00:00Z',
    count: merged.shops.length,
    meta: {
      review_data: withReviews > 0,
      review_shops: withReviews,
      note: withReviews > 0
        ? 'Review counts and ratings come from the KV catalog record.'
        : 'No review counts or ratings yet. "Popular" is a curated editor shortlist until real review data is written to KV (shops_catalog_v1).'
    },
    neighborhoods: NEIGHBORHOODS,
    categories: CATEGORIES,
    shops: merged.shops.map(function (s, i) {
      s.order = i;
      return s;
    })
  };

  if (request.method === 'HEAD') {
    return new Response(null, { status: 200, headers: { 'Cache-Control': 'public, max-age=60', 'X-Robots-Tag': 'noindex, nofollow' } });
  }
  return json(body, 200, 'public, max-age=60');
}
