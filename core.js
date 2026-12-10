// アイウォン 野菜の生育日記 — 計算の部分(画面・保存から切り離した純粋な関数。T-AIWON-NIKKI)
// 画面(index.html)と試験(test/core.test.mjs)の両方がここを読む。DOM・IndexedDB・ネットには触らない。
//
// 記録(entry)の形(schemaVersion 1):
//   { id, crop, takenAt(ISO), lat, lng, accuracy, memo, finding, greenRatio, source, photo(Blob), thumb(Blob) }
//   source … 'phone'(スマホで撮影)・'album'(アルバムから)・'camera'(後の段階: TP-Link の定点カメラ)・'import'(書き出しの読み込み)

export const SCHEMA_VERSION = 1;
export const DEFAULT_CROPS = ["玉ねぎ", "白菜", "キャベツ", "大根", "じゃがいも"];
export const ALL = "すべて";
export const UNKNOWN_PERSON = "不明";

// ---------------------------------------------------------------- 作物の一覧

/** 作物名を整える(前後の空白・全角空白を取る。空なら null) */
export function normalizeCropName(name) {
  const s = String(name ?? "")
    .replace(/[\s　]+/g, " ")
    .trim();
  return s ? s.slice(0, 20) : null;
}

/** 作物を足した新しい一覧。名前が空・同じ名前があるときは元のまま */
export function addCrop(list, name) {
  const n = normalizeCropName(name);
  if (!n || list.includes(n)) return list.slice();
  return [...list, n];
}

/** 作物を外した新しい一覧。最後の 1 つは外さない(撮る作物が無くなるため) */
export function removeCrop(list, name) {
  if (list.length <= 1) return list.slice();
  return list.filter((c) => c !== name);
}

/** 記録に出てくる作物も含めた並び(一覧から外した作物の記録も日記・地図で見えるように) */
export function cropsWithRecords(list, entries) {
  const out = list.slice();
  for (const e of entries) if (e.crop && !out.includes(e.crop)) out.push(e.crop);
  return out;
}

/** 作物ごとの記録の枚数(多いほど「よく使う」) */
export function cropUseCounts(crops, entries) {
  const counts = Object.fromEntries(crops.map((c) => [c, 0]));
  for (const e of entries) if (e.crop in counts) counts[e.crop] += 1;
  return counts;
}

/**
 * 作物の選択一覧を並べる・文字で絞り込む(品目が増えたときの一覧用。T-AIWON-NIKKI 2026-12-10)。
 * counts: 作物名→記録の枚数。inSeason: 今の時期にやる作業がある作物名の集合。
 * featured: 「今作っている」と決めた作物名の集合(記録がまだ無くても先頭に出す。2026-12-10 社長指示で追加)。
 * 優先度は featured(今作っている) > inSeason(今の時期) > 記録あり(よく使う) > それ以外。どれも無ければ元の並びのまま。
 * query があれば、前後の空白・区切り記号を無視した部分一致だけ残す。
 */
export function rankCropPicker(crops, { counts = {}, inSeason = null, featured = null, query = "" } = {}) {
  const norm = (s) =>
    String(s ?? "")
      .replace(/[\s　・･]+/g, "")
      .toLowerCase();
  const q = norm(query);
  const filtered = q ? crops.filter((c) => norm(c).includes(q)) : crops.slice();
  return filtered
    .map((c, i) => ({
      c,
      i,
      score: (featured?.has(c) ? 4 : 0) + (inSeason?.has(c) ? 2 : 0) + (counts[c] > 0 ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score || (counts[b.c] || 0) - (counts[a.c] || 0) || a.i - b.i)
    .map((x) => x.c);
}

// ---------------------------------------------------------------- 撮った人(2026-12-10 社長指示で追加)

/** 記録から「撮った人」を取り出す(無い・空なら 不明) */
export function personOf(e) {
  return e?.by || UNKNOWN_PERSON;
}

/** 撮った人を足した新しい一覧。名前が空・同じ名前があるときは元のまま(作物名と同じ整え方) */
export function addPerson(list, name) {
  const n = normalizeCropName(name);
  if (!n || list.includes(n)) return list.slice();
  return [...list, n];
}

/** 撮った人を外した新しい一覧。作物とは違い、最後の 1 人も外せる(外しても 不明 として撮れる) */
export function removePerson(list, name) {
  return list.filter((p) => p !== name);
}

/** 記録に出てくる撮った人も含めた並び(一覧から外した人の記録も日記・地図で見えるように。不明は含めない) */
export function peopleWithRecords(list, entries) {
  const out = list.slice();
  for (const e of entries) {
    const p = personOf(e);
    if (p !== UNKNOWN_PERSON && !out.includes(p)) out.push(p);
  }
  return out;
}

/** 撮った人ごとの記録の枚数(多いほど「よく使う」) */
export function personUseCounts(people, entries) {
  const counts = Object.fromEntries(people.map((p) => [p, 0]));
  for (const e of entries) {
    const p = personOf(e);
    if (p in counts) counts[p] += 1;
  }
  return counts;
}

// ---------------------------------------------------------------- 日時(日本時間で固定。端末やCIの時刻帯に左右されない)

const JST_MS = 9 * 3600 * 1000;
const WEEK = ["日", "月", "火", "水", "木", "金", "土"];

function jst(iso) {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return null;
  return new Date(t + JST_MS);
}

/** 2026-11-29 のような日付の鍵(日本時間) */
export function dayKey(iso) {
  const d = jst(iso);
  if (!d) return "";
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

/** 11月29日(日) */
export function fmtDay(iso) {
  const d = jst(iso);
  if (!d) return "";
  return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日(${WEEK[d.getUTCDay()]})`;
}

/** 11月29日(日) 10:28 */
export function fmtDayTime(iso) {
  const d = jst(iso);
  if (!d) return "";
  return `${fmtDay(iso)} ${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}

/** 11月29日 10時28分15秒(地図のピン。社長指示「何月何日何時何分何秒」) */
export function fmtFull(iso) {
  const d = jst(iso);
  if (!d) return "";
  return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日 ${d.getUTCHours()}時${d.getUTCMinutes()}分${d.getUTCSeconds()}秒`;
}

/** 11/29 */
export function fmtShort(iso) {
  const d = jst(iso);
  if (!d) return "";
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
}

/** 2 つの日時の、日本時間の暦での日数の差(同じ日なら 0) */
export function daysBetween(fromIso, toIso) {
  const a = dayKey(fromIso);
  const b = dayKey(toIso);
  if (!a || !b) return 0;
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
}

// ---------------------------------------------------------------- 写真の「葉の広がり」(ブラウザの中だけで計算。お金はかからない)

/**
 * 画素(RGBA の並び)のうち、葉の緑の画素の割合(0〜1)。
 * 緑の強さ ExG = 2G − R − B(農業の画像でよく使う指標)が閾値を超え、暗すぎない画素を葉と数える。
 * 土・枯れ草・空・ビニールのマルチは数えない。
 */
export function greenRatio(rgba, threshold = 20) {
  let green = 0;
  let total = 0;
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    if (rgba[i + 3] < 128) continue; // 透明は数えない
    total++;
    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];
    if (g < 35) continue; // 影の黒は数えない
    if (2 * g - r - b > threshold && g >= r && g >= b) green++;
  }
  return total ? green / total : 0;
}

/** 同じ作物の、指定の日時より前で一番新しい記録(なければ null) */
export function previousOf(entries, crop, takenAt) {
  const t = ms(takenAt);
  let best = null;
  for (const e of entries) {
    if (e.crop !== crop || !(ms(e.takenAt) < t)) continue;
    if (!best || ms(e.takenAt) > ms(best.takenAt)) best = e;
  }
  return best;
}

/** 日時の値(ミリ秒)。書き方(Z・+09:00)が混ざっても正しく比べるため */
const ms = (iso) => Date.parse(iso);
const byOld = (a, b) => ms(a.takenAt) - ms(b.takenAt);

/**
 * 写真ごとの短い所見(一言)。葉の広がり・前回からの違い・何日ぶりか。
 * ratio は greenRatio の値。prev は同じ作物の前回の記録(無ければ null)。
 * 画面の写り方(近い・遠い・角度)でも変わるので「目安」と添える。
 */
export function makeFinding({ ratio, prev, takenAt }) {
  const pct = Math.round(ratio * 100);
  const head = `葉の広がり ${pct}%`;
  if (!prev || prev.greenRatio == null) {
    if (pct < 3) return `${head}。葉がほとんど写っていません(植え付け前・土だけ・写り方の可能性)`;
    return `${head}。この作物の最初の記録です`;
  }
  const days = daysBetween(prev.takenAt, takenAt);
  const when = days <= 0 ? "同じ日の前回" : `${days}日前(${fmtShort(prev.takenAt)})`;
  const diff = pct - Math.round(prev.greenRatio * 100);
  if (Math.abs(diff) < 3) return `${head}。${when}とほぼ同じです`;
  if (diff > 0) {
    const pace = days > 0 ? `・1日あたり ${(diff / days).toFixed(1)}` : "";
    return `${head}。${when}より ${diff} ポイント広がりました(目安${pace})`;
  }
  return `${head}。${when}より ${-diff} ポイント少なく見えます(収穫・枯れ・写り方の可能性)`;
}

// ---------------------------------------------------------------- 絞り込み・並べ方

/** 作物・日付(dayKey)・撮った人で絞る。それぞれ ALL か空なら絞らない */
export function filterEntries(entries, { crop = ALL, day = ALL, by = ALL } = {}) {
  return entries.filter(
    (e) =>
      (crop === ALL || !crop || e.crop === crop) &&
      (day === ALL || !day || dayKey(e.takenAt) === day) &&
      (by === ALL || !by || personOf(e) === by),
  );
}

/** 位置のある記録だけ */
export function withLocation(entries) {
  return entries.filter((e) => Number.isFinite(e.lat) && Number.isFinite(e.lng));
}

/** 位置の無い記録だけ(地図に出ない記録の一覧用) */
export function withoutLocation(entries) {
  return entries.filter((e) => !(Number.isFinite(e.lat) && Number.isFinite(e.lng)));
}

/**
 * 登録の瞬間に残す位置を決める。写真の EXIF に位置があればそちらを優先し、
 * 無ければ端末の GPS(navigator.geolocation)、どちらも無ければ null(あとで地図から手で指す)。
 * 戻り値: { lat, lng, accuracy, source:'exif'|'gps' } か null
 */
export function pickLocation({ exif = null, gps = null } = {}) {
  if (exif && Number.isFinite(exif.lat) && Number.isFinite(exif.lng))
    return { lat: exif.lat, lng: exif.lng, accuracy: exif.accuracy ?? null, source: "exif" };
  if (gps && Number.isFinite(gps.lat) && Number.isFinite(gps.lng))
    return { lat: gps.lat, lng: gps.lng, accuracy: gps.accuracy ?? null, source: "gps" };
  return null;
}

/** 一覧・地図に出す位置の説明。アルバムの写真を GPS(今の位置)で補ったときは目安と断る */
export function locLabel(e) {
  if (!Number.isFinite(e.lat) || !Number.isFinite(e.lng)) return "📍 場所なし";
  if (e.locSource === "manual") return "📍 手で指した場所";
  if (e.locSource === "gps" && e.source === "album") return "📍 今の位置(目安)";
  return "📍 撮った場所あり";
}

/** 記録のある日付の一覧(新しい順) */
export function daysOf(entries) {
  return [...new Set(entries.map((e) => dayKey(e.takenAt)).filter(Boolean))].sort().reverse();
}

/**
 * 作物ごとのタイムライン。古い順に日ごとにまとめ、最初の記録から何日目かを付ける。
 * 戻り値: { crop, first, last, count, days: [{ day, dayNo, entries:[...] }] }
 */
export function timeline(entries, crop) {
  const list = entries.filter((e) => e.crop === crop).sort(byOld);
  if (!list.length) return { crop, first: null, last: null, count: 0, days: [] };
  const first = list[0].takenAt;
  const days = [];
  for (const e of list) {
    const k = dayKey(e.takenAt);
    let g = days[days.length - 1];
    if (!g || g.day !== k) {
      g = { day: k, dayNo: daysBetween(first, e.takenAt) + 1, entries: [] };
      days.push(g);
    }
    g.entries.push(e);
  }
  return { crop, first, last: list[list.length - 1].takenAt, count: list.length, days };
}

/** 全作物の新しい順(日記の「すべて」) */
export function newestFirst(entries) {
  return entries.slice().sort((a, b) => byOld(b, a));
}

/** 成長の比較の並び: 1 日 1 枚(その日の最後の写真)を古い順に、最大 max 枚(多いときは間引いて最初と最後を残す) */
export function growthStrip(entries, crop, max = 12) {
  const tl = timeline(entries, crop);
  const perDay = tl.days.map((d) => ({ ...d.entries[d.entries.length - 1], dayNo: d.dayNo }));
  if (perDay.length <= max) return perDay;
  const out = [];
  for (let i = 0; i < max; i++) out.push(perDay[Math.round((i * (perDay.length - 1)) / (max - 1))]);
  return out;
}

// ---------------------------------------------------------------- 写真の EXIF(アルバムから選んだ写真の撮影日時と位置)

/**
 * JPEG の EXIF から撮影日時(DateTimeOriginal)と GPS を読む。読めない所は null。
 * buf は ArrayBuffer。日時は日本時間とみなして ISO にする(カメラの時計は時刻帯を持たないため)。
 */
export function readExif(buf) {
  const out = { takenAt: null, lat: null, lng: null };
  try {
    const v = new DataView(buf);
    if (v.getUint16(0) !== 0xffd8) return out;
    let p = 2;
    while (p + 4 < v.byteLength) {
      const marker = v.getUint16(p);
      const len = v.getUint16(p + 2);
      if (marker === 0xffe1 && v.getUint32(p + 4) === 0x45786966) return parseTiff(v, p + 10, out);
      if ((marker & 0xff00) !== 0xff00) break;
      p += 2 + len;
    }
  } catch {
    // 壊れた EXIF は無いものとして扱う(写真自体は保存する)
  }
  return out;
}

function parseTiff(v, t, out) {
  const le = v.getUint16(t) === 0x4949;
  const u16 = (o) => v.getUint16(t + o, le);
  const u32 = (o) => v.getUint32(t + o, le);
  const ifd = (off) => {
    const n = u16(off);
    const tags = {};
    for (let i = 0; i < n; i++) {
      const e = off + 2 + i * 12;
      tags[u16(e)] = { type: u16(e + 2), count: u32(e + 4), at: e + 8 };
    }
    return tags;
  };
  const ascii = (tag) => {
    const at = tag.count > 4 ? u32(tag.at) : tag.at;
    let s = "";
    for (let i = 0; i < tag.count - 1; i++) s += String.fromCharCode(v.getUint8(t + at + i));
    return s;
  };
  const rationals = (tag) => {
    const at = u32(tag.at);
    const a = [];
    for (let i = 0; i < tag.count; i++) {
      const den = u32(at + i * 8 + 4);
      a.push(den ? u32(at + i * 8) / den : 0);
    }
    return a;
  };
  const ifd0 = ifd(u32(4));
  if (ifd0[0x8769]) {
    const ex = ifd(u32(ifd0[0x8769].at));
    const dt = ex[0x9003] ?? ex[0x9004];
    if (dt) {
      const m = ascii(dt).match(/^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/);
      if (m) out.takenAt = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}+09:00`).toISOString();
    }
  }
  if (ifd0[0x8825]) {
    const g = ifd(u32(ifd0[0x8825].at));
    if (g[2] && g[4]) {
      const dms = (a) => a[0] + a[1] / 60 + a[2] / 3600;
      const latRef = g[1] ? String.fromCharCode(v.getUint8(g[1].at + t)) : "N";
      const lngRef = g[3] ? String.fromCharCode(v.getUint8(g[3].at + t)) : "E";
      const lat = dms(rationals(g[2])) * (latRef === "S" ? -1 : 1);
      const lng = dms(rationals(g[4])) * (lngRef === "W" ? -1 : 1);
      if (Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0)) {
        out.lat = lat;
        out.lng = lng;
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------- 書き出し・読み込み(スマホを替えるとき・PC に写すとき・後の段階の定点カメラの取り込み口)

/**
 * 書き出しの形を作る。写真は data URL(文字)にしたものを photoData として渡す。
 * { schemaVersion, app, exportedAt, crops, entries:[{...entry, photo:undefined, thumb:undefined, photoData}] }
 */
export function buildExport({ crops, entries, exportedAt }) {
  return {
    schemaVersion: SCHEMA_VERSION,
    app: "aiwon-nikki",
    exportedAt,
    crops: crops.slice(),
    entries: entries.map(({ photo, thumb, id, ...rest }) => ({ ...rest })),
  };
}

/**
 * 読み込む前の確かめ。正しければ { ok:true, crops, entries }、だめなら { ok:false, reason }。
 * 定点カメラ(後の段階)からの取り込みも同じ形で入れる: source:'camera'・photoData(data URL)・takenAt・crop。
 */
export function validateImport(obj) {
  if (!obj || typeof obj !== "object")
    return { ok: false, reason: "生育日記の書き出しファイルではありません" };
  if (obj.app !== "aiwon-nikki") return { ok: false, reason: "生育日記の書き出しファイルではありません" };
  if (obj.schemaVersion !== SCHEMA_VERSION)
    return { ok: false, reason: `版が違います(${obj.schemaVersion})` };
  if (!Array.isArray(obj.entries)) return { ok: false, reason: "記録がありません" };
  const entries = [];
  const errors = [];
  obj.entries.forEach((e, i) => {
    if (!e || typeof e.crop !== "string" || !e.crop) return errors.push(`${i + 1} 件目: 作物がありません`);
    if (!e.takenAt || Number.isNaN(Date.parse(e.takenAt)))
      return errors.push(`${i + 1} 件目: 日時が読めません`);
    if (typeof e.photoData !== "string" || !e.photoData.startsWith("data:image/"))
      return errors.push(`${i + 1} 件目: 写真がありません`);
    entries.push({
      crop: e.crop,
      takenAt: new Date(e.takenAt).toISOString(),
      lat: Number.isFinite(e.lat) ? e.lat : null,
      lng: Number.isFinite(e.lng) ? e.lng : null,
      accuracy: Number.isFinite(e.accuracy) ? e.accuracy : null,
      memo: typeof e.memo === "string" ? e.memo : "",
      finding: typeof e.finding === "string" ? e.finding : "",
      greenRatio: Number.isFinite(e.greenRatio) ? e.greenRatio : null,
      source: typeof e.source === "string" ? e.source : "import",
      photoData: e.photoData,
    });
  });
  const crops = Array.isArray(obj.crops) ? obj.crops.map(normalizeCropName).filter(Boolean) : [];
  return { ok: true, crops, entries, errors };
}

/** 同じ記録を二重に入れないための鍵(作物+撮影日時) */
export function entryKey(e) {
  return `${e.crop}|${new Date(e.takenAt).toISOString()}`;
}

// ---------------------------------------------------------------- AI の所見(任意。Gemini API の無料枠。鍵を入れたときだけ使う)
// 既定はブラウザの中の計算(makeFinding)だけで、外へは何も送らない。
// 設定で Gemini の鍵(Google AI Studio で無料で発行)を入れたときだけ、縮めた写真 2 枚(今回・前回)を送って一言をもらう。
// 無料枠は Google が送った中身を改善に使うことがあるので、畑の写真以外(人の顔・書類)は撮らない前提。

export const GEMINI_DEFAULT_MODEL = "gemini-2.5-flash";

/** Gemini の generateContent に送る中身。画像は data URL の base64 部分(jpeg) */
export function buildGeminiRequest({ crop, localFinding, nowJpegB64, prevJpegB64, days }) {
  const parts = [
    {
      text: `畑の${crop}の生育記録の写真です。${prevJpegB64 ? `1 枚目が今回、2 枚目が${days ?? "?"}日前の前回です。` : "1 枚だけです。"}葉の広がり・株の大きさ・前回からの違いを、農家の職人が読む日本語で 40 字以内の一言にしてください。病気や害虫らしいものが見えるときだけ「〜の疑い」と添えてください。前置き・記号・改行は付けないでください。${localFinding ? `参考(画素で数えた目安): ${localFinding}` : ""}`,
    },
    { inline_data: { mime_type: "image/jpeg", data: nowJpegB64 } },
  ];
  if (prevJpegB64) parts.push({ inline_data: { mime_type: "image/jpeg", data: prevJpegB64 } });
  return {
    contents: [{ role: "user", parts }],
    generationConfig: { maxOutputTokens: 2000, temperature: 0.3 },
  };
}

/** Gemini の答えから一言を取り出す(取れなければ null)。長すぎる・改行は整える */
/** Gemini が断ったときに、画面に出す理由(HTTP の番号から)。職人が読んで次に何をすればよいか分かる言い方にする */
export function aiErrorMessage(status) {
  if (status === 400 || status === 401 || status === 403)
    return "鍵が違うか、使えない鍵です。鍵を貼り直してください";
  if (status === 404) return "モデルの名前が見つかりません。モデルの欄を空にしてください";
  if (status === 429) return "今日の無料の回数を使い切りました。明日また付きます";
  if (status >= 500) return "Google の側が混んでいます。しばらくして撮り直してください";
  if (status === 0) return "電波がありません。🌱 の一言だけ付けました";
  return `AI の一言を取れませんでした(${status})`;
}

/** 鍵を試すときの最小の問い(写真を送らない) */
export function buildGeminiPing() {
  return {
    contents: [{ role: "user", parts: [{ text: "接続の確認です。「OK」とだけ答えてください。" }] }],
    generationConfig: { maxOutputTokens: 200 },
  };
}

/** 中継(relay/Code.gs)に送る中身。問いの文は中継の側で組み立てる(何でも通す中継にしない) */
export function buildRelayRequest({ crop, localFinding, nowJpegB64, prevJpegB64, days }) {
  return {
    app: "aiwon-nikki",
    kind: "finding",
    crop,
    localFinding: localFinding || "",
    days: days ?? null,
    now: nowJpegB64,
    prev: prevJpegB64 ?? null,
  };
}

export function buildRelayPing() {
  return { app: "aiwon-nikki", kind: "ping" };
}

// ---------------------------------------------------------------- 作物の一覧を中継(共有データ)と合わせる(T-AIWON-NIKKI 2026-12-10)

/** 中継に「共有の作物一覧をください」と送る中身 */
export function buildCropsGetRequest() {
  return { app: "aiwon-nikki", kind: "crops_get" };
}

/** 中継に「共有の作物一覧をこれにして」と送る中身 */
export function buildCropsSetRequest(crops) {
  return { app: "aiwon-nikki", kind: "crops_set", crops };
}

/**
 * 中継から受け取った・書き出しファイルから読み込んだ作物一覧を確かめる。
 * 配列でない・空・名前が整わない物だけの一覧なら、元の一覧(fallback)のまま。
 */
export function sanitizeCropList(input, fallback) {
  if (!Array.isArray(input)) return fallback.slice();
  const out = [];
  for (const raw of input) {
    const n = normalizeCropName(raw);
    if (n && !out.includes(n)) out.push(n);
    if (out.length >= 60) break; // 品目が増えすぎたときの保険
  }
  return out.length ? out : fallback.slice();
}

/** 中継が断ったときに画面に出す理由。鍵は中継の中にあるので「鍵を貼り直して」とは言わない */
export function relayErrorMessage(resp) {
  if (resp?.reason === "nokey") return "AI の準備がまだです(中継に鍵が入っていません)";
  if (resp?.reason === "limit") return "今日の回数を使い切りました。明日また付きます";
  if (resp?.reason === "gemini") {
    const s = resp.status;
    if (s === 400 || s === 401 || s === 403 || s === 404)
      return `AI の準備ができていません(${s})。事務所に知らせてください`;
    return aiErrorMessage(s);
  }
  return "AI の一言を取れませんでした";
}

/** AI の一言をどこから取るか: "key" = 自分の鍵 / "relay" = 中継 / "off" = 使わない */
export function aiMode(conf, relayUrl) {
  if (conf?.off) return "off";
  if (conf?.key) return "key";
  return relayUrl ? "relay" : "off";
}

export function parseGeminiText(resp) {
  const t = resp?.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? "")
    .join("")
    .replace(/\s+/g, " ")
    .trim();
  if (!t) return null;
  return t.length > 80 ? `${t.slice(0, 79)}…` : t;
}

// ---------------------------------------------------------------- 使い方の案内(初めて開いたときと、設定の「使い方を見る」)

/** 案内の 1 枚ずつ。tab = その間に見せる画面、target = 光らせる所("tab" = 下のその画面のボタン / "settings" = 右上の設定 / null) */
export const TOUR_STEPS = [
  {
    tab: "capture",
    target: null,
    title: "ようこそ",
    text: "畑で写真を撮るだけで、作物ごとの生育日記になります。使い方を 5 つだけ案内します。",
  },
  {
    tab: "capture",
    target: "tab",
    title: "① 撮る",
    text: "作物を選んで、大きな赤いボタンで撮ります。日時と場所は自動で入ります。一言メモは押すだけです。",
  },
  {
    tab: "diary",
    target: "tab",
    title: "② 日記",
    text: "撮った写真が作物ごと・日付順に並びます。🌱 は葉の広がりの目安、🤖 は AI の一言です。",
  },
  {
    tab: "map",
    target: "tab",
    title: "③ 地図",
    text: "撮った場所が航空写真にピンで出ます。ピンを押すと、いつ撮った写真かが秒まで出ます。",
  },
  {
    tab: "compare",
    target: "tab",
    title: "④ 比べる",
    text: "同じ作物の写真を日付順に並べて、育ち方を見比べられます。2 枚を選んで並べることもできます。",
  },
  {
    tab: "capture",
    target: "settings",
    title: "⑤ 設定",
    text: "作物を足す・外す、記録の書き出しはここです。この案内も「使い方を見る」でもう一度見られます。",
  },
];

/** 案内を進める・戻る(端では止まる)。最後で進むと null(= 終わり) */
export function tourNext(i) {
  return i + 1 < TOUR_STEPS.length ? i + 1 : null;
}
export function tourPrev(i) {
  return Math.max(0, i - 1);
}

// ---------------------------------------------------------------- 文字を HTML に入れるとき

export function esc(s) {
  return String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
}
