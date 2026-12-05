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
  // Level 1-2 (20 words, A-W balanced)
  { word: 'achieve', pos: 'v.', meaning_zh: '達成、實現', levelGroup: '1-2', exactLevel: 2, tag: '學測高頻' },
  { word: 'afford', pos: 'v.', meaning_zh: '負擔得起、提供', levelGroup: '1-2', exactLevel: 2, tag: '句型常考' },
  { word: 'anxious', pos: 'adj.', meaning_zh: '焦慮的、渴望的', levelGroup: '1-2', exactLevel: 2, tag: '克漏字重點' },
  { word: 'approach', pos: 'v./n.', meaning_zh: '接近、處理；方法', levelGroup: '1-2', exactLevel: 2, tag: '一字多義' },
  { word: 'attitude', pos: 'n.', meaning_zh: '態度、看法', levelGroup: '1-2', exactLevel: 2, tag: '介系詞搭配' },
  { word: 'available', pos: 'adj.', meaning_zh: '可獲得的、有空的', levelGroup: '1-2', exactLevel: 2, tag: '閱讀高頻' },
  { word: 'avoid', pos: 'v.', meaning_zh: '避免、避開', levelGroup: '1-2', exactLevel: 2, tag: '接 V-ing' },
  { word: 'benefit', pos: 'n./v.', meaning_zh: '利益、好處；有益於', levelGroup: '1-2', exactLevel: 2, tag: '寫作必備' },
  { word: 'challenge', pos: 'n./v.', meaning_zh: '挑戰；向……挑戰', levelGroup: '1-2', exactLevel: 2, tag: '學測高頻' },
  { word: 'communicate', pos: 'v.', meaning_zh: '溝通、傳達', levelGroup: '1-2', exactLevel: 2, tag: '詞性變化' },
  { word: 'compare', pos: 'v.', meaning_zh: '比較、比喻', levelGroup: '1-2', exactLevel: 2, tag: '分詞構句' },
  { word: 'concern', pos: 'n./v.', meaning_zh: '關心、憂慮；涉及', levelGroup: '1-2', exactLevel: 2, tag: '一字多義' },
  { word: 'consider', pos: 'v.', meaning_zh: '考慮、認為', levelGroup: '1-2', exactLevel: 2, tag: '接 V-ing' },
  { word: 'create', pos: 'v.', meaning_zh: '創造、造成', levelGroup: '1-2', exactLevel: 2, tag: '詞性變化' },
  { word: 'describe', pos: 'v.', meaning_zh: '描述、形容', levelGroup: '1-2', exactLevel: 2, tag: '學測高頻' },
  { word: 'encourage', pos: 'v.', meaning_zh: '鼓勵、促進', levelGroup: '1-2', exactLevel: 2, tag: '句型常考' },
  { word: 'explain', pos: 'v.', meaning_zh: '解釋、說明', levelGroup: '1-2', exactLevel: 2, tag: '介系詞搭配' },
  { word: 'improve', pos: 'v.', meaning_zh: '改善、進步', levelGroup: '1-2', exactLevel: 2, tag: '寫作必備' },
  { word: 'provide', pos: 'v.', meaning_zh: '提供、供應', levelGroup: '1-2', exactLevel: 2, tag: '介系詞搭配' },
  { word: 'support', pos: 'v./n.', meaning_zh: '支持、支撐、扶養', levelGroup: '1-2', exactLevel: 2, tag: '學測高頻' },

  // Level 3 (20 words, A-W balanced)
  { word: 'abandon', pos: 'v.', meaning_zh: '遺棄、放棄', levelGroup: '3', exactLevel: 3, tag: '學測高頻' },
  { word: 'absorb', pos: 'v.', meaning_zh: '吸收、使全神貫注', levelGroup: '3', exactLevel: 3, tag: '片語常考' },
  { word: 'adapt', pos: 'v.', meaning_zh: '適應、改編', levelGroup: '3', exactLevel: 3, tag: '易混淆字' },
  { word: 'adequate', pos: 'adj.', meaning_zh: '足夠的、適當的', levelGroup: '3', exactLevel: 3, tag: '作文替換字' },
  { word: 'apparent', pos: 'adj.', meaning_zh: '明顯的、表面上的', levelGroup: '3', exactLevel: 3, tag: '轉折語氣' },
  { word: 'appropriate', pos: 'adj.', meaning_zh: '適當的、合適的', levelGroup: '3', exactLevel: 3, tag: '詞彙題常客' },
  { word: 'assume', pos: 'v.', meaning_zh: '假設、承擔', levelGroup: '3', exactLevel: 3, tag: '一字多義' },
  { word: 'aware', pos: 'adj.', meaning_zh: '察覺到的、意識到的', levelGroup: '3', exactLevel: 3, tag: '搭配 of' },
  { word: 'barrier', pos: 'n.', meaning_zh: '障礙、隔閡', levelGroup: '3', exactLevel: 3, tag: '寫作加分' },
  { word: 'concentrate', pos: 'v.', meaning_zh: '專心、集中', levelGroup: '3', exactLevel: 3, tag: '搭配 on' },
  { word: 'contribute', pos: 'v.', meaning_zh: '貢獻、促成、投稿', levelGroup: '3', exactLevel: 3, tag: '搭配 to' },
  { word: 'decline', pos: 'v./n.', meaning_zh: '下降、婉拒；衰退', levelGroup: '3', exactLevel: 3, tag: '一字多義' },
  { word: 'demonstrate', pos: 'v.', meaning_zh: '證明、示範、示威', levelGroup: '3', exactLevel: 3, tag: '閱讀關鍵' },
  { word: 'essential', pos: 'adj.', meaning_zh: '極重要的、不可或缺的', levelGroup: '3', exactLevel: 3, tag: '作文替換字' },
  { word: 'expose', pos: 'v.', meaning_zh: '暴露、接觸、揭露', levelGroup: '3', exactLevel: 3, tag: '被動常考' },
  { word: 'feature', pos: 'n./v.', meaning_zh: '特徵、特寫；以……為特色', levelGroup: '3', exactLevel: 3, tag: '文意選填' },
  { word: 'impact', pos: 'n./v.', meaning_zh: '影響、衝擊', levelGroup: '3', exactLevel: 3, tag: '搭配 on' },
  { word: 'maintain', pos: 'v.', meaning_zh: '維持、保養、主張', levelGroup: '3', exactLevel: 3, tag: '一字多義' },
  { word: 'participate', pos: 'v.', meaning_zh: '參與、參加', levelGroup: '3', exactLevel: 3, tag: '搭配 in' },
  { word: 'significant', pos: 'adj.', meaning_zh: '重大的、顯著的', levelGroup: '3', exactLevel: 3, tag: '作文替換字' },

  // Level 4 (20 words, A-W balanced)
  { word: 'abundant', pos: 'adj.', meaning_zh: '豐富的、充裕的', levelGroup: '4', exactLevel: 4, tag: '作文替換字' },
  { word: 'accelerate', pos: 'v.', meaning_zh: '加速、促進', levelGroup: '4', exactLevel: 4, tag: '科技趨勢' },
  { word: 'accommodate', pos: 'v.', meaning_zh: '容納、提供住宿、適應', levelGroup: '4', exactLevel: 4, tag: '一字多義' },
  { word: 'acknowledge', pos: 'v.', meaning_zh: '承認、致謝', levelGroup: '4', exactLevel: 4, tag: '閱讀關鍵' },
  { word: 'allocate', pos: 'v.', meaning_zh: '分配、撥出', levelGroup: '4', exactLevel: 4, tag: '頂標關鍵' },
  { word: 'alternative', pos: 'n./adj.', meaning_zh: '替代方案；供選擇的', levelGroup: '4', exactLevel: 4, tag: '能源環保' },
  { word: 'ambiguous', pos: 'adj.', meaning_zh: '模稜兩可的、含糊的', levelGroup: '4', exactLevel: 4, tag: '閱讀推論' },
  { word: 'compatible', pos: 'adj.', meaning_zh: '相容的、和諧相處的', levelGroup: '4', exactLevel: 4, tag: '搭配 with' },
  { word: 'compensate', pos: 'v.', meaning_zh: '補償、彌補', levelGroup: '4', exactLevel: 4, tag: '搭配 for' },
  { word: 'consequence', pos: 'n.', meaning_zh: '結果、後果、重要性', levelGroup: '4', exactLevel: 4, tag: '因果轉折' },
  { word: 'crucial', pos: 'adj.', meaning_zh: '至關重要的', levelGroup: '4', exactLevel: 4, tag: '作文替換字' },
  { word: 'distinguish', pos: 'v.', meaning_zh: '區分、辨別', levelGroup: '4', exactLevel: 4, tag: '搭配 between' },
  { word: 'eliminate', pos: 'v.', meaning_zh: '消除、淘汰', levelGroup: '4', exactLevel: 4, tag: '作文加分' },
  { word: 'enhance', pos: 'v.', meaning_zh: '增強、提升', levelGroup: '4', exactLevel: 4, tag: '作文替換字' },
  { word: 'inevitable', pos: 'adj.', meaning_zh: '不可避免的、必然的', levelGroup: '4', exactLevel: 4, tag: '詞彙題常客' },
  { word: 'neglect', pos: 'v./n.', meaning_zh: '疏忽、忽視', levelGroup: '4', exactLevel: 4, tag: '易混淆字' },
  { word: 'persevere', pos: 'v.', meaning_zh: '堅持不懈、毅力', levelGroup: '4', exactLevel: 4, tag: '作文必備' },
  { word: 'reluctant', pos: 'adj.', meaning_zh: '不情願的、勉強的', levelGroup: '4', exactLevel: 4, tag: '克漏字重點' },
  { word: 'substantial', pos: 'adj.', meaning_zh: '大量的、實質的', levelGroup: '4', exactLevel: 4, tag: '圖表作文' },
  { word: 'vulnerable', pos: 'adj.', meaning_zh: '脆弱的、易受傷害的', levelGroup: '4', exactLevel: 4, tag: '搭配 to' },

  // Level 5 (20 words, A-W balanced)
  { word: 'adverse', pos: 'adj.', meaning_zh: '不利的、有害的', levelGroup: '5', exactLevel: 5, tag: '作文亮點' },
  { word: 'aesthetic', pos: 'adj.', meaning_zh: '美學的、審美的', levelGroup: '5', exactLevel: 5, tag: '人文藝術' },
  { word: 'alienate', pos: 'v.', meaning_zh: '使疏遠、離間', levelGroup: '5', exactLevel: 5, tag: '社會心理' },
  { word: 'alleviate', pos: 'v.', meaning_zh: '減輕、緩和', levelGroup: '5', exactLevel: 5, tag: '作文加分字' },
  { word: 'anticipate', pos: 'v.', meaning_zh: '預期、預料', levelGroup: '5', exactLevel: 5, tag: '接 V-ing' },
  { word: 'arbitrary', pos: 'adj.', meaning_zh: '武斷的、任意的', levelGroup: '5', exactLevel: 5, tag: '頂標字彙' },
  { word: 'authentic', pos: 'adj.', meaning_zh: '真實的、道地的', levelGroup: '5', exactLevel: 5, tag: '閱讀關鍵' },
  { word: 'compulsory', pos: 'adj.', meaning_zh: '強制的、義務的', levelGroup: '5', exactLevel: 5, tag: '教育議題' },
  { word: 'contaminate', pos: 'v.', meaning_zh: '污染、弄髒', levelGroup: '5', exactLevel: 5, tag: '環境生態' },
  { word: 'deteriorate', pos: 'v.', meaning_zh: '惡化、變壞', levelGroup: '5', exactLevel: 5, tag: '作文加分字' },
  { word: 'eloquent', pos: 'adj.', meaning_zh: '雄辯的、有說服力的', levelGroup: '5', exactLevel: 5, tag: '人物描寫' },
  { word: 'feasible', pos: 'adj.', meaning_zh: '可行的、行得通的', levelGroup: '5', exactLevel: 5, tag: '議題討論' },
  { word: 'foster', pos: 'v.', meaning_zh: '培養、促進、寄養', levelGroup: '5', exactLevel: 5, tag: '作文替換字' },
  { word: 'incentive', pos: 'n.', meaning_zh: '誘因、激勵', levelGroup: '5', exactLevel: 5, tag: '經濟社會' },
  { word: 'indigenous', pos: 'adj.', meaning_zh: '本土的、原住民的', levelGroup: '5', exactLevel: 5, tag: '文化閱讀' },
  { word: 'jeopardize', pos: 'v.', meaning_zh: '危及、損害', levelGroup: '5', exactLevel: 5, tag: '作文亮點' },
  { word: 'lucrative', pos: 'adj.', meaning_zh: '賺錢的、有利可圖的', levelGroup: '5', exactLevel: 5, tag: '商業趨勢' },
  { word: 'plausible', pos: 'adj.', meaning_zh: '看似合理的、似乎可信的', levelGroup: '5', exactLevel: 5, tag: '閱讀推論' },
  { word: 'prevalent', pos: 'adj.', meaning_zh: '盛行的、普遍的', levelGroup: '5', exactLevel: 5, tag: '現象分析' },
  { word: 'resilient', pos: 'adj.', meaning_zh: '有韌性的、能迅速復原的', levelGroup: '5', exactLevel: 5, tag: '作文亮點' },

  // Level 6 (20 words, A-W balanced)
  { word: 'acclaim', pos: 'v./n.', meaning_zh: '稱讚、喝采', levelGroup: '6', exactLevel: 6, tag: '高階閱讀' },
  { word: 'adversity', pos: 'n.', meaning_zh: '逆境、不幸', levelGroup: '6', exactLevel: 6, tag: '作文名言' },
  { word: 'aggravate', pos: 'v.', meaning_zh: '使惡化、激怒', levelGroup: '6', exactLevel: 6, tag: '作文替換字' },
  { word: 'altruistic', pos: 'adj.', meaning_zh: '利他的、無私的', levelGroup: '6', exactLevel: 6, tag: '人文科普' },
  { word: 'ambivalent', pos: 'adj.', meaning_zh: '矛盾的、猶豫不決的', levelGroup: '6', exactLevel: 6, tag: '作者態度' },
  { word: 'apprehensive', pos: 'adj.', meaning_zh: '憂慮的、擔心的', levelGroup: '6', exactLevel: 6, tag: '情緒態度' },
  { word: 'articulate', pos: 'v./adj.', meaning_zh: '清楚表達；口齒伶俐的', levelGroup: '6', exactLevel: 6, tag: '一字多義' },
  { word: 'assimilate', pos: 'v.', meaning_zh: '吸收、同化', levelGroup: '6', exactLevel: 6, tag: '文化議題' },
  { word: 'consolidate', pos: 'v.', meaning_zh: '鞏固、合併', levelGroup: '6', exactLevel: 6, tag: '高階閱讀' },
  { word: 'discrepancy', pos: 'n.', meaning_zh: '差異、不一致', levelGroup: '6', exactLevel: 6, tag: '科普圖表' },
  { word: 'empirical', pos: 'adj.', meaning_zh: '經驗的、實證的', levelGroup: '6', exactLevel: 6, tag: '科學研究' },
  { word: 'ephemeral', pos: 'adj.', meaning_zh: '短暫的、朝生暮死的', levelGroup: '6', exactLevel: 6, tag: '文學閱讀' },
  { word: 'eradicate', pos: 'v.', meaning_zh: '根除、消滅', levelGroup: '6', exactLevel: 6, tag: '醫療環保' },
  { word: 'mitigate', pos: 'v.', meaning_zh: '減輕、緩和（傷害）', levelGroup: '6', exactLevel: 6, tag: '氣候變遷' },
  { word: 'notorious', pos: 'adj.', meaning_zh: '惡名昭彰的', levelGroup: '6', exactLevel: 6, tag: '詞彙辨析' },
  { word: 'paradigm', pos: 'n.', meaning_zh: '典範、思維模式', levelGroup: '6', exactLevel: 6, tag: '科普閱讀' },
  { word: 'perpetual', pos: 'adj.', meaning_zh: '永久的、無止境的', levelGroup: '6', exactLevel: 6, tag: '高階閱讀' },
  { word: 'pragmatic', pos: 'adj.', meaning_zh: '務實的、講求實效的', levelGroup: '6', exactLevel: 6, tag: '態度判斷' },
  { word: 'scrutinize', pos: 'v.', meaning_zh: '仔細審查、端詳', levelGroup: '6', exactLevel: 6, tag: '高階閱讀' },
  { word: 'ubiquitous', pos: 'adj.', meaning_zh: '無所不在的', levelGroup: '6', exactLevel: 6, tag: '科技趨勢' },
];
