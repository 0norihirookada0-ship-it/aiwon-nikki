// アイウォン 野菜の生育日記 — 連作チェック(同じ場所で同じ科の野菜を続けて作っていないか。T-AIWON-NIKKI)。
// DOM・IndexedDB・ネットには触らない(index.html と試験の両方がここを読む)。
//
// 休む年数の元(どちらも本の表を画像で確かめた頁。文章は写さず、年数だけを使う):
//   百 = 板木利隆「決定版 野菜づくり大百科」(家の光協会 2020) p.464〜465
//   基 = 堀江武 監修「図解でよくわかる 農業のきほん」(誠文堂新光社) p.33
// 読込ノートは Drive の 50_用地山林/03_農林_参考書籍/。本によって年数が違う品目は、両方を出す(こちらで 1 つに決めない)。
// 科(ナス科・ウリ科など)は一般的な植物の分類。品目の id は crop-tips-data.js と同じ。

import { findCropTip } from "./crop-tips.js";

export const ROTATION_BOOKS = {
  // url は社内の Drive に置いた本の頁の写し(共有していないので、開けるのは Drive を見られる人だけ)
  hyakka: {
    label: "野菜づくり大百科",
    page: "p.464〜465",
    url: "https://drive.google.com/file/d/1aSzjI88TdUQe4r1eYxI4wPDmCauEAH--/view",
  },
  kihon: {
    label: "農業のきほん",
    page: "p.33",
    url: "https://drive.google.com/file/d/12u9C8W5dZfCxwewAxp04p-LdjT8mpmkh/view",
  },
};

/** 品目 id → 科 */
export const FAMILY = {
  tomato: "ナス科",
  nasu: "ナス科",
  "piiman-tougarashi": "ナス科",
  jagaimo: "ナス科",
  kyuuri: "ウリ科",
  kabocha: "ウリ科",
  suika: "ウリ科",
  meron: "ウリ科",
  hayatouri: "ウリ科",
  kyabetsu: "アブラナ科",
  hakusai: "アブラナ科",
  daikon: "アブラナ科",
  kabu: "アブラナ科",
  komatsuna: "アブラナ科",
  shirona: "アブラナ科",
  "mizuna-mibuna": "アブラナ科",
  "burokkori-karifurawa": "アブラナ科",
  edamame: "マメ科",
  kuro_edamame: "マメ科",
  endou: "マメ科",
  soramame: "マメ科",
  tamanegi: "ヒガンバナ科(ネギの仲間)",
  negi: "ヒガンバナ科(ネギの仲間)",
  ninniku: "ヒガンバナ科(ネギの仲間)",
  nira: "ヒガンバナ科(ネギの仲間)",
  wakegi: "ヒガンバナ科(ネギの仲間)",
  ninjin: "セリ科",
  serori: "セリ科",
  mitsuba: "セリ科",
  shungiku: "キク科",
  gobou: "キク科",
  hourensou: "ヒユ科",
  toumorokoshi: "イネ科",
  ichigo: "バラ科",
  satoimo: "サトイモ科",
  konnyaku: "サトイモ科",
  shouga: "ショウガ科",
  satsumaimo: "ヒルガオ科",
  okura: "アオイ科",
  moroheiya: "アオイ科",
  yamanoimo: "ヤマノイモ科",
  asparagus: "キジカクシ科",
};

/** 品目 id → 同じ場所で休む年数 [短い, 長い] と、どの本か */
export const REST = {
  hourensou: [
    { years: [1, 1], book: "hyakka" },
    { years: [1, 1], book: "kihon" },
  ],
  kabu: [
    { years: [1, 1], book: "hyakka" },
    { years: [1, 1], book: "kihon" },
  ],
  "mizuna-mibuna": [{ years: [1, 1], book: "hyakka" }],
  nira: [{ years: [2, 2], book: "hyakka" }],
  mitsuba: [
    { years: [2, 2], book: "hyakka" },
    { years: [1, 1], book: "kihon" },
  ],
  serori: [{ years: [2, 2], book: "hyakka" }],
  kyuuri: [
    { years: [2, 2], book: "hyakka" },
    { years: [2, 2], book: "kihon" },
  ],
  ichigo: [{ years: [2, 2], book: "hyakka" }],
  jagaimo: [{ years: [2, 2], book: "kihon" }],
  kyabetsu: [{ years: [2, 2], book: "kihon" }],
  tomato: [
    { years: [3, 4], book: "hyakka" },
    { years: [3, 4], book: "kihon" },
  ],
  "piiman-tougarashi": [
    { years: [3, 4], book: "hyakka" },
    { years: [3, 4], book: "kihon" },
  ],
  nasu: [
    { years: [3, 4], book: "hyakka" },
    { years: [5, 6], book: "kihon" },
  ],
  hakusai: [
    { years: [3, 4], book: "hyakka" },
    { years: [2, 2], book: "kihon" },
  ],
  meron: [
    { years: [3, 4], book: "hyakka" },
    { years: [3, 4], book: "kihon" },
  ],
  soramame: [{ years: [3, 4], book: "hyakka" }],
  satoimo: [
    { years: [3, 4], book: "hyakka" },
    { years: [3, 4], book: "kihon" },
  ],
  "burokkori-karifurawa": [{ years: [3, 4], book: "hyakka", note: "カリフラワーの年数" }],
  gobou: [
    { years: [3, 4], book: "hyakka" },
    { years: [5, 6], book: "kihon" },
  ],
  endou: [
    { years: [4, 5], book: "hyakka" },
    { years: [5, 6], book: "kihon" },
  ],
  suika: [
    { years: [4, 5], book: "hyakka" },
    { years: [5, 6], book: "kihon" },
  ],
  shouga: [{ years: [4, 5], book: "hyakka" }],
};

/** 品目 id → 連作障害が出にくいと書いてある本 */
export const STRONG = {
  satsumaimo: ["hyakka", "kihon"],
  tamanegi: ["hyakka", "kihon"],
  kabocha: ["hyakka"],
  komatsuna: ["hyakka"],
  ninjin: ["kihon"],
  negi: ["kihon"],
  ninniku: ["kihon"],
  toumorokoshi: ["kihon"],
  shouga: ["kihon"], // 百は 4〜5 年あける。本で分かれるので両方を出す
};

function bookRef(key) {
  const b = ROTATION_BOOKS[key];
  return `${b.label} ${b.page}`;
}

function yearsText([a, b]) {
  return a === b ? `${a} 年` : `${a}〜${b} 年`;
}

/**
 * 作物名(表記ゆれ可)から連作の情報を出す。品目が分からない・科を持っていないときは null。
 * 戻り値: { id, family, rest:[{years,book,note}], strong:[book], minYears, maxYears, text, sources:[文字], sourceLinks:[{label,url}] }
 */
export function rotationInfo(cropName) {
  const tip = findCropTip(cropName);
  if (!tip) return null;
  const family = FAMILY[tip.id];
  if (!family) return null;
  const rest = REST[tip.id] ?? [];
  const strong = STRONG[tip.id] ?? [];
  const minYears = rest.length ? Math.min(...rest.map((r) => r.years[0])) : 0;
  const maxYears = rest.length ? Math.max(...rest.map((r) => r.years[1])) : 0;
  let text;
  if (rest.length) {
    const split = strong.length
      ? `。${strong.map((k) => ROTATION_BOOKS[k].label).join("・")}は「連作障害が出にくい」としている(本で違う)`
      : "";
    const same = rest.every((r) => r.years[0] === rest[0].years[0] && r.years[1] === rest[0].years[1]);
    const note = rest.map((r) => r.note).find(Boolean);
    text = same
      ? `${family}。同じ場所では ${yearsText(rest[0].years)}あける${note ? `(${note})` : ""}${split}`
      : `${family}。同じ場所では ${rest.map((r) => `${yearsText(r.years)}(${ROTATION_BOOKS[r.book].label})`).join("/")}あける(本で違う)${split}`;
  } else if (strong.length) {
    text = `${family}。連作障害は出にくい野菜`;
  } else {
    text = `${family}。休む年数は本に記載なし。同じ科を続けて作らないのが基本`;
  }
  const keys = [...new Set([...rest.map((r) => r.book), ...strong])];
  return {
    id: tip.id,
    family,
    rest,
    strong,
    minYears,
    maxYears,
    text,
    sources: keys.map(bookRef),
    sourceLinks: keys.map((k) => ({ label: bookRef(k), url: ROTATION_BOOKS[k].url })),
  };
}

/** 2 点の距離(m) */
export function distanceM(a, b) {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const DAY = 86400000;

/**
 * これから記録する作物 crop を、場所 (lat, lng) で作るときの連作の注意。
 * 近く(radiusM 以内)の過去の記録から、同じ科の「前の作」を探す。
 * - 同じ作物の続きの記録(gapDays 以内の間隔でつながる今の作)は数えない
 * - 別の作物でも、最後の記録が activeDays 以内のもの(今となりで育てている)は数えない
 * - 休む年数の長いほう(maxYears)より前の作は数えない。年数の無い作物・出にくい作物は注意を出さない
 * 戻り値: [{ crop, family, lastAt, daysAgo, minYears, maxYears, within }](新しい順。within = 短いほうの年数の内側か)
 */
export function rotationWarnings({
  crop,
  lat,
  lng,
  now = new Date(),
  entries = [],
  radiusM = 10,
  gapDays = 120,
  activeDays = 60,
}) {
  const info = rotationInfo(crop);
  if (!info || !info.maxYears) return [];
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return [];
  const t0 = (now instanceof Date ? now : new Date(now)).getTime();
  const near = entries
    .filter((e) => Number.isFinite(e.lat) && Number.isFinite(e.lng) && distanceM({ lat, lng }, e) <= radiusM)
    .map((e) => ({ crop: e.crop, t: new Date(e.takenAt).getTime(), info: rotationInfo(e.crop) }))
    .filter((e) => Number.isFinite(e.t) && e.t <= t0 && e.info && e.info.family === info.family);
  const byId = new Map();
  for (const e of near) {
    if (!byId.has(e.info.id)) byId.set(e.info.id, []);
    byId.get(e.info.id).push(e);
  }
  const out = [];
  for (const [id, list] of byId) {
    list.sort((a, b) => b.t - a.t);
    let prev;
    if (id === info.id) {
      // 今の作: 今から gapDays 以内の間隔でさかのぼれる記録は同じ作として除く
      let edge = t0;
      prev = list.find((e) => {
        if (edge - e.t <= gapDays * DAY) {
          edge = e.t;
          return false;
        }
        return true;
      });
    } else {
      prev = t0 - list[0].t <= activeDays * DAY ? null : list[0];
    }
    if (!prev) continue;
    const daysAgo = Math.floor((t0 - prev.t) / DAY);
    if (daysAgo > info.maxYears * 365) continue;
    out.push({
      crop: prev.crop,
      family: info.family,
      lastAt: new Date(prev.t).toISOString(),
      daysAgo,
      minYears: info.minYears,
      maxYears: info.maxYears,
      within: daysAgo <= info.minYears * 365,
    });
  }
  return out.sort((a, b) => a.daysAgo - b.daysAgo);
}

/** 「3 か月前」「1 年 2 か月前」 */
export function agoText(daysAgo) {
  if (daysAgo < 45) return `${daysAgo} 日前`;
  const months = Math.round(daysAgo / 30.4);
  if (months < 12) return `${months} か月前`;
  const y = Math.floor(months / 12);
  const m = months % 12;
  return m ? `${y} 年 ${m} か月前` : `${y} 年前`;
}

/** 注意の 1 行(画面に出す文) */
export function warningText(crop, w) {
  const need = w.minYears === w.maxYears ? `${w.maxYears} 年` : `${w.minYears}〜${w.maxYears} 年`;
  const same = w.crop === crop ? `${w.crop}` : `${w.crop}(同じ${w.family})`;
  return `この場所の近くで、${agoText(w.daysAgo)}に${same}を記録しています。${crop}は同じ場所で ${need}あけるのが目安です`;
}
