export type CeecLevelGroup = '1-2' | '3' | '4' | '5' | '6';

export interface GsatWordItem {
  word: string;
  pos: string;
  meaning_zh: string;
  levelGroup: CeecLevelGroup;
  exactLevel: number;
  tag: string;
}

export interface LevelGroupMeta {
  id: CeecLevelGroup;
  label: string;
  shortLabel: string;
  targetBadge: string;
  description: string;
}

export const CEEC_LEVEL_GROUPS: LevelGroupMeta[] = [
  {
    id: '1-2',
    label: 'Level 1–2 基礎核心',
    shortLabel: 'L1–2 基礎',
    targetBadge: '學測均標基石',
    description: '歷屆學測選擇題與閱讀測驗最基本的骨架字彙，務必做到看字秒懂、拼寫零失誤。',
  },
  {
    id: '3',
    label: 'Level 3 學測基本盤',
    shortLabel: 'L3 基本盤',
    targetBadge: '前標必備字彙',
    description: '綜合測驗（克漏字）與文意選填最高頻出現的區間，常考詞性變化與介系詞搭配。',
  },
  {
    id: '4',
    label: 'Level 4 決勝關鍵',
    shortLabel: 'L4 決勝點',
    targetBadge: '13–15 級分分水嶺',
    description: '詞彙題與篇章結構的核心考區，掌握一字多義與近義詞辨析是衝刺頂標的關鍵。',
  },
  {
    id: '5',
    label: 'Level 5 頂標＆作文亮點',
    shortLabel: 'L5 頂標亮點',
    targetBadge: '閱讀進階＆作文加分',
    description: '能取代基礎單字的精準用字（如用 alleviate 取代 reduce），中譯英與英文作文極易拿高分。',
  },
  {
    id: '6',
    label: 'Level 6 高階閱讀進階',
    shortLabel: 'L6 高階進階',
    targetBadge: '混合題＆分科測驗',
    description: '長篇科普、人文議題閱讀測驗常見進階字彙，學會用字首字根推敲語意即可。',
  },
];

export const INITIAL_GSAT_7000_WORDS: GsatWordItem[] = [
  // Level 1-2
  { word: 'achieve', pos: 'v.', meaning_zh: '達成、實現', levelGroup: '1-2', exactLevel: 2, tag: '學測高頻' },
  { word: 'afford', pos: 'v.', meaning_zh: '負擔得起、提供', levelGroup: '1-2', exactLevel: 2, tag: '句型常考' },
  { word: 'anxious', pos: 'adj.', meaning_zh: '焦慮的、渴望的', levelGroup: '1-2', exactLevel: 2, tag: '克漏字重點' },
  { word: 'approach', pos: 'v./n.', meaning_zh: '接近、處理；方法', levelGroup: '1-2', exactLevel: 2, tag: '一字多義' },
  { word: 'attitude', pos: 'n.', meaning_zh: '態度、看法', levelGroup: '1-2', exactLevel: 2, tag: '介系詞搭配' },
  { word: 'available', pos: 'adj.', meaning_zh: '可獲得的、有空的', levelGroup: '1-2', exactLevel: 2, tag: '閱讀高頻' },
  { word: 'average', pos: 'adj./n.', meaning_zh: '平均的；平均數', levelGroup: '1-2', exactLevel: 2, tag: '圖表作文' },
  { word: 'avoid', pos: 'v.', meaning_zh: '避免、避開', levelGroup: '1-2', exactLevel: 2, tag: '接 V-ing' },
  { word: 'benefit', pos: 'n./v.', meaning_zh: '利益、好處；有益於', levelGroup: '1-2', exactLevel: 2, tag: '寫作必備' },
  { word: 'challenge', pos: 'n./v.', meaning_zh: '挑戰；向……挑戰', levelGroup: '1-2', exactLevel: 2, tag: '學測高頻' },
  { word: 'communicate', pos: 'v.', meaning_zh: '溝通、傳達', levelGroup: '1-2', exactLevel: 2, tag: '詞性變化' },
  { word: 'compare', pos: 'v.', meaning_zh: '比較、比喻', levelGroup: '1-2', exactLevel: 2, tag: '分詞構句' },

  // Level 3
  { word: 'abandon', pos: 'v.', meaning_zh: '遺棄、放棄', levelGroup: '3', exactLevel: 3, tag: '學測高頻' },
  { word: 'absorb', pos: 'v.', meaning_zh: '吸收、使全神貫注', levelGroup: '3', exactLevel: 3, tag: '片語常考' },
  { word: 'adapt', pos: 'v.', meaning_zh: '適應、改編', levelGroup: '3', exactLevel: 3, tag: '易混淆字' },
  { word: 'adequate', pos: 'adj.', meaning_zh: '足夠的、適當的', levelGroup: '3', exactLevel: 3, tag: '作文替換字' },
  { word: 'advocate', pos: 'v./n.', meaning_zh: '提倡、擁護；提倡者', levelGroup: '3', exactLevel: 3, tag: '議題閱讀' },
  { word: 'annual', pos: 'adj.', meaning_zh: '每年的、年度的', levelGroup: '3', exactLevel: 3, tag: '文意選填' },
  { word: 'apparent', pos: 'adj.', meaning_zh: '明顯的、表面上的', levelGroup: '3', exactLevel: 3, tag: '轉折語氣' },
  { word: 'appropriate', pos: 'adj.', meaning_zh: '適當的、合適的', levelGroup: '3', exactLevel: 3, tag: '詞彙題常客' },
  { word: 'arise', pos: 'v.', meaning_zh: '產生、出現、起身', levelGroup: '3', exactLevel: 3, tag: '易混淆字' },
  { word: 'assume', pos: 'v.', meaning_zh: '假設、承擔', levelGroup: '3', exactLevel: 3, tag: '一字多義' },
  { word: 'atmosphere', pos: 'n.', meaning_zh: '大氣層、氣氛', levelGroup: '3', exactLevel: 3, tag: '環境題材' },
  { word: 'aware', pos: 'adj.', meaning_zh: '察覺到的、意識到的', levelGroup: '3', exactLevel: 3, tag: '搭配 of' },

  // Level 4
  { word: 'abundant', pos: 'adj.', meaning_zh: '豐富的、充裕的', levelGroup: '4', exactLevel: 4, tag: '作文替換字' },
  { word: 'accelerate', pos: 'v.', meaning_zh: '加速、促進', levelGroup: '4', exactLevel: 4, tag: '科技趨勢' },
  { word: 'accommodate', pos: 'v.', meaning_zh: '容納、提供住宿、適應', levelGroup: '4', exactLevel: 4, tag: '一字多義' },
  { word: 'accomplish', pos: 'v.', meaning_zh: '完成、實現', levelGroup: '4', exactLevel: 4, tag: '學測高頻' },
  { word: 'accumulate', pos: 'v.', meaning_zh: '累積、積聚', levelGroup: '4', exactLevel: 4, tag: '詞彙題常客' },
  { word: 'accurate', pos: 'adj.', meaning_zh: '精確的、準確的', levelGroup: '4', exactLevel: 4, tag: '詞性變化' },
  { word: 'acknowledge', pos: 'v.', meaning_zh: '承認、致謝', levelGroup: '4', exactLevel: 4, tag: '閱讀關鍵' },
  { word: 'acquire', pos: 'v.', meaning_zh: '獲得、習得', levelGroup: '4', exactLevel: 4, tag: '易混淆字' },
  { word: 'adolescent', pos: 'n./adj.', meaning_zh: '青少年；青春期的', levelGroup: '4', exactLevel: 4, tag: '生活心理' },
  { word: 'allocate', pos: 'v.', meaning_zh: '分配、撥出', levelGroup: '4', exactLevel: 4, tag: '頂標關鍵' },
  { word: 'alternative', pos: 'n./adj.', meaning_zh: '替代方案；供選擇的', levelGroup: '4', exactLevel: 4, tag: '能源環保' },
  { word: 'ambiguous', pos: 'adj.', meaning_zh: '模稜兩可的、含糊的', levelGroup: '4', exactLevel: 4, tag: '閱讀推論' },

  // Level 5
  { word: 'abolish', pos: 'v.', meaning_zh: '廢除、廢止', levelGroup: '5', exactLevel: 5, tag: '歷史文化' },
  { word: 'abstract', pos: 'adj./n.', meaning_zh: '抽象的；摘要', levelGroup: '5', exactLevel: 5, tag: '一字多義' },
  { word: 'absurd', pos: 'adj.', meaning_zh: '荒謬的、可笑的', levelGroup: '5', exactLevel: 5, tag: '語氣判斷' },
  { word: 'adverse', pos: 'adj.', meaning_zh: '不利的、有害的', levelGroup: '5', exactLevel: 5, tag: '作文亮點' },
  { word: 'aesthetic', pos: 'adj.', meaning_zh: '美學的、審美的', levelGroup: '5', exactLevel: 5, tag: '人文藝術' },
  { word: 'affluent', pos: 'adj.', meaning_zh: '富裕的、豐富的', levelGroup: '5', exactLevel: 5, tag: '作文替換字' },
  { word: 'alienate', pos: 'v.', meaning_zh: '使疏遠、離間', levelGroup: '5', exactLevel: 5, tag: '社會心理' },
  { word: 'alleviate', pos: 'v.', meaning_zh: '減輕、緩和', levelGroup: '5', exactLevel: 5, tag: '作文加分字' },
  { word: 'anonymous', pos: 'adj.', meaning_zh: '匿名的、無名的', levelGroup: '5', exactLevel: 5, tag: '網路科技' },
  { word: 'anticipate', pos: 'v.', meaning_zh: '預期、預料', levelGroup: '5', exactLevel: 5, tag: '接 V-ing' },
  { word: 'arbitrary', pos: 'adj.', meaning_zh: '武斷的、任意的', levelGroup: '5', exactLevel: 5, tag: '頂標字彙' },
  { word: 'authentic', pos: 'adj.', meaning_zh: '真實的、道地的', levelGroup: '5', exactLevel: 5, tag: '閱讀關鍵' },

  // Level 6
  { word: 'acclaim', pos: 'v./n.', meaning_zh: '稱讚、喝采', levelGroup: '6', exactLevel: 6, tag: '高階閱讀' },
  { word: 'adversity', pos: 'n.', meaning_zh: '逆境、不幸', levelGroup: '6', exactLevel: 6, tag: '作文名言' },
  { word: 'afflict', pos: 'v.', meaning_zh: '使痛苦、折磨', levelGroup: '6', exactLevel: 6, tag: '被動常考' },
  { word: 'aggravate', pos: 'v.', meaning_zh: '使惡化、激怒', levelGroup: '6', exactLevel: 6, tag: '作文替換字' },
  { word: 'altruistic', pos: 'adj.', meaning_zh: '利他的、無私的', levelGroup: '6', exactLevel: 6, tag: '人文科普' },
  { word: 'ambivalent', pos: 'adj.', meaning_zh: '矛盾的、猶豫不決的', levelGroup: '6', exactLevel: 6, tag: '作者態度' },
  { word: 'amiable', pos: 'adj.', meaning_zh: '和藹可親的', levelGroup: '6', exactLevel: 6, tag: '人物描寫' },
  { word: 'analogy', pos: 'n.', meaning_zh: '類比、比擬', levelGroup: '6', exactLevel: 6, tag: '科普閱讀' },
  { word: 'apprehensive', pos: 'adj.', meaning_zh: '憂慮的、擔心的', levelGroup: '6', exactLevel: 6, tag: '情緒態度' },
  { word: 'articulate', pos: 'v./adj.', meaning_zh: '清楚表達；口齒伶俐的', levelGroup: '6', exactLevel: 6, tag: '一字多義' },
  { word: 'aspiration', pos: 'n.', meaning_zh: '渴望、抱負', levelGroup: '6', exactLevel: 6, tag: '作文亮點' },
  { word: 'assimilate', pos: 'v.', meaning_zh: '吸收、同化', levelGroup: '6', exactLevel: 6, tag: '文化議題' },
];