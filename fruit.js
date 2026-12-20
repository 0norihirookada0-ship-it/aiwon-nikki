// アイウォン 野菜の生育日記 — 果実(果樹)のワンポイント(T-AIWON-NIKKI)。
// DOM・IndexedDB・ネットには触らない(index.html と試験の両方がここを読む)。
//
// 元は 堀江武 監修「図解でよくわかる 農業のきほん」(誠文堂新光社) 第 8 章 果樹良果多収のきほん。
// 表と図は頁を画像で確かめた(文章は写さず、数字と分類だけを使い、説明は自社の言葉にしてある):
//   p.97  おもな果樹の結実開始年齢と盛果期(12 種)
//   p.99  落葉果樹での栄養成長と生殖成長の例(月ごとの生育過程)
//   p.101 果樹タイプによる養分蓄積の場所
//   p.103 花芽のつき方と果実のなり方
// 本に名前の無い果樹のタイプ(落葉・常緑など)は一般的な分類で、kindFromBook: false にしてある。
// 果樹ごとの作業の月(剪定・摘果・収穫の時期)は本に無いので持たない。月ごとの表示は「落葉果樹の例」だけ。

// 出典は書名と頁だけを出す(本の頁へのリンクは付けない。2026-12-20 社長)
export const FRUIT_PAGES = {
  age: {
    label: "農業のきほん p.97",
  },
  cycle: {
    label: "農業のきほん p.99",
  },
  store: {
    label: "農業のきほん p.101",
  },
  bud: {
    label: "農業のきほん p.103",
  },
};

/** 果樹のタイプ(p.100〜101)。store = 養分を貯める場所、prune = 剪定で気をつけること */
export const KINDS = {
  rakuyoKoboku: {
    label: "落葉する高木の果樹",
    deciduous: true,
    store: "その年に伸びた枝・幹・根に養分を貯める。よく貯めた木ほど冬の寒さに強い",
    prune: "古い枝は切ってよい。実をならせすぎると貯えが減り、翌年の育ちに響く",
  },
  rakuyoTsuru: {
    label: "落葉するつる性の果樹",
    deciduous: true,
    store: "養分はおもに根に貯める",
    prune: "古いつるを切り、若いつるを残す。地上の部分は多少切ってもよい",
  },
  rakuyoTeiboku: {
    label: "落葉する低木の果樹",
    deciduous: true,
    store: "養分はおもに根に貯める",
    prune: "古い枝を切り、若い枝を残す",
  },
  joryoku: {
    label: "一年じゅう葉のある果樹(常緑)",
    deciduous: false,
    store: "冬の葉に、翌年に使う養分を貯めている",
    prune: "冬に葉を落とさない。剪定で葉をたくさん取らない",
  },
};

/**
 * 花芽のつき方(p.103)。
 * mixed = 混合花芽(花芽から葉や枝も出る。その年に伸びた枝に実がなる)
 * pure  = 純正花芽(花芽からは花だけ。前の年の枝にじかに実がなる)
 */
export const BUDS = {
  mixedTipTip: { type: "mixed", bud: "枝の先の芽", fruit: "伸びた枝の先", tip: true },
  mixedTipMid: { type: "mixed", bud: "枝の先の芽", fruit: "伸びた枝の中ほど", tip: true },
  mixedUpperTip: { type: "mixed", bud: "枝の中ほど〜先の芽", fruit: "伸びた枝の先", tip: true },
  mixedUpperMid: { type: "mixed", bud: "枝の中ほど〜先の芽", fruit: "伸びた枝の中ほど", tip: true },
  mixedMidTip: { type: "mixed", bud: "枝の中ほどの芽", fruit: "伸びた枝の先", tip: false },
  mixedMidMid: { type: "mixed", bud: "枝の中ほどの芽", fruit: "伸びた枝の中ほど", tip: false },
  pureTip: { type: "pure", bud: "枝の先の芽", fruit: "前の年の枝", tip: true },
  pureMid: { type: "pure", bud: "枝の中ほどの芽", fruit: "前の年の枝", tip: false },
};

/**
 * 果樹の一覧。start = 実がなり始める年(植えてから)、peak = よくなる盛りの年(どちらも p.97。無い果樹は null)。
 * main: true は設定の「果実を足す」に出す、身近な果樹。
 */
export const FRUITS = [
  {
    id: "kaki",
    label: "柿",
    names: ["柿", "カキ", "かき", "富有柿", "渋柿", "甘柿"],
    kind: "rakuyoKoboku",
    kindFromBook: true,
    start: [4, 6],
    peak: [15, 40],
    bud: "mixedUpperMid",
    main: true,
  },
  {
    id: "mikan",
    label: "みかん",
    names: ["みかん", "ミカン", "蜜柑", "温州みかん", "温州ミカン"],
    kind: "joryoku",
    kindFromBook: true,
    start: [4, 5],
    peak: [15, 40],
    bud: "mixedUpperTip",
    main: true,
  },
  {
    id: "kankitsu",
    label: "かんきつ",
    names: [
      "かんきつ",
      "カンキツ",
      "柑橘",
      "ゆず",
      "ユズ",
      "柚子",
      "レモン",
      "はっさく",
      "八朔",
      "夏みかん",
      "きんかん",
      "金柑",
      "すだち",
      "だいだい",
      "デコポン",
      "いよかん",
      "ぽんかん",
    ],
    kind: "joryoku",
    kindFromBook: true,
    start: null,
    peak: null,
    bud: "mixedUpperTip",
    main: false,
  },
  {
    id: "ume",
    label: "梅",
    names: ["梅", "ウメ", "うめ"],
    kind: "rakuyoKoboku",
    kindFromBook: false,
    start: [3, 4],
    peak: [10, 30],
    bud: "pureMid",
    main: true,
  },
  {
    id: "momo",
    label: "桃",
    names: ["桃", "モモ", "もも"],
    kind: "rakuyoKoboku",
    kindFromBook: false,
    start: [2, 3],
    peak: [8, 20],
    bud: "pureMid",
    main: true,
  },
  {
    id: "kuri",
    label: "栗",
    names: ["栗", "クリ", "くり"],
    kind: "rakuyoKoboku",
    kindFromBook: false,
    start: [3, 4],
    peak: [10, 30],
    bud: "mixedUpperMid",
    main: true,
  },
  {
    id: "budou",
    label: "ぶどう",
    names: ["ぶどう", "ブドウ", "葡萄", "巨峰", "デラウェア", "マスカット", "シャインマスカット", "ピオーネ"],
    kind: "rakuyoTsuru",
    kindFromBook: true,
    start: [2, 3],
    peak: [8, 25],
    bud: "mixedMidMid",
    main: true,
  },
  {
    id: "ichijiku",
    label: "いちじく",
    names: ["いちじく", "イチジク", "無花果"],
    kind: null, // 本にタイプの記載なし
    kindFromBook: false,
    start: [3, 4],
    peak: [8, 25],
    bud: "mixedMidMid",
    main: true,
  },
  {
    id: "nashi",
    label: "梨",
    names: ["梨", "ナシ", "なし", "日本梨", "ニホンナシ", "和梨"],
    kind: "rakuyoKoboku",
    kindFromBook: true,
    start: [3, 4],
    peak: [10, 30],
    bud: "mixedTipTip",
    main: true,
  },
  {
    id: "younashi",
    label: "洋梨",
    names: ["洋梨", "洋ナシ", "洋なし", "西洋梨", "セイヨウナシ", "ラフランス", "ラ・フランス"],
    kind: "rakuyoKoboku",
    kindFromBook: true,
    start: [5, 6],
    peak: [15, 30],
    bud: "mixedTipTip",
    main: false,
  },
  {
    id: "ringo",
    label: "りんご",
    names: ["りんご", "リンゴ", "林檎"],
    kind: "rakuyoKoboku",
    kindFromBook: true,
    start: [5, 6],
    peak: [15, 40],
    bud: "mixedTipTip",
    main: true,
  },
  {
    id: "sakuranbo",
    label: "さくらんぼ",
    names: ["さくらんぼ", "サクランボ", "桜桃", "オウトウ", "おうとう"],
    kind: "rakuyoKoboku",
    kindFromBook: false,
    start: [4, 5],
    peak: [10, 25],
    bud: "pureMid",
    main: true,
  },
  {
    id: "biwa",
    label: "びわ",
    names: ["びわ", "ビワ", "枇杷"],
    kind: "joryoku",
    kindFromBook: false,
    start: [4, 5],
    peak: [12, 30],
    bud: "pureTip",
    main: true,
  },
  {
    id: "blueberry",
    label: "ブルーベリー",
    names: ["ブルーベリー", "ぶるーべりー"],
    kind: "rakuyoTeiboku",
    kindFromBook: true,
    start: null,
    peak: null,
    bud: "pureTip",
    main: true,
  },
  {
    id: "kiwi",
    label: "キウイ",
    names: ["キウイ", "キウイフルーツ", "きうい"],
    kind: "rakuyoTsuru",
    kindFromBook: true,
    start: null,
    peak: null,
    bud: null, // 本の表に記載なし
    main: true,
  },
  {
    id: "sumomo",
    label: "すもも",
    names: ["すもも", "スモモ", "李", "プラム"],
    kind: "rakuyoKoboku",
    kindFromBook: false,
    start: null,
    peak: null,
    bud: "pureMid",
    main: false,
  },
  {
    id: "anzu",
    label: "あんず",
    names: ["あんず", "アンズ", "杏"],
    kind: "rakuyoKoboku",
    kindFromBook: false,
    start: null,
    peak: null,
    bud: "pureMid",
    main: false,
  },
  {
    id: "karin",
    label: "かりん",
    names: ["かりん", "カリン", "花梨"],
    kind: "rakuyoKoboku",
    kindFromBook: false,
    start: null,
    peak: null,
    bud: "mixedTipTip",
    main: false,
  },
  {
    id: "kurumi",
    label: "くるみ",
    names: ["くるみ", "クルミ", "胡桃"],
    kind: "rakuyoKoboku",
    kindFromBook: false,
    start: null,
    peak: null,
    bud: "mixedTipTip",
    main: false,
  },
  {
    id: "olive",
    label: "オリーブ",
    names: ["オリーブ", "おりーぶ"],
    kind: "joryoku",
    kindFromBook: false,
    start: null,
    peak: null,
    bud: "mixedTipMid",
    main: false,
  },
  {
    id: "zakuro",
    label: "ざくろ",
    names: ["ざくろ", "ザクロ", "石榴"],
    kind: null,
    kindFromBook: false,
    start: null,
    peak: null,
    bud: "mixedUpperTip",
    main: false,
  },
  {
    id: "feijoa",
    label: "フェイジョア",
    names: ["フェイジョア"],
    kind: "joryoku",
    kindFromBook: false,
    start: null,
    peak: null,
    bud: "mixedUpperMid",
    main: false,
  },
  {
    id: "kiichigo",
    label: "木いちご",
    names: ["木いちご", "キイチゴ", "木苺", "ラズベリー", "ブラックベリー"],
    kind: "rakuyoTeiboku",
    kindFromBook: false,
    start: null,
    peak: null,
    bud: "mixedMidTip",
    main: false,
  },
  {
    id: "akebi",
    label: "あけび",
    names: ["あけび", "アケビ"],
    kind: "rakuyoTsuru",
    kindFromBook: false,
    start: null,
    peak: null,
    bud: "mixedMidTip",
    main: false,
  },
  {
    id: "suguri",
    label: "すぐり",
    names: ["すぐり", "スグリ", "フサスグリ", "房すぐり"],
    kind: "rakuyoTeiboku",
    kindFromBook: true,
    start: null,
    peak: null,
    bud: "pureMid",
    main: false,
  },
];

/** 落葉果樹の 1 年(p.99 の例)。花芽ができるのは 7〜8 月ごろ(図から読んだ目安) */
export const DECIDUOUS_CYCLE = [
  {
    months: [1, 2, 3],
    stage: "休眠期",
    note: "葉が落ちて休んでいる。冬の剪定は、花芽がどこにつくかを見てから切る",
  },
  {
    months: [4, 5],
    stage: "発芽・展葉・開花・結実期",
    note: "芽が出て花が咲き、実がつく。この時期の伸びは、前の年に貯めた養分でまかなう",
  },
  {
    months: [6, 7, 8, 9, 10],
    stage: "果実肥大・成熟期",
    note: "実が太って熟す。実が多すぎると 1 つずつが小さくなり、翌年ならない年になることがある。幼い実を間引く(摘果)。内側の葉にも日が当たるようにする",
  },
  {
    months: [11, 12],
    stage: "落葉・休眠期",
    note: "葉が落ちて休みに入る。収穫のあとから落葉までに、来年の養分を貯める",
  },
];
export const BUD_MONTHS = [7, 8];

function matchKey(s) {
  return String(s ?? "")
    .replace(/[\s　・･]+/g, "")
    .toLowerCase();
}

/** 作物名から果樹を探す。完全一致 → 品種名つき(「次郎柿」「ハウスみかん」のように後ろが果樹名)。無ければ null */
export function findFruit(cropName) {
  const key = matchKey(cropName);
  if (!key) return null;
  for (const f of FRUITS) if (f.names.some((n) => matchKey(n) === key)) return f;
  for (const f of FRUITS)
    if (f.names.some((n) => key.length > matchKey(n).length && key.endsWith(matchKey(n)))) return f;
  return null;
}

function range([a, b]) {
  return a === b ? `${a}` : `${a}〜${b}`;
}

/** 日本時間の月(1〜12) */
export function jstMonth(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  return new Date(d.getTime() + 9 * 3600 * 1000).getUTCMonth() + 1;
}

/**
 * 果樹のワンポイント。果樹でなければ null。
 * 戻り値: { id, label, kindLabel, kindFromBook, now:{stage,note,budNote}|null, age, bud, store, sources:[{label}] }
 */
export function fruitInfo(cropName, now = new Date()) {
  const f = findFruit(cropName);
  if (!f) return null;
  const kind = f.kind ? KINDS[f.kind] : null;
  const month = jstMonth(now);
  const sources = [];
  const use = (k) => {
    if (!sources.includes(FRUIT_PAGES[k])) sources.push(FRUIT_PAGES[k]);
  };

  let nowInfo = null;
  if (kind?.deciduous) {
    const c = DECIDUOUS_CYCLE.find((x) => x.months.includes(month));
    nowInfo = {
      stage: c.stage,
      note: c.note,
      budNote: BUD_MONTHS.includes(month) ? "来年の花芽ができる時期。葉を大事にする" : "",
    };
    use("cycle");
  }

  let age = "";
  if (f.start && f.peak) {
    age = `植えて ${range(f.start)} 年で実がなり始め、${range(f.peak)} 年がよくなる盛り`;
    use("age");
  }

  let bud = "";
  if (f.bud) {
    const b = BUDS[f.bud];
    bud =
      b.type === "pure"
        ? `花芽は${b.bud}につき、前の年の枝にじかに実がなる`
        : `花芽は${b.bud}につき、そこから伸びた枝の${b.fruit.replace("伸びた枝の", "")}に実がなる`;
    if (b.tip) bud += "。冬の剪定で枝の先を切りつめると、花芽を落として実がならない";
    use("bud");
  }

  let store = "";
  if (kind) {
    store = `${kind.store}。${kind.prune}`;
    use("store");
  }

  return {
    id: f.id,
    label: f.label,
    kindLabel: kind ? kind.label : "",
    kindFromBook: f.kindFromBook,
    now: nowInfo,
    age,
    bud,
    store,
    sources,
  };
}

/** 設定の「果実を足す」に出す名前(もう一覧にあるものは除く) */
export function fruitChoices(crops) {
  return FRUITS.filter((f) => f.main && !crops.some((c) => findFruit(c)?.id === f.id)).map((f) => f.label);
}
