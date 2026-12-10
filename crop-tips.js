// アイウォン 野菜の生育日記 — 品目ごとのワンポイントアドバイス(T-AIWON-NIKKI)。
// DOM・IndexedDB・ネットには触らない(index.html と試験の両方がここを読む)。
// データの中身(品目ごとの時期・コツ)は crop-tips-data.js。ここは探す・今の時期の作業を選ぶだけの純粋な関数。
//
// あとで別の本(例: 野菜づくり大百科)の情報を足すときは、registerCropTipSource(tip, source) を呼ぶ。
// 同じ id の品目があれば出典・時期を追記する(今ある出典は消さない)。

import { CROP_TIPS } from "./crop-tips-data.js";

export const DEFAULT_SOURCE = {
  label: "奈良県 菜園づくりのポイント",
  note: "奈良県平坦部基準。山間部は時期が前後します",
};

const registry = new Map(); // id -> { id, names, calendar, start, pest, sources:[{label,url,note}] }

/** 品目データを登録する(同じ id が既にあれば、出典・作業時期を追記する。置き換えない) */
export function registerCropTipSource(tip, source = DEFAULT_SOURCE) {
  const src = { label: source.label ?? "", url: tip.sourceUrl ?? "", note: source.note ?? "" };
  const existing = registry.get(tip.id);
  if (!existing) {
    registry.set(tip.id, {
      id: tip.id,
      names: tip.names.slice(),
      calendar: (tip.calendar ?? []).map((c) => ({ ...c })),
      start: tip.start ?? null,
      pest: tip.pest ?? "",
      sources: [src],
    });
    return;
  }
  for (const n of tip.names) if (!existing.names.includes(n)) existing.names.push(n);
  if (tip.calendar?.length) existing.calendar.push(...tip.calendar.map((c) => ({ ...c })));
  if (!existing.start && tip.start) existing.start = tip.start;
  if (!existing.pest && tip.pest) existing.pest = tip.pest;
  existing.sources.push(src);
}

export function resetRegistry() {
  registry.clear();
}

// 品目ごとに出典を替えたいとき(奈良県のページに無い品種など)は、データ側に ownSource を持たせる
for (const t of CROP_TIPS) registerCropTipSource(t, t.ownSource ?? DEFAULT_SOURCE);

function matchKey(s) {
  return String(s ?? "")
    .replace(/[\s　・･]+/g, "")
    .toLowerCase();
}

/** 作物名(表記ゆれ可)から一致する品目データを探す。無ければ null */
export function findCropTip(cropName) {
  const key = matchKey(cropName);
  if (!key) return null;
  for (const tip of registry.values()) {
    if (tip.names.some((n) => matchKey(n) === key)) return tip;
  }
  // 完全一致が無ければ、部分一致(「ピーマン」で「ピーマン・トウガラシ」に当たる、など)
  for (const tip of registry.values()) {
    if (tip.names.some((n) => key && (key.includes(matchKey(n)) || matchKey(n).includes(key)))) return tip;
  }
  return null;
}

/** 指定の月(1〜12)にやる作業(無ければ空配列) */
export function tasksForMonth(tip, month) {
  if (!tip) return [];
  return tip.calendar.filter((c) => c.months.includes(month));
}

/** now(Date か ISO 文字列)の日本時間の月に、やる作業 */
export function currentTasks(tip, now = new Date()) {
  return tasksForMonth(tip, jstMonth(now));
}

/** 日本時間の月(1〜12)。core.js の時刻の考え方(JST固定・端末やCIの時刻帯に左右されない)に合わせる */
export function jstMonth(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  const jst = new Date(d.getTime() + 9 * 3600 * 1000);
  return jst.getUTCMonth() + 1;
}

/** 登録されている全品目(設定画面での一覧用などに) */
export function allCropTips() {
  return Array.from(registry.values());
}
