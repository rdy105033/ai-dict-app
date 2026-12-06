'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createEmptyCard, fsrs, Rating, type Card, type Grade } from 'ts-fsrs';
import {
  CEEC_LEVEL_GROUPS,
  INITIAL_GSAT_7000_WORDS,
  type CeecLevelGroup,
  type GsatWordItem,
} from '@/data/gsat7000';
import {
  INITIAL_CONFUSABLE_GROUPS,
  type ConfusableCategory,
  type ConfusableGroup,
  type ConfusableQuizQuestion,
} from '@/data/confusables';
import {
  Search,
  Volume2,
  BookmarkPlus,
  Check,
  BookOpen,
  Brain,
  RotateCw,
  Library,
  X,
  Trash2,
  Sparkles,
  Eye,
  Clock,
  ArrowUpRight,
  Keyboard,
  Layers,
  CheckCircle2,
  XCircle,
  HelpCircle,
  GraduationCap,
  FileText,
  Wand2,
  Plus,
  RefreshCw,
  Languages,
  Square,
  Headphones,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Download,
  Upload,
  FileJson,
  Share,
  Camera,
  Loader2,
  Award,
  Scale,
  Shuffle,
  Copy,
} from 'lucide-react';

// ==================== 型別定義 ====================
export interface Definition {
  pos: string;
  meaning_zh: string;
  usage_tip?: string;
  is_secondary_meaning?: boolean;
  examples?: { en: string; zh: string }[];
}

export interface WordFamilyItem {
  word: string;
  pos: string;
  meaning_zh: string;
}

export interface CollocationItem {
  category?: string;
  phrase: string;
  meaning_zh: string;
  example_en?: string;
  example_zh?: string;
}

export interface GrammarRuleItem {
  tag?: string;
  rule: string;
  pattern?: string;
  bad_example?: string;
  good_example?: string;
}

export interface PrepositionContrastItem {
  pattern: string;
  object_type?: string;
  meaning_zh: string;
  example_en: string;
  example_zh: string;
}

export interface PhrasalSeparabilityInfo {
  type: string;
  summary_zh: string;
  noun_examples?: string[];
  pronoun_good?: string;
  pronoun_bad?: string;
  passive_note?: string;
}

export interface SynonymItem {
  word: string;
  level?: string;
  pos?: string;
  meaning_zh?: string;
  register?: string;
  nuance: string;
  example_en?: string;
}

export interface AntonymItem {
  word: string;
  level?: string;
  meaning_zh: string;
  nuance?: string;
}

export interface ConfusableHintItem {
  word: string;
  pos?: string;
  meaning_zh: string;
  difference_zh: string;
}

export interface ExampleSentence {
  tag?: string;
  en: string;
  zh: string;
}

export interface MiniQuizItem {
  sentence: string;
  options: string[];
  answer: string;
  explanation_zh: string;
}

export interface WordEntry {
  word: string;
  lemma: string;
  corrected_from: string | null;
  syllables?: string;
  phonetic_kk?: string;
  phonetic_us?: string;
  ceec_level?: string;
  importance?: number;
  word_forms?: string;
  word_family?: WordFamilyItem[];
  word_roots?: string;
  definitions: Definition[];
  collocations?: (CollocationItem | string)[];
  synonyms?: SynonymItem[];
  antonyms?: AntonymItem[];
  confusables?: ConfusableHintItem[];
  grammar_usage?: (GrammarRuleItem | string)[];
  preposition_matrix?: PrepositionContrastItem[];
  phrasal_separability?: PhrasalSeparabilityInfo | null;
  usage_notes?: string[];
  examples?: ExampleSentence[];
  exam_focus?: string;
  mini_quiz?: MiniQuizItem;
}

interface FlashcardItem {
  entry: WordEntry;
  fsrsCard: Card;
}

interface ClozeItem {
  index: number;
  answer: string;
  base_word: string;
  options: string[];
  explanation_zh: string;
}

interface GeneratedStory {
  id: string;
  createdAt: string;
  targetWords: string[];
  title_en: string;
  title_zh: string;
  passage_with_markers: string;
  translation_zh: string;
  cloze_items: ClozeItem[];
}

interface OcrExtractedWord {
  word: string;
  original_in_text: string;
  pos: string;
  ceec_level: string;
  context_meaning_zh: string;
  example_from_text: string;
}

interface OcrResultData {
  summary_zh: string;
  extracted_words: OcrExtractedWord[];
}

interface ConfusableDrillItem extends ConfusableQuizQuestion {
  groupTitle: string;
  category: ConfusableCategory;
}

interface BackupPayload {
  app?: string;
  version?: number;
  exportedAt?: string;
  deck: Record<string, FlashcardItem>;
  cache?: Record<string, WordEntry>;
  history?: string[];
  stories?: GeneratedStory[];
  extra7000Words?: GsatWordItem[];
  extraConfusables?: ConfusableGroup[];
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface NavItem {
  id: 'dict' | 'vocab7000' | 'confusable' | 'review' | 'story' | 'deck';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  count?: number;
}

const CACHE_KEY = 'ai_dict_cache_v6';
const DECK_KEY = 'ai_dict_deck_v1';
const HISTORY_KEY = 'ai_dict_history_v1';
const STORIES_KEY = 'ai_dict_stories_v1';
const EXTRA_7000_KEY = 'ai_dict_7000_extra_v1';
const EXTRA_CONFUSABLES_KEY = 'ai_dict_confusables_extra_v1';
const scheduler = fsrs();

const STORY_TOPICS = [
  '隨機學測主題',
  '科技與人工智慧',
  '環境永續與生態',
  '校園與生活心理',
  '人文歷史與文化',
];

const HIGH_YIELD_LETTERS = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'L',
  'M', 'N', 'O', 'P', 'R', 'S', 'T', 'U', 'V', 'W',
];

const RANDOM_GSAT_DOMAINS = [
  '科技趨勢與人工智慧',
  '環境變遷與永續生態',
  '心理學與人際行為',
  '醫療健康與生物科技',
  '社會經濟與消費文化',
  '歷史人文與藝術美學',
  '教育學習與職涯發展',
  '自然科學與太空探索',
];

const RANDOM_CONFUSABLE_ANGLES = [
  '拼字僅差一兩個字母的形近動詞或形容詞（如 adapt / adopt / adept）',
  '發音相近但字義與詞性完全不同的易混字（如 compliment / complement）',
  '同一字根衍生出不同字尾、考題最愛混淆的形容詞組（如 respectable / respectful / respective）',
  '同一高頻核心動詞搭配不同介系詞或副詞的動詞片語家族（如 turn / put / take / bring / make）',
  '台灣高中生在學測翻譯與克漏字最常誤用的雙胞胎字彙',
];

// ==================== 工具函式 ====================
function safeSetStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch (err) {
    console.warn(`寫入 localStorage (${key}) 失敗`, err);
  }
}

function fisherYatesShuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickRandomLetters(count = 4): string[] {
  return fisherYatesShuffle(HIGH_YIELD_LETTERS).slice(0, count);
}

function pickRandomOne<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function hydrateFsrsCard(raw: Card): Card {
  const base = createEmptyCard(new Date());
  return {
    ...base,
    ...raw,
    due: raw?.due ? new Date(raw.due) : new Date(),
    last_review: raw?.last_review ? new Date(raw.last_review) : undefined,
  };
}

function mergeQuickAndDetails(base: WordEntry, details: Partial<WordEntry>): WordEntry {
  const seenEx = new Set<string>();
  const mergedExamples: ExampleSentence[] = [];
  [...(base.examples || []), ...(details.examples || [])].forEach((ex) => {
    const key = ex.en?.trim().toLowerCase();
    if (key && !seenEx.has(key)) {
      seenEx.add(key);
      mergedExamples.push(ex);
    }
  });

  return {
    ...base,
    collocations: details.collocations ?? base.collocations,
    synonyms: details.synonyms ?? base.synonyms,
    antonyms: details.antonyms ?? base.antonyms,
    confusables: details.confusables ?? base.confusables,
    grammar_usage: details.grammar_usage ?? base.grammar_usage,
    preposition_matrix: details.preposition_matrix ?? base.preposition_matrix,
    phrasal_separability:
      details.phrasal_separability !== undefined
        ? details.phrasal_separability
        : base.phrasal_separability,
    usage_notes: details.usage_notes ?? base.usage_notes,
    exam_focus: details.exam_focus ?? base.exam_focus,
    mini_quiz: details.mini_quiz ?? base.mini_quiz,
    examples: mergedExamples.length > 0 ? mergedExamples : base.examples,
  };
}

function compressImageToDataUrl(file: File, maxDim = 1400, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('讀取圖片失敗'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('圖片格式不支援'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('瀏覽器不支援圖片處理'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

function formatInterval(due: Date, now: Date): string {
  const diffMs = new Date(due).getTime() - now.getTime();
  const diffMins = Math.max(1, Math.round(diffMs / 60000));
  if (diffMins < 60) return `${diffMins} 分鐘`;
  const diffHours = Math.round(diffMins / 60);
  if (diffHours < 24) return `${diffHours} 小時`;
  const diffDays = Math.round(diffHours / 24);
  if (diffDays < 30) return `${diffDays} 天`;
  const diffMonths = Math.round(diffDays / 30);
  return `${diffMonths} 個月`;
}

function getCardStatusBadge(state: number) {
  switch (state) {
    case 0:
      return { label: '新字彙', className: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200/90' };
    case 1:
    case 3:
      return { label: '學習中', className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/90' };
    default:
      return { label: '已熟記', className: 'bg-teal-50 text-teal-700 ring-1 ring-teal-200/90' };
  }
}

function getPhonetic(entry: WordEntry): string {
  return entry.phonetic_kk || entry.phonetic_us || '';
}

function getExamples(entry: WordEntry): ExampleSentence[] {
  if (entry.examples && entry.examples.length > 0) return entry.examples;
  return entry.definitions?.[0]?.examples || [];
}

function getGrammarSummary(item: GrammarRuleItem | string): string {
  return typeof item === 'string' ? item : item.rule;
}

function formatPosForSpeech(pos: string): string {
  const clean = pos.toLowerCase().replace(/\./g, '').trim();
  const map: Record<string, string> = {
    n: '名詞',
    v: '動詞',
    vt: '及物動詞',
    vi: '不及物動詞',
    adj: '形容詞',
    adv: '副詞',
    prep: '介系詞',
    conj: '連接詞',
    pron: '代名詞',
  };
  return map[clean] || '';
}

function isLegacyThinEntry(entry: WordEntry): boolean {
  const colCount = entry.collocations?.length || 0;
  const synCount = entry.synonyms?.length || 0;
  const gramCount = entry.grammar_usage?.length || 0;
  const exCount = getExamples(entry).length;
  return (
    colCount < 5 ||
    synCount < 4 ||
    gramCount < 4 ||
    exCount < 2 ||
    !entry.word_forms ||
    !entry.word_roots
  );
}

function buildMarkdownNote(entry: WordEntry): string {
  const lines: string[] = [];
  const phonetic = getPhonetic(entry);
  lines.push(`# ${entry.word} ${phonetic ? `(${phonetic})` : ''} ${entry.ceec_level || ''}`);
  if (entry.word_forms) lines.push(`- 詞性變化：${entry.word_forms}`);
  if (entry.word_roots) lines.push(`- 字根記憶：${entry.word_roots}`);
  lines.push('');
  lines.push('## 核心釋義');
  entry.definitions?.forEach((d) => {
    lines.push(`- [${d.pos}] ${d.meaning_zh}${d.usage_tip ? `（${d.usage_tip}）` : ''}`);
  });
  if (entry.collocations?.length) {
    lines.push('', '## 常見搭配詞');
    entry.collocations.forEach((c) => {
      lines.push(
        typeof c === 'string' ? `- ${c}` : `- **${c.phrase}**：${c.meaning_zh}`
      );
    });
  }
  if (entry.synonyms?.length) {
    lines.push('', '## 同意字辨析');
    entry.synonyms.forEach((s) => {
      lines.push(`- **${s.word}** (${s.meaning_zh || ''})：${s.nuance}`);
    });
  }
  if (entry.antonyms?.length) {
    lines.push('', '## 反義字');
    entry.antonyms.forEach((a) => {
      lines.push(`- **${a.word}** (${a.meaning_zh})：${a.nuance || ''}`);
    });
  }
  if (entry.preposition_matrix?.length) {
    lines.push('', '## 介系詞對照');
    entry.preposition_matrix.forEach((p) => {
      lines.push(`- **${p.pattern}**：${p.meaning_zh}（例：${p.example_en}）`);
    });
  }
  if (entry.grammar_usage?.length) {
    lines.push('', '## 核心文法');
    entry.grammar_usage.forEach((g) => {
      lines.push(`- ${getGrammarSummary(g)}`);
    });
  }
  const exs = getExamples(entry);
  if (exs.length) {
    lines.push('', '## 例句');
    exs.forEach((e) => lines.push(`- ${e.en}\n  ${e.zh}`));
  }
  return lines.join('\n');
}

// ==================== 單字詳解子元件 ====================
interface WordDetailCardProps {
  entry: WordEntry;
  isInDeck: boolean;
  detailsLoading?: boolean;
  detailsError?: string;
  expanding?: boolean;
  onToggleDeck: (entry: WordEntry) => void;
  onLookup: (word: string, force?: boolean) => void;
  onRetryDetails?: (entry: WordEntry) => void;
  onExpandMore?: (entry: WordEntry) => void;
  onPrefetch: (word: string) => void;
  onSpeak: (text: string) => void;
}

function WordDetailCard({
  entry,
  isInDeck,
  detailsLoading = false,
  detailsError = '',
  expanding = false,
  onToggleDeck,
  onLookup,
  onRetryDetails,
  onExpandMore,
  onPrefetch,
  onSpeak,
}: WordDetailCardProps) {
  const [selectedQuizOption, setSelectedQuizOption] = useState<string | null>(null);
  const [copiedNote, setCopiedNote] = useState(false);
  const examples = getExamples(entry);
  const isThin = !detailsLoading && isLegacyThinEntry(entry);

  const handleCopyNote = async () => {
    try {
      await navigator.clipboard.writeText(buildMarkdownNote(entry));
      setCopiedNote(true);
      setTimeout(() => setCopiedNote(false), 1800);
    } catch {
      // ignore
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <article className="animate-fade-up bg-white rounded-3xl shadow-[0_14px_44px_-12px_rgba(14,116,144,0.12)] border border-slate-200/80 overflow-hidden">
      <div className="h-1.5 w-full bg-gradient-to-r from-sky-400 via-blue-600 to-indigo-500" />

      {/* 1. 基本資訊 */}
      <div className="p-5 sm:p-8 bg-gradient-to-b from-sky-50/80 via-sky-50/25 to-white border-b border-slate-100 space-y-5">
        {entry.corrected_from && (
          <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200/80 px-3.5 py-1.5 rounded-full inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            已自動從「<span className="line-through">{entry.corrected_from}</span>」糾正拼寫
          </div>
        )}

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2.5 min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-700 flex-wrap">
              <span className="w-5 h-5 rounded-md bg-gradient-to-br from-sky-500 to-blue-600 text-white text-[11px] inline-flex items-center justify-center shadow-2xs">
                1
              </span>
              <span>基本資訊與字族拆解</span>
              {detailsLoading && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-100/90 text-sky-700 text-[10px] font-semibold">
                  <Loader2 className="w-3 h-3 animate-spin" /> 進階考點補齊中
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                {entry.word}
              </h2>
              <button
                type="button"
                onClick={() => onSpeak(entry.word)}
                className="p-2.5 rounded-full bg-sky-100/90 text-sky-700 hover:bg-sky-200 hover:scale-105 active:scale-95 transition shadow-2xs"
                title="美式發音"
              >
                <Volume2 className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {getPhonetic(entry) && (
                <span className="px-2.5 py-0.5 rounded-lg bg-slate-100/90 text-slate-700 font-mono text-xs sm:text-sm border border-slate-200/70">
                  KK {getPhonetic(entry)}
                </span>
              )}
              {entry.syllables && entry.syllables !== entry.word && (
                <span className="px-2.5 py-0.5 rounded-lg bg-white text-slate-500 font-mono text-xs border border-slate-200/70">
                  {entry.syllables}
                </span>
              )}
              {entry.ceec_level && (
                <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200/70 rounded-lg text-xs font-semibold">
                  {entry.ceec_level}
                </span>
              )}
              {typeof entry.importance === 'number' && entry.importance > 0 && (
                <span className="px-2.5 py-0.5 bg-amber-50 text-amber-700 border border-amber-200/70 rounded-lg text-xs font-semibold">
                  {'★'.repeat(Math.min(5, Math.max(1, entry.importance)))}
                </span>
              )}
              {entry.lemma && entry.lemma.toLowerCase() !== entry.word.toLowerCase() && (
                <span className="px-2.5 py-0.5 bg-sky-100/70 text-sky-800 rounded-lg text-xs font-medium">
                  原型：{entry.lemma}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyNote}
              title="複製完整單字筆記 (Markdown)"
              className="p-2.5 rounded-2xl bg-white text-slate-500 hover:text-sky-700 border border-slate-200/90 hover:border-sky-300 hover:bg-sky-50 transition active:scale-95"
            >
              {copiedNote ? <Check className="w-4 h-4 text-teal-600" /> : <Copy className="w-4 h-4" />}
            </button>

            <button
              type="button"
              disabled={detailsLoading}
              onClick={() => onLookup(entry.word, true)}
              title="重新生成完整詳解"
              className={`flex items-center gap-1 px-3 py-2.5 rounded-2xl text-xs font-medium border transition active:scale-95 disabled:opacity-40 ${
                isThin
                  ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                  : 'bg-white text-slate-600 border-slate-200/90 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-300'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isThin ? '補齊詳解' : '重整'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleDeck(entry)}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold transition active:scale-95 ${
                isInDeck
                  ? 'bg-teal-50 text-teal-700 ring-1 ring-teal-200 hover:bg-teal-100'
                  : 'bg-gradient-to-r from-sky-500 to-blue-600 text-white hover:opacity-95 shadow-sm shadow-sky-600/25'
              }`}
            >
              {isInDeck ? (
                <>
                  <Check className="w-4 h-4" /> 已收藏
                </>
              ) : (
                <>
                  <BookmarkPlus className="w-4 h-4" /> 加入單字本
                </>
              )}
            </button>
          </div>
        </div>

        {/* 核心中文釋義 */}
        <div className="space-y-2.5 pt-1">
          {entry.definitions?.map((def, idx) => (
            <div
              key={idx}
              className="flex items-start gap-3 p-3 rounded-2xl bg-white/80 border border-slate-100 shadow-2xs"
            >
              <span className="px-2.5 py-0.5 text-xs font-bold bg-sky-600 text-white rounded-lg shrink-0 mt-0.5">
                {def.pos}
              </span>
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-bold text-base sm:text-lg text-slate-900 leading-snug">
                    {def.meaning_zh}
                  </p>
                  {def.is_secondary_meaning && (
                    <span className="px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-[11px] font-bold">
                      ★ 熟詞僻義
                    </span>
                  )}
                </div>
                {def.usage_tip && <p className="text-xs text-slate-500">{def.usage_tip}</p>}
              </div>
            </div>
          ))}
        </div>

        {/* 詞性變化 & 衍生字族 & 字根記憶 */}
        <div className="space-y-2.5">
          {entry.word_forms && (
            <div className="text-xs sm:text-sm bg-slate-50/90 border border-slate-200/70 text-slate-700 px-4 py-3 rounded-2xl leading-relaxed">
              <span className="font-bold text-slate-900 mr-1.5">詞性與三態變化｜</span>
              {entry.word_forms}
            </div>
          )}

          {entry.word_family && entry.word_family.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-xs font-bold text-slate-500 mr-1">衍生字族：</span>
              {entry.word_family.map((wf, idx) => (
                <button
                  key={idx}
                  type="button"
                  onMouseEnter={() => onPrefetch(wf.word)}
                  onClick={() => onLookup(wf.word)}
                  className="px-2.5 py-1 rounded-xl bg-white hover:bg-sky-50 border border-slate-200/80 hover:border-sky-300 text-xs text-slate-700 hover:text-sky-800 transition inline-flex items-center gap-1 shadow-2xs"
                >
                  <span className="font-bold">{wf.word}</span>
                  <span className="text-sky-600 font-semibold">{wf.pos}</span>
                  <span className="text-slate-500">{wf.meaning_zh}</span>
                </button>
              ))}
            </div>
          )}

          {entry.word_roots && (
            <div className="text-xs sm:text-sm bg-indigo-50/60 border border-indigo-200/70 text-indigo-950 px-4 py-3 rounded-2xl leading-relaxed flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-indigo-900 mr-1.5">字根記憶心法｜</span>
                {entry.word_roots}
              </div>
            </div>
          )}
        </div>

        {/* 快速章節跳轉 */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
          {[
            { id: 'sec-collocations', label: '2 搭配詞' },
            { id: 'sec-synonyms', label: '3 同反義字' },
            { id: 'sec-grammar', label: '4 文法與介系詞' },
            { id: 'sec-examples', label: '5 例句與測驗' },
          ].map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => scrollToSection(sec.id)}
              className="px-3 py-1.5 rounded-full bg-white hover:bg-sky-50 border border-slate-200/80 hover:border-sky-300 text-[11px] font-semibold text-slate-600 hover:text-sky-700 transition shrink-0"
            >
              {sec.label}
            </button>
          ))}
        </div>
      </div>

      {/* ==================== 2–5 大區塊 ==================== */}
      <div className="p-5 sm:p-8 space-y-9">
        {!detailsLoading && detailsError && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-rose-800">
              進階搭配詞、同反義詞與文法考點載入失敗：{detailsError}
            </p>
            {onRetryDetails && (
              <button
                type="button"
                onClick={() => onRetryDetails(entry)}
                className="px-3.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-medium hover:bg-rose-700 inline-flex items-center gap-1 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" /> 立即重試補齊
              </button>
            )}
          </div>
        )}

        {/* 2. 常見搭配詞 */}
        {detailsLoading && (!entry.collocations || entry.collocations.length === 0) ? (
          <section id="sec-collocations" className="scroll-mt-20 space-y-3">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-sky-100 text-sky-700 text-xs inline-flex items-center justify-center">
                2
              </span>
              常見搭配詞與慣用語
              <span className="text-xs font-normal text-sky-600 flex items-center gap-1 ml-1">
                <Loader2 className="w-3 h-3 animate-spin" /> 載入中...
              </span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 animate-pulse">
              <div className="h-20 rounded-2xl bg-sky-50/70 border border-sky-100" />
              <div className="h-20 rounded-2xl bg-sky-50/70 border border-sky-100" />
            </div>
          </section>
        ) : (
          entry.collocations &&
          entry.collocations.length > 0 && (
            <section id="sec-collocations" className="scroll-mt-20 space-y-3.5">
              <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-md bg-gradient-to-br from-sky-500 to-blue-600 text-white text-[11px] inline-flex items-center justify-center">
                    2
                  </span>
                  常見搭配詞與慣用語 (Collocations)
                </h3>
                <span className="text-[11px] font-medium text-slate-400 shrink-0">
                  共 {entry.collocations.length} 組 · 寫作克漏字重點
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {entry.collocations.map((col, i) => {
                  const isStr = typeof col === 'string';
                  const phrase = isStr ? col : col.phrase;
                  const category = isStr ? undefined : col.category;
                  const meaning = isStr ? '' : col.meaning_zh;
                  const exampleEn = isStr ? '' : col.example_en;
                  const exampleZh = isStr ? '' : col.example_zh;

                  return (
                    <div
                      key={i}
                      onClick={() => onLookup(phrase)}
                      className="group p-3.5 rounded-2xl bg-slate-50/80 hover:bg-sky-50/90 border border-slate-200/70 hover:border-sky-300 cursor-pointer transition flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0 space-y-1">
                        {category && (
                          <span className="inline-block px-2 py-0.5 rounded-md bg-sky-100/90 text-sky-800 text-[10px] font-bold">
                            {category}
                          </span>
                        )}
                        <p className="font-bold text-sm text-slate-900 group-hover:text-sky-700 leading-snug">
                          {phrase}
                        </p>
                        {meaning && <p className="text-xs font-medium text-sky-800">{meaning}</p>}
                        {exampleEn && (
                          <p className="text-[11px] text-slate-500 italic leading-relaxed">
                            {exampleEn}
                          </p>
                        )}
                        {exampleZh && <p className="text-[11px] text-slate-400">{exampleZh}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSpeak((exampleEn || phrase).replace(/\+\s*[A-Za-z/-]+/g, ''));
                        }}
                        className="p-1.5 text-slate-400 hover:text-sky-600 rounded-lg hover:bg-white shrink-0"
                        title="朗讀搭配詞"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )
        )}

        {/* 3. 同意字、反義字與易混淆字 */}
        {detailsLoading &&
        (!entry.synonyms || entry.synonyms.length === 0) &&
        (!entry.antonyms || entry.antonyms.length === 0) ? (
          <section id="sec-synonyms" className="scroll-mt-20 space-y-3">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-teal-50 text-teal-700 text-xs inline-flex items-center justify-center">
                3
              </span>
              同意字、反義字與易混淆字辨析
              <span className="text-xs font-normal text-teal-600 flex items-center gap-1 ml-1">
                <Loader2 className="w-3 h-3 animate-spin" /> 整理中...
              </span>
            </h3>
            <div className="space-y-2 animate-pulse">
              <div className="h-16 rounded-2xl bg-teal-50/50 border border-teal-100" />
            </div>
          </section>
        ) : (
          ((entry.synonyms && entry.synonyms.length > 0) ||
            (entry.antonyms && entry.antonyms.length > 0) ||
            (entry.confusables && entry.confusables.length > 0)) && (
            <section id="sec-synonyms" className="scroll-mt-20 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-md bg-gradient-to-br from-teal-500 to-emerald-600 text-white text-[11px] inline-flex items-center justify-center">
                    3
                  </span>
                  同意字、反義字與易混淆字辨析 (Synonyms & Antonyms)
                </h3>
              </div>

              {entry.synonyms && entry.synonyms.length > 0 && (
                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-teal-700">
                    同意替換字 (Synonyms · 共 {entry.synonyms.length} 個，作文／閱讀加分)：
                  </p>
                  <div className="space-y-2">
                    {entry.synonyms.map((syn, i) => (
                      <div
                        key={i}
                        className="p-3.5 rounded-2xl bg-teal-50/40 hover:bg-teal-50/75 border border-teal-200/70 text-sm transition space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onMouseEnter={() => onPrefetch(syn.word)}
                              onClick={() => onLookup(syn.word)}
                              className="font-extrabold text-teal-800 hover:text-teal-600 inline-flex items-center gap-0.5"
                            >
                              {syn.word}
                              <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
                            </button>
                            {syn.pos && (
                              <span className="text-xs text-teal-700/80 font-medium">{syn.pos}</span>
                            )}
                            {syn.level && (
                              <span className="px-1.5 py-0.5 rounded bg-white text-teal-700 border border-teal-200 text-[10px] font-bold">
                                {syn.level}
                              </span>
                            )}
                            {syn.register && (
                              <span className="px-2 py-0.5 rounded bg-teal-100/80 text-teal-800 text-[10px] font-semibold">
                                {syn.register}
                              </span>
                            )}
                            {syn.meaning_zh && (
                              <span className="px-2 py-0.5 rounded-md bg-white text-teal-900 text-xs font-semibold border border-teal-100">
                                {syn.meaning_zh}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onSpeak(syn.word)}
                            className="p-1 text-teal-600/70 hover:text-teal-700 rounded-lg hover:bg-white/80"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-slate-700 text-xs sm:text-sm leading-relaxed">
                          {syn.nuance}
                        </p>
                        {syn.example_en && (
                          <p className="text-xs text-teal-900/75 italic bg-white/80 px-3 py-1.5 rounded-xl border border-teal-100 flex items-center justify-between gap-2">
                            <span>例：{syn.example_en}</span>
                            <button
                              type="button"
                              onClick={() => onSpeak(syn.example_en!)}
                              className="text-teal-600 hover:text-teal-800 shrink-0"
                            >
                              <Volume2 className="w-3 h-3" />
                            </button>
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {entry.antonyms && entry.antonyms.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  <p className="text-xs font-bold text-rose-700">
                    反義字對照 (Antonyms · 共 {entry.antonyms.length} 個)：
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {entry.antonyms.map((ant, i) => (
                      <div
                        key={i}
                        onMouseEnter={() => onPrefetch(ant.word)}
                        onClick={() => onLookup(ant.word)}
                        className="p-3.5 rounded-2xl bg-rose-50/45 hover:bg-rose-50/85 border border-rose-200/70 hover:border-rose-300 cursor-pointer transition space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-sm text-rose-900 inline-flex items-center gap-0.5">
                              {ant.word}
                              <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
                            </span>
                            {ant.level && (
                              <span className="px-1.5 py-0.5 rounded bg-white text-rose-700 border border-rose-200 text-[10px] font-bold">
                                {ant.level}
                              </span>
                            )}
                            {ant.meaning_zh && (
                              <span className="text-xs text-rose-700 font-semibold">
                                {ant.meaning_zh}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSpeak(ant.word);
                            }}
                            className="p-1 text-rose-400 hover:text-rose-700 rounded-lg hover:bg-white/80"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {ant.nuance && (
                          <p className="text-xs text-slate-600 leading-relaxed">{ant.nuance}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {entry.confusables && entry.confusables.length > 0 && (
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-bold text-purple-700">
                    形近／易混淆字辨析 (Confusables)：
                  </p>
                  <div className="space-y-2">
                    {entry.confusables.map((cf, i) => (
                      <div
                        key={i}
                        onMouseEnter={() => onPrefetch(cf.word)}
                        onClick={() => onLookup(cf.word)}
                        className="p-3.5 rounded-2xl bg-purple-50/45 hover:bg-purple-50/85 border border-purple-200/65 cursor-pointer transition flex items-start justify-between gap-2"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-purple-900 inline-flex items-center gap-0.5">
                              {cf.word}
                              <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
                            </span>
                            {cf.pos && (
                              <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 text-[10px] font-bold">
                                {cf.pos}
                              </span>
                            )}
                            <span className="text-xs font-semibold text-slate-700">
                              {cf.meaning_zh}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {cf.difference_zh}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSpeak(cf.word);
                          }}
                          className="p-1 text-purple-400 hover:text-purple-700 rounded-lg hover:bg-white shrink-0"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )
        )}

        {/* 4. 核心文法、介系詞變化對照、動詞片語拆合規則 */}
        {detailsLoading &&
        (!entry.grammar_usage || entry.grammar_usage.length === 0) &&
        (!entry.preposition_matrix || entry.preposition_matrix.length === 0) ? (
          <section id="sec-grammar" className="scroll-mt-20 space-y-3">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-amber-100/90 text-amber-800 text-xs inline-flex items-center justify-center">
                4
              </span>
              核心文法、介系詞變化與片語拆合
              <span className="text-xs font-normal text-amber-700 flex items-center gap-1 ml-1">
                <Loader2 className="w-3 h-3 animate-spin" /> 分析考點中...
              </span>
            </h3>
            <div className="space-y-2 animate-pulse">
              <div className="h-24 rounded-2xl bg-amber-50/50 border border-amber-100" />
            </div>
          </section>
        ) : (
          ((entry.grammar_usage && entry.grammar_usage.length > 0) ||
            (entry.preposition_matrix && entry.preposition_matrix.length > 0) ||
            Boolean(entry.phrasal_separability) ||
            (entry.usage_notes && entry.usage_notes.length > 0)) && (
            <section id="sec-grammar" className="scroll-mt-20 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-md bg-gradient-to-br from-amber-500 to-orange-500 text-white text-[11px] inline-flex items-center justify-center">
                    4
                  </span>
                  核心文法、介系詞變化與片語拆合 (Grammar & Usage)
                </h3>
                {entry.grammar_usage && (
                  <span className="text-[11px] font-medium text-slate-400 shrink-0">
                    共 {entry.grammar_usage.length} 條考點
                  </span>
                )}
              </div>

              {entry.preposition_matrix && entry.preposition_matrix.length > 0 && (
                <div className="p-4 rounded-2xl bg-sky-50/55 border border-sky-200/80 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-sky-900">
                      介系詞變化對照表 (Preposition Matrix)
                    </p>
                    <span className="px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-bold">
                      克漏字高頻陷阱
                    </span>
                  </div>
                  <div className="space-y-2">
                    {entry.preposition_matrix.map((prep, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-white border border-sky-100 space-y-1.5 shadow-2xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-lg bg-sky-100/90 text-sky-900 font-mono text-xs font-bold">
                              {prep.pattern}
                            </span>
                            {prep.object_type && (
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                                {prep.object_type}
                              </span>
                            )}
                            <span className="text-xs font-bold text-slate-800">
                              {prep.meaning_zh}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onSpeak(prep.example_en)}
                            className="p-1 text-slate-400 hover:text-sky-600 rounded-lg hover:bg-sky-50 shrink-0"
                            title="朗讀例句"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">{prep.example_en}</p>
                        <p className="text-[11px] text-slate-500">{prep.example_zh}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {entry.phrasal_separability && (
                <div className="p-4 rounded-2xl bg-violet-50/55 border border-violet-200/80 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-violet-950">
                      動詞片語拆合規則 (Separability & Pronoun Order)
                    </p>
                    <span className="px-2.5 py-0.5 rounded-full bg-violet-600 text-white text-[10px] font-bold">
                      {entry.phrasal_separability.type}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
                    {entry.phrasal_separability.summary_zh}
                  </p>

                  {entry.phrasal_separability.noun_examples &&
                    entry.phrasal_separability.noun_examples.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="font-semibold text-violet-900">名詞受詞：</span>
                        {entry.phrasal_separability.noun_examples.map((ex, i) => (
                          <span
                            key={i}
                            className="px-2.5 py-1 rounded-lg bg-white border border-violet-200/70 font-mono text-slate-800"
                          >
                            {ex}
                          </span>
                        ))}
                      </div>
                    )}

                  {(entry.phrasal_separability.pronoun_good ||
                    entry.phrasal_separability.pronoun_bad) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {entry.phrasal_separability.pronoun_good && (
                        <div className="px-3 py-2 rounded-xl bg-teal-50/90 border border-teal-200 text-teal-900 flex items-center justify-between gap-2">
                          <span>
                            <strong className="mr-1">✅ 代名詞正確：</strong>
                            <span className="font-mono font-semibold">
                              {entry.phrasal_separability.pronoun_good}
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => onSpeak(entry.phrasal_separability!.pronoun_good!)}
                            className="text-teal-600 hover:text-teal-800 shrink-0"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                      {entry.phrasal_separability.pronoun_bad && (
                        <div className="px-3 py-2 rounded-xl bg-rose-50/90 border border-rose-200 text-rose-800">
                          <strong className="mr-1">❌ 絕對禁止：</strong>
                          <span className="font-mono line-through opacity-85">
                            {entry.phrasal_separability.pronoun_bad}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {entry.phrasal_separability.passive_note && (
                    <p className="text-xs text-violet-900/90 bg-white/80 px-3 py-2 rounded-xl border border-violet-100">
                      <strong>語態提醒：</strong>
                      {entry.phrasal_separability.passive_note}
                    </p>
                  )}
                </div>
              )}

              {entry.grammar_usage && entry.grammar_usage.length > 0 && (
                <div className="space-y-2.5">
                  {entry.grammar_usage.map((item, i) => {
                    if (typeof item === 'string') {
                      return (
                        <div
                          key={i}
                          className="p-3.5 rounded-2xl bg-amber-50/50 border border-amber-200/75 text-xs sm:text-sm text-slate-800 leading-relaxed flex items-start gap-2.5"
                        >
                          <span className="w-5 h-5 rounded-full bg-amber-200/70 text-amber-900 text-[11px] font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                            {i + 1}
                          </span>
                          <span>{item}</span>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={i}
                        className="p-4 rounded-2xl bg-amber-50/45 border border-amber-200/75 space-y-2.5"
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="w-5 h-5 rounded-full bg-amber-200/80 text-amber-900 text-[11px] font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                            {i + 1}
                          </span>
                          <div className="space-y-1.5 flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              {item.tag && (
                                <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[11px] font-bold">
                                  {item.tag}
                                </span>
                              )}
                              {item.pattern && (
                                <span className="px-2.5 py-0.5 rounded-md bg-white border border-amber-200 font-mono text-[11px] font-semibold text-slate-700">
                                  {item.pattern}
                                </span>
                              )}
                            </div>
                            <p className="text-xs sm:text-sm text-slate-800 leading-relaxed font-medium">
                              {item.rule}
                            </p>
                          </div>
                        </div>

                        {(item.bad_example || item.good_example) && (
                          <div className="pl-7 space-y-1.5 text-xs">
                            {item.bad_example && (
                              <p className="px-3 py-1.5 rounded-xl bg-rose-50/85 border border-rose-200/70 text-rose-800">
                                <span className="font-bold mr-1">❌ 誤用：</span>
                                <span className="line-through opacity-85">{item.bad_example}</span>
                              </p>
                            )}
                            {item.good_example && (
                              <p className="px-3 py-1.5 rounded-xl bg-teal-50/85 border border-teal-200/70 text-teal-900 flex items-center justify-between gap-2">
                                <span>
                                  <span className="font-bold mr-1">✅ 正確：</span>
                                  {item.good_example}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onSpeak(item.good_example!)}
                                  className="text-teal-600 hover:text-teal-800 shrink-0"
                                >
                                  <Volume2 className="w-3.5 h-3.5" />
                                </button>
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {entry.usage_notes && entry.usage_notes.length > 0 && (
                <div className="p-4 rounded-2xl bg-indigo-50/45 border border-indigo-200/65 space-y-2">
                  <p className="text-xs font-bold text-indigo-900">語用與寫作避坑提醒：</p>
                  <ul className="space-y-1.5">
                    {entry.usage_notes.map((note, i) => (
                      <li
                        key={i}
                        className="text-xs sm:text-sm text-slate-700 leading-relaxed flex items-start gap-2"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-2 shrink-0" />
                        <span>{note}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {!detailsLoading && !detailsError && onExpandMore && (
                <button
                  type="button"
                  disabled={expanding}
                  onClick={() => onExpandMore(entry)}
                  className="w-full py-2.5 px-4 rounded-2xl bg-slate-50 hover:bg-sky-50 border border-slate-200 hover:border-sky-300 text-sky-700 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 transition"
                >
                  {expanding ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> 正在請 AI 補充更多搭配詞・同反義字・介系詞與文法...
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" /> 再補充更多搭配詞・同反義詞・介系詞與文法考點
                    </>
                  )}
                </button>
              )}
            </section>
          )
        )}

        {/* 5. 學測級例句與隨堂驗收 */}
        {(examples.length > 0 || entry.exam_focus || entry.mini_quiz) && (
          <section id="sec-examples" className="scroll-mt-20 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <span className="w-5 h-5 rounded-md bg-gradient-to-br from-blue-500 to-indigo-600 text-white text-[11px] inline-flex items-center justify-center">
                  5
                </span>
                學測級例句與大考實戰 (Example Sentences)
              </h3>
            </div>

            {entry.exam_focus && (
              <div className="p-3.5 rounded-2xl bg-sky-50/80 border border-sky-200/80 text-xs sm:text-sm text-sky-950 leading-relaxed flex items-start gap-2.5">
                <Award className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-sky-900 mr-1.5">大考命題焦點｜</span>
                  {entry.exam_focus}
                </div>
              </div>
            )}

            <div className="space-y-3">
              {examples.map((ex, i) => (
                <div
                  key={i}
                  className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 space-y-1.5 hover:border-sky-300 hover:bg-sky-50/30 transition"
                >
                  {ex.tag && (
                    <span className="inline-block px-2 py-0.5 rounded-md bg-blue-100/80 text-blue-800 text-[10px] font-bold">
                      {ex.tag}
                    </span>
                  )}
                  <p className="text-sm sm:text-base text-slate-800 leading-relaxed flex items-start justify-between gap-3 font-medium">
                    <span>{ex.en}</span>
                    <button
                      type="button"
                      onClick={() => onSpeak(ex.en)}
                      className="p-1.5 text-slate-400 hover:text-sky-600 rounded-lg hover:bg-white shrink-0"
                      title="朗讀例句"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </p>
                  <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">{ex.zh}</p>
                </div>
              ))}
            </div>

            {entry.mini_quiz && entry.mini_quiz.options?.length > 0 && (
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-sky-50/90 to-indigo-50/50 border border-sky-200/80 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-sky-800 flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-sky-600" />
                    即時隨堂小測驗（學測仿題）
                  </span>
                  {selectedQuizOption && (
                    <button
                      type="button"
                      onClick={() => setSelectedQuizOption(null)}
                      className="text-[11px] text-sky-600 hover:underline font-medium"
                    >
                      重測一次
                    </button>
                  )}
                </div>

                <p className="text-sm sm:text-base font-medium text-slate-800 leading-relaxed">
                  {entry.mini_quiz.sentence}
                </p>

                <div className="grid grid-cols-2 gap-2">
                  {entry.mini_quiz.options.map((opt, oIdx) => {
                    const letter = ['A', 'B', 'C', 'D'][oIdx] || '';
                    const isAnswered = selectedQuizOption !== null;
                    const isChosen = selectedQuizOption === opt;
                    const isCorrect =
                      opt.toLowerCase() === entry.mini_quiz!.answer.toLowerCase();

                    let btnClass =
                      'bg-white border-sky-200/80 text-slate-700 hover:border-sky-400 hover:bg-sky-50/50';
                    if (isAnswered) {
                      if (isCorrect) {
                        btnClass = 'bg-teal-50 border-teal-400 text-teal-800 font-bold';
                      } else if (isChosen && !isCorrect) {
                        btnClass = 'bg-rose-50 border-rose-400 text-rose-700 line-through';
                      } else {
                        btnClass = 'bg-white/60 border-slate-100 text-slate-400';
                      }
                    }

                    return (
                      <button
                        key={oIdx}
                        type="button"
                        disabled={isAnswered}
                        onClick={() => setSelectedQuizOption(opt)}
                        className={`px-3 py-2 rounded-xl border text-xs sm:text-sm text-left transition ${btnClass}`}
                      >
                        <span className="opacity-65 mr-1.5">({letter})</span>
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {selectedQuizOption && (
                  <div
                    className={`p-3 rounded-xl border text-xs leading-relaxed flex items-start gap-2 ${
                      selectedQuizOption.toLowerCase() === entry.mini_quiz.answer.toLowerCase()
                        ? 'bg-teal-50/90 border-teal-200 text-teal-900'
                        : 'bg-rose-50/90 border-rose-200 text-rose-900'
                    }`}
                  >
                    {selectedQuizOption.toLowerCase() === entry.mini_quiz.answer.toLowerCase() ? (
                      <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-bold mb-0.5">
                        {selectedQuizOption.toLowerCase() === entry.mini_quiz.answer.toLowerCase()
                          ? '答對了！'
                          : `正確答案：${entry.mini_quiz.answer}`}
                      </p>
                      <p>{entry.mini_quiz.explanation_zh}</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </div>
    </article>
  );
}

// ==================== 主頁面元件 ====================
export default function DictionaryApp() {
  const [tab, setTab] = useState<'dict' | 'vocab7000' | 'confusable' | 'review' | 'story' | 'deck'>('dict');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentEntry, setCurrentEntry] = useState<WordEntry | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState('');
  const [expandingEntry, setExpandingEntry] = useState(false);

  const [cache, setCache] = useState<Record<string, WordEntry>>({});
  const [history, setHistory] = useState<string[]>([]);
  const [deck, setDeck] = useState<Record<string, FlashcardItem>>({});
  const [nowTick, setNowTick] = useState(0);

  const cacheRef = useRef<Record<string, WordEntry>>({});
  const inflightLookupRef = useRef<Map<string, Promise<WordEntry>>>(new Map());
  const prefetchedSetRef = useRef<Set<string>>(new Set());
  const activeLookupIdRef = useRef(0);

  useEffect(() => {
    cacheRef.current = cache;
  }, [cache]);

  useEffect(() => {
    setNowTick(Date.now());
    const timer = setInterval(() => setNowTick(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  const [selectedLevelGroup, setSelectedLevelGroup] = useState<CeecLevelGroup>('4');
  const [extra7000Words, setExtra7000Words] = useState<GsatWordItem[]>([]);
  const [latest7000Words, setLatest7000Words] = useState<string[]>([]);
  const [vocab7000ShuffleSeed, setVocab7000ShuffleSeed] = useState<number>(0);
  const [loadingMore7000, setLoadingMore7000] = useState(false);
  const [hideCollected7000, setHideCollected7000] = useState(false);

  const [confusableSubTab, setConfusableSubTab] = useState<'cards' | 'quiz'>('cards');
  const [confusableFilter, setConfusableFilter] = useState<'all' | ConfusableCategory>('all');
  const [extraConfusables, setExtraConfusables] = useState<ConfusableGroup[]>([]);
  const [confusableShuffleSeed, setConfusableShuffleSeed] = useState<number>(0);
  const [loadingMoreConfusable, setLoadingMoreConfusable] = useState(false);
  const [drillQuestions, setDrillQuestions] = useState<ConfusableDrillItem[]>([]);
  const [drillAnswers, setDrillAnswers] = useState<Record<number, string>>({});
  const [drillSubmitted, setDrillSubmitted] = useState(false);
  const seenDrillSentencesRef = useRef<Set<string>>(new Set());

  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrError, setOcrError] = useState('');
  const [ocrPreviewUrl, setOcrPreviewUrl] = useState<string | null>(null);
  const [ocrResult, setOcrResult] = useState<OcrResultData | null>(null);
  const [ocrSelectedKeys, setOcrSelectedKeys] = useState<Record<string, boolean>>({});
  const [enrichingProgress, setEnrichingProgress] = useState<{ done: number; total: number } | null>(null);
  const ocrFileInputRef = useRef<HTMLInputElement>(null);

  const backupFileInputRef = useRef<HTMLInputElement>(null);
  const [pendingBackup, setPendingBackup] = useState<{
    fileName: string;
    payload: BackupPayload;
    totalWords: number;
    newWordsCount: number;
  } | null>(null);

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);

  const [reviewMode, setReviewMode] = useState<'flip' | 'spelling'>('flip');
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [sessionReviewed, setSessionReviewed] = useState(0);

  const [spellingInput, setSpellingInput] = useState('');
  const [spellingResult, setSpellingResult] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showLetterClue, setShowLetterClue] = useState(false);
  const spellingInputRef = useRef<HTMLInputElement>(null);

  const [deckFilter, setDeckFilter] = useState<'all' | 'new' | 'learning' | 'review'>('all');
  const [deckSearch, setDeckSearch] = useState('');

  const [isCommutePlaying, setIsCommutePlaying] = useState(false);
  const [commuteIndex, setCommuteIndex] = useState(0);
  const [commuteStageLabel, setCommuteStageLabel] = useState('');
  const [commuteSpellLetters, setCommuteSpellLetters] = useState(true);
  const [commuteReadExample, setCommuteReadExample] = useState(true);
  const [commuteRate, setCommuteRate] = useState<number>(0.95);
  const commutePlayingRef = useRef(false);
  const commuteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const [selectedStoryWords, setSelectedStoryWords] = useState<string[]>([]);
  const [storyTopic, setStoryTopic] = useState<string>('隨機學測主題');
  const [showWordPicker, setShowWordPicker] = useState(false);
  const [storyLoading, setStoryLoading] = useState(false);
  const [storyError, setStoryError] = useState('');
  const [currentStory, setCurrentStory] = useState<GeneratedStory | null>(null);
  const [savedStories, setSavedStories] = useState<GeneratedStory[]>([]);
  const [storyViewMode, setStoryViewMode] = useState<'cloze' | 'read'>('cloze');
  const [userClozeAnswers, setUserClozeAnswers] = useState<Record<number, string>>({});
  const [clozeSubmitted, setClozeSubmitted] = useState(false);
  const [activeBlankIdx, setActiveBlankIdx] = useState<number>(1);
  const [showStoryTranslation, setShowStoryTranslation] = useState(false);
  const [isSpeakingStory, setIsSpeakingStory] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    setVocab7000ShuffleSeed(Math.random() + 0.001);
    setConfusableShuffleSeed(Math.random() + 0.001);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const standaloneMatch =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsStandalone(standaloneMatch);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
        setIsStandalone(true);
        triggerToast('已開始安裝「學測 AI 辭典」至桌面');
      }
    } else {
      setShowInstallModal(true);
    }
  };

  useEffect(() => {
    try {
      const savedCache = localStorage.getItem(CACHE_KEY);
      const savedDeck = localStorage.getItem(DECK_KEY);
      const savedHistory = localStorage.getItem(HISTORY_KEY);
      const savedStoriesRaw = localStorage.getItem(STORIES_KEY);
      const savedExtra7000 = localStorage.getItem(EXTRA_7000_KEY);
      const savedExtraConfusables = localStorage.getItem(EXTRA_CONFUSABLES_KEY);

      if (savedCache) {
        const parsedCache = JSON.parse(savedCache);
        setCache(parsedCache);
        cacheRef.current = parsedCache;
      }
      if (savedHistory) setHistory(JSON.parse(savedHistory));
      if (savedExtra7000) setExtra7000Words(JSON.parse(savedExtra7000));
      if (savedExtraConfusables) setExtraConfusables(JSON.parse(savedExtraConfusables));
      if (savedStoriesRaw) {
        const parsedStories: GeneratedStory[] = JSON.parse(savedStoriesRaw);
        setSavedStories(parsedStories);
        if (parsedStories[0]) setCurrentStory(parsedStories[0]);
      }
      if (savedDeck) {
        const parsedDeck: Record<string, FlashcardItem> = JSON.parse(savedDeck);
        Object.values(parsedDeck).forEach((item) => {
          item.fsrsCard = hydrateFsrsCard(item.fsrsCard);
        });
        setDeck(parsedDeck);
      }
    } catch (e) {
      console.error('讀取本地資料失敗', e);
    }
  }, []);

  const stopCommutePlayer = useCallback(() => {
    commutePlayingRef.current = false;
    setIsCommutePlaying(false);
    setCommuteStageLabel('');
    if (commuteTimerRef.current) {
      clearTimeout(commuteTimerRef.current);
      commuteTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  useEffect(() => {
    return () => {
      stopCommutePlayer();
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [stopCommutePlayer]);

  const fetchWordEntry = useCallback(
    async (rawWord: string, force = false): Promise<WordEntry> => {
      const cleaned = rawWord.replace(/\+\s*[A-Za-z/-]+/g, '').trim();
      const normalized = cleaned.toLowerCase();

      if (!force && cacheRef.current[normalized]) {
        return cacheRef.current[normalized];
      }

      const inflightKey = force ? `force:${normalized}` : normalized;
      const existingPromise = inflightLookupRef.current.get(inflightKey);
      if (existingPromise) return existingPromise;

      const promise = (async () => {
        try {
          const res = await fetch('/api/lookup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ word: normalized, mode: 'full', force }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || '查詢發生錯誤');

          const entry = data as WordEntry;
          const canonicalKey = entry.word.toLowerCase();

          setCache((prev) => {
            const next = { ...prev, [normalized]: entry, [canonicalKey]: entry };
            cacheRef.current = next;
            safeSetStorage(CACHE_KEY, JSON.stringify(next));
            return next;
          });

          setDeck((prev) => {
            const targetKey = prev[canonicalKey]
              ? canonicalKey
              : prev[normalized]
                ? normalized
                : null;
            if (!targetKey) return prev;
            const next = { ...prev, [targetKey]: { ...prev[targetKey], entry } };
            safeSetStorage(DECK_KEY, JSON.stringify(next));
            return next;
          });

          return entry;
        } finally {
          inflightLookupRef.current.delete(inflightKey);
        }
      })();

      inflightLookupRef.current.set(inflightKey, promise);
      return promise;
    },
    []
  );

  const prefetchWord = useCallback(
    (rawWord: string) => {
      const cleaned = rawWord.replace(/\+\s*[A-Za-z/-]+/g, '').trim();
      const normalized = cleaned.toLowerCase();
      if (!normalized || normalized.length < 3 || normalized.length > 32) return;
      if (cacheRef.current[normalized]) return;
      if (inflightLookupRef.current.has(normalized)) return;
      if (prefetchedSetRef.current.has(normalized)) return;

      prefetchedSetRef.current.add(normalized);
      void fetchWordEntry(normalized).catch(() => {
        prefetchedSetRef.current.delete(normalized);
      });
    },
    [fetchWordEntry]
  );

  useEffect(() => {
    if (tab !== 'dict') return;
    const trimmed = query.trim();
    if (!/^[a-zA-Z][a-zA-Z\s-]{2,26}$/.test(trimmed)) return;
    if (cacheRef.current[trimmed.toLowerCase()]) return;

    const timer = setTimeout(() => prefetchWord(trimmed), 450);
    return () => clearTimeout(timer);
  }, [query, tab, prefetchWord]);

  const handleExportBackup = () => {
    const deckCount = Object.keys(deck).length;
    if (deckCount === 0 && Object.keys(cache).length === 0) {
      triggerToast('目前單字本還沒有資料可匯出');
      return;
    }

    const backupData: BackupPayload = {
      app: 'gsat-ai-dict',
      version: 1,
      exportedAt: new Date().toISOString(),
      deck,
      cache,
      history,
      stories: savedStories,
      extra7000Words,
      extraConfusables,
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const today = new Date().toISOString().slice(0, 10);
    const link = document.createElement('a');
    link.href = url;
    link.download = `學測AI辭典備份_${today}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    triggerToast(`已匯出備份檔（共 ${deckCount} 個單字與記憶進度）`);
  };

  const handleImportFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        let incomingDeck: Record<string, FlashcardItem> | null = null;

        if (parsed && typeof parsed === 'object' && parsed.deck && typeof parsed.deck === 'object') {
          incomingDeck = parsed.deck as Record<string, FlashcardItem>;
        } else if (
          parsed &&
          typeof parsed === 'object' &&
          Object.values(parsed).some(
            (v) => v && typeof v === 'object' && 'entry' in v && 'fsrsCard' in v
          )
        ) {
          incomingDeck = parsed as Record<string, FlashcardItem>;
        }

        if (!incomingDeck) {
          triggerToast('檔案格式不符，請選擇正確的學測辭典 JSON 備份檔');
          return;
        }

        const keys = Object.keys(incomingDeck);
        const newWordsCount = keys.filter((k) => !deck[k.toLowerCase()]).length;

        setPendingBackup({
          fileName: file.name,
          payload: { ...parsed, deck: incomingDeck },
          totalWords: keys.length,
          newWordsCount,
        });
      } catch {
        triggerToast('JSON 檔案解析失敗，請確認檔案未損毀');
      }
    };
    reader.onerror = () => triggerToast('讀取檔案失敗');
    reader.readAsText(file);
  };

  const applyBackupRestore = (mode: 'merge' | 'overwrite') => {
    if (!pendingBackup) return;
    stopCommutePlayer();

    const { payload } = pendingBackup;
    const normalizedIncomingDeck: Record<string, FlashcardItem> = {};

    Object.entries(payload.deck || {}).forEach(([rawKey, item]) => {
      if (!item?.entry?.word) return;
      const key = item.entry.word.toLowerCase() || rawKey.toLowerCase();
      normalizedIncomingDeck[key] = {
        entry: item.entry,
        fsrsCard: hydrateFsrsCard(item.fsrsCard),
      };
    });

    if (mode === 'overwrite') {
      setDeck(normalizedIncomingDeck);
      safeSetStorage(DECK_KEY, JSON.stringify(normalizedIncomingDeck));
      if (payload.cache && typeof payload.cache === 'object') {
        setCache(payload.cache);
        cacheRef.current = payload.cache;
        safeSetStorage(CACHE_KEY, JSON.stringify(payload.cache));
      }
      if (Array.isArray(payload.history)) {
        setHistory(payload.history);
        safeSetStorage(HISTORY_KEY, JSON.stringify(payload.history));
      }
      if (Array.isArray(payload.stories)) {
        setSavedStories(payload.stories);
        if (payload.stories[0]) setCurrentStory(payload.stories[0]);
        safeSetStorage(STORIES_KEY, JSON.stringify(payload.stories));
      }
      if (Array.isArray(payload.extra7000Words)) {
        setExtra7000Words(payload.extra7000Words);
        safeSetStorage(EXTRA_7000_KEY, JSON.stringify(payload.extra7000Words));
      }
      if (Array.isArray(payload.extraConfusables)) {
        setExtraConfusables(payload.extraConfusables);
        safeSetStorage(EXTRA_CONFUSABLES_KEY, JSON.stringify(payload.extraConfusables));
      }
      setCommuteIndex(0);
      setPendingBackup(null);
      triggerToast(`已完整還原備份（共 ${Object.keys(normalizedIncomingDeck).length} 字）`);
      return;
    }

    const mergedDeck: Record<string, FlashcardItem> = { ...deck };
    Object.entries(normalizedIncomingDeck).forEach(([key, incomingItem]) => {
      const existing = mergedDeck[key];
      if (!existing) {
        mergedDeck[key] = incomingItem;
      } else {
        const existingLast = existing.fsrsCard.last_review
          ? new Date(existing.fsrsCard.last_review).getTime()
          : 0;
        const incomingLast = incomingItem.fsrsCard.last_review
          ? new Date(incomingItem.fsrsCard.last_review).getTime()
          : 0;
        if (
          incomingLast > existingLast ||
          (incomingItem.fsrsCard.reps || 0) > (existing.fsrsCard.reps || 0)
        ) {
          mergedDeck[key] = incomingItem;
        }
      }
    });
    setDeck(mergedDeck);
    safeSetStorage(DECK_KEY, JSON.stringify(mergedDeck));

    if (payload.cache && typeof payload.cache === 'object') {
      const mergedCache = { ...payload.cache, ...cache };
      setCache(mergedCache);
      cacheRef.current = mergedCache;
      safeSetStorage(CACHE_KEY, JSON.stringify(mergedCache));
    }
    if (Array.isArray(payload.history)) {
      const mergedHistory = Array.from(new Set([...history, ...payload.history])).slice(0, 15);
      setHistory(mergedHistory);
      safeSetStorage(HISTORY_KEY, JSON.stringify(mergedHistory));
    }
    if (Array.isArray(payload.stories) && payload.stories.length > 0) {
      const existingIds = new Set(savedStories.map((s) => s.id));
      const mergedStories = [
        ...savedStories,
        ...payload.stories.filter((s) => !existingIds.has(s.id)),
      ].slice(0, 8);
      setSavedStories(mergedStories);
      if (!currentStory && mergedStories[0]) setCurrentStory(mergedStories[0]);
      safeSetStorage(STORIES_KEY, JSON.stringify(mergedStories));
    }
    if (Array.isArray(payload.extra7000Words) && payload.extra7000Words.length > 0) {
      const wordMap = new Map<string, GsatWordItem>();
      [...extra7000Words, ...payload.extra7000Words].forEach((w) => {
        wordMap.set(w.word.toLowerCase(), w);
      });
      const merged7000 = Array.from(wordMap.values());
      setExtra7000Words(merged7000);
      safeSetStorage(EXTRA_7000_KEY, JSON.stringify(merged7000));
    }
    if (Array.isArray(payload.extraConfusables) && payload.extraConfusables.length > 0) {
      const titleMap = new Map<string, ConfusableGroup>();
      [...extraConfusables, ...payload.extraConfusables].forEach((g) => {
        titleMap.set(g.title, g);
      });
      const mergedConf = Array.from(titleMap.values());
      setExtraConfusables(mergedConf);
      safeSetStorage(EXTRA_CONFUSABLES_KEY, JSON.stringify(mergedConf));
    }

    setCommuteIndex(0);
    setPendingBackup(null);
    triggerToast(`合併完成！目前單字本共有 ${Object.keys(mergedDeck).length} 個單字`);
  };

  const speak = useCallback(
    (text: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      stopCommutePlayer();
      window.speechSynthesis.cancel();
      window.speechSynthesis.resume();
      setIsSpeakingStory(false);
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    },
    [stopCommutePlayer]
  );

  const toggleSpeakStory = useCallback(
    (passageWithMarkers: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      stopCommutePlayer();
      if (isSpeakingStory) {
        window.speechSynthesis.cancel();
        setIsSpeakingStory(false);
        return;
      }
      window.speechSynthesis.cancel();
      window.speechSynthesis.resume();
      const cleanText = passageWithMarkers.replace(/\{\{(.*?)\}\}/g, '$1');
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = 'en-US';
      utterance.rate = 0.92;
      utterance.onend = () => setIsSpeakingStory(false);
      utterance.onerror = () => setIsSpeakingStory(false);
      setIsSpeakingStory(true);
      window.speechSynthesis.speak(utterance);
    },
    [isSpeakingStory, stopCommutePlayer]
  );

  const updateHistory = (wordKey: string) => {
    setHistory((prev) => {
      const next = [wordKey, ...prev.filter((w) => w !== wordKey)].slice(0, 10);
      safeSetStorage(HISTORY_KEY, JSON.stringify(next));
      return next;
    });
  };

  const runDetailsStage = useCallback(
    async (lookupWord: string, baseEntry: WordEntry, lookupId: number, force = false) => {
      setDetailsLoading(true);
      setDetailsError('');
      try {
        const res = await fetch('/api/lookup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ word: lookupWord, mode: 'details', force }),
        });
        const detailsData = await res.json();
        if (!res.ok) throw new Error(detailsData.error || '進階資料載入失敗');

        const merged = mergeQuickAndDetails(baseEntry, detailsData as Partial<WordEntry>);
        const canonicalKey = merged.word.toLowerCase();

        setCache((prev) => {
          const next = {
            ...prev,
            [lookupWord.toLowerCase()]: merged,
            [canonicalKey]: merged,
          };
          cacheRef.current = next;
          safeSetStorage(CACHE_KEY, JSON.stringify(next));
          return next;
        });

        setDeck((prev) => {
          const targetKey = prev[canonicalKey]
            ? canonicalKey
            : prev[lookupWord.toLowerCase()]
              ? lookupWord.toLowerCase()
              : null;
          if (!targetKey) return prev;
          const next = { ...prev, [targetKey]: { ...prev[targetKey], entry: merged } };
          safeSetStorage(DECK_KEY, JSON.stringify(next));
          return next;
        });

        if (lookupId === activeLookupIdRef.current) {
          setCurrentEntry(merged);
        }
      } catch (err) {
        if (lookupId === activeLookupIdRef.current) {
          setDetailsError(err instanceof Error ? err.message : '進階詳解載入失敗');
        }
      } finally {
        if (lookupId === activeLookupIdRef.current) {
          setDetailsLoading(false);
        }
      }
    },
    []
  );

  const executeLookup = async (rawWord: string, force = false) => {
    const cleanedInput = rawWord.replace(/\+\s*[A-Za-z/-]+/g, '').trim();
    const normalized = cleanedInput.toLowerCase();
    if (!normalized) return;

    const lookupId = ++activeLookupIdRef.current;
    stopCommutePlayer();
    setTab('dict');
    setQuery(cleanedInput);
    setError('');
    setDetailsError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const existingCached = cacheRef.current[normalized];
    if (!force && existingCached) {
      setCurrentEntry(existingCached);
      updateHistory(existingCached.word.toLowerCase());
      if (isLegacyThinEntry(existingCached)) {
        void runDetailsStage(existingCached.word, existingCached, lookupId, false);
      } else {
        setDetailsLoading(false);
      }
      return;
    }

    const existingInflight = !force ? inflightLookupRef.current.get(normalized) : undefined;
    if (existingInflight) {
      setLoading(true);
      setDetailsLoading(false);
      try {
        const data = await existingInflight;
        if (lookupId === activeLookupIdRef.current) {
          setCurrentEntry(data);
          updateHistory(data.word.toLowerCase());
        }
      } catch (err) {
        if (lookupId === activeLookupIdRef.current) {
          setError(err instanceof Error ? err.message : '查詢失敗');
        }
      } finally {
        if (lookupId === activeLookupIdRef.current) setLoading(false);
      }
      return;
    }

    setLoading(true);
    setDetailsLoading(true);

    const quickPromise = fetch('/api/lookup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ word: normalized, mode: 'quick', force }),
    }).then(async (res) => {
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '查詢失敗');
      return data as WordEntry & { _isFull?: boolean };
    });

    const detailsPromise = fetch('/api/lookup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ word: normalized, mode: 'details', force }),
    }).then(async (res) => {
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '進階資料載入失敗');
      return data as Partial<WordEntry>;
    });

    let quickEntry: (WordEntry & { _isFull?: boolean }) | null = null;

    try {
      quickEntry = await quickPromise;
      if (lookupId === activeLookupIdRef.current) {
        setCurrentEntry(quickEntry);
        setLoading(false);
        updateHistory(quickEntry.word.toLowerCase());
      }

      if (quickEntry._isFull) {
        const canonicalKey = quickEntry.word.toLowerCase();
        const fullEntry = quickEntry;
        setCache((prev) => {
          const next = { ...prev, [normalized]: fullEntry, [canonicalKey]: fullEntry };
          cacheRef.current = next;
          safeSetStorage(CACHE_KEY, JSON.stringify(next));
          return next;
        });
        if (lookupId === activeLookupIdRef.current) setDetailsLoading(false);
        return;
      }
    } catch (err) {
      if (lookupId === activeLookupIdRef.current) {
        setLoading(false);
        setDetailsLoading(false);
        setError(err instanceof Error ? err.message : '查詢失敗');
      }
      return;
    }

    try {
      const detailsData = await detailsPromise;
      const merged = mergeQuickAndDetails(quickEntry, detailsData);
      const canonicalKey = merged.word.toLowerCase();

      setCache((prev) => {
        const next = { ...prev, [normalized]: merged, [canonicalKey]: merged };
        cacheRef.current = next;
        safeSetStorage(CACHE_KEY, JSON.stringify(next));
        return next;
      });

      setDeck((prev) => {
        const targetKey = prev[canonicalKey]
          ? canonicalKey
          : prev[normalized]
            ? normalized
            : null;
        if (!targetKey) return prev;
        const next = { ...prev, [targetKey]: { ...prev[targetKey], entry: merged } };
        safeSetStorage(DECK_KEY, JSON.stringify(next));
        return next;
      });

      if (lookupId === activeLookupIdRef.current) {
        setCurrentEntry(merged);
        if (force) triggerToast(`已重新生成「${merged.word}」的完整詳解`);
      }
    } catch (err) {
      if (lookupId === activeLookupIdRef.current) {
        setDetailsError(err instanceof Error ? err.message : '進階資料載入失敗');
      }
    } finally {
      if (lookupId === activeLookupIdRef.current) setDetailsLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void executeLookup(query);
  };

  const handleExpandEntry = useCallback(
    async (entry: WordEntry) => {
      setExpandingEntry(true);
      try {
        const existing = {
          collocations: (entry.collocations || []).map((c) =>
            typeof c === 'string' ? c : c.phrase
          ),
          synonyms: (entry.synonyms || []).map((s) => s.word),
          antonyms: (entry.antonyms || []).map((a) => a.word),
          prepositions: (entry.preposition_matrix || []).map((p) => p.pattern),
          grammar: (entry.grammar_usage || []).map((g) => getGrammarSummary(g)),
        };

        const res = await fetch('/api/lookup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ word: entry.word, mode: 'expand', existing }),
        });
        const extra = (await res.json()) as Partial<WordEntry> & { error?: string };
        if (!res.ok) throw new Error(extra.error || '擴充失敗');

        const dedupeByKey = <T,>(base: T[], incoming: T[], getKey: (item: T) => string) => {
          const seen = new Set(base.map((i) => getKey(i).trim().toLowerCase()));
          const result = [...base];
          incoming.forEach((item) => {
            const k = getKey(item).trim().toLowerCase();
            if (k && !seen.has(k)) {
              seen.add(k);
              result.push(item);
            }
          });
          return result;
        };

        const merged: WordEntry = {
          ...entry,
          collocations: dedupeByKey(
            entry.collocations || [],
            Array.isArray(extra.collocations) ? extra.collocations : [],
            (c) => (typeof c === 'string' ? c : c.phrase)
          ),
          synonyms: dedupeByKey(
            entry.synonyms || [],
            Array.isArray(extra.synonyms) ? extra.synonyms : [],
            (s) => s.word
          ),
          antonyms: dedupeByKey(
            entry.antonyms || [],
            Array.isArray(extra.antonyms) ? extra.antonyms : [],
            (a) => a.word
          ),
          preposition_matrix: dedupeByKey(
            entry.preposition_matrix || [],
            Array.isArray(extra.preposition_matrix) ? extra.preposition_matrix : [],
            (p) => p.pattern
          ),
          grammar_usage: dedupeByKey(
            entry.grammar_usage || [],
            Array.isArray(extra.grammar_usage) ? extra.grammar_usage : [],
            (g) => getGrammarSummary(g)
          ),
        };

        const canonicalKey = merged.word.toLowerCase();
        setCurrentEntry(merged);
        setCache((prev) => {
          const next = { ...prev, [canonicalKey]: merged };
          cacheRef.current = next;
          safeSetStorage(CACHE_KEY, JSON.stringify(next));
          return next;
        });
        setDeck((prev) => {
          if (!prev[canonicalKey]) return prev;
          const next = { ...prev, [canonicalKey]: { ...prev[canonicalKey], entry: merged } };
          safeSetStorage(DECK_KEY, JSON.stringify(next));
          return next;
        });

        triggerToast(`已為「${merged.word}」補充更多文法、搭配與同反義詞！`);
      } catch (err) {
        triggerToast(err instanceof Error ? err.message : '擴充失敗，請稍後再試');
      } finally {
        setExpandingEntry(false);
      }
    },
    [triggerToast]
  );

  const enrichWordsInBackground = useCallback(
    async (wordList: string[]) => {
      const targets = Array.from(
        new Set(wordList.map((w) => w.trim()).filter((w) => w && !cacheRef.current[w.toLowerCase()]))
      );
      if (targets.length === 0) return;

      setEnrichingProgress({ done: 0, total: targets.length });
      let completed = 0;
      let cursor = 0;
      const CONCURRENCY = 3;

      const worker = async () => {
        while (cursor < targets.length) {
          const index = cursor++;
          const word = targets[index];
          try {
            await fetchWordEntry(word);
          } catch {
            // ignore
          } finally {
            completed += 1;
            setEnrichingProgress({ done: completed, total: targets.length });
          }
        }
      };

      const workers = Array.from({ length: Math.min(CONCURRENCY, targets.length) }, () => worker());
      await Promise.all(workers);

      setTimeout(() => setEnrichingProgress(null), 1800);
    },
    [fetchWordEntry]
  );

  const all7000Words = useMemo(() => {
    const map = new Map<string, GsatWordItem>();
    [...extra7000Words, ...INITIAL_GSAT_7000_WORDS].forEach((item) => {
      const key = item.word.toLowerCase();
      if (!map.has(key)) map.set(key, item);
    });
    return Array.from(map.values());
  }, [extra7000Words]);

  const activeLevelMeta = useMemo(
    () => CEEC_LEVEL_GROUPS.find((g) => g.id === selectedLevelGroup) || CEEC_LEVEL_GROUPS[2],
    [selectedLevelGroup]
  );

  const shuffledLevelWords = useMemo(() => {
    const groupWords = all7000Words.filter((w) => w.levelGroup === selectedLevelGroup);
    if (vocab7000ShuffleSeed === 0) return groupWords;
    const latestSet = new Set(latest7000Words.map((w) => w.toLowerCase()));
    const pinnedNew = groupWords.filter((w) => latestSet.has(w.word.toLowerCase()));
    const restPool = groupWords.filter((w) => !latestSet.has(w.word.toLowerCase()));
    return [...pinnedNew, ...fisherYatesShuffle(restPool)];
  }, [all7000Words, selectedLevelGroup, vocab7000ShuffleSeed, latest7000Words]);

  const currentLevelWords = useMemo(() => {
    if (!hideCollected7000) return shuffledLevelWords;
    return shuffledLevelWords.filter((w) => !deck[w.word.toLowerCase()]);
  }, [shuffledLevelWords, hideCollected7000, deck]);

  const currentLevelStats = useMemo(() => {
    const collected = shuffledLevelWords.filter((w) => Boolean(deck[w.word.toLowerCase()])).length;
    return { total: shuffledLevelWords.length, collected };
  }, [shuffledLevelWords, deck]);

  const handleToggle7000Word = (item: GsatWordItem) => {
    const key = item.word.toLowerCase();
    if (deck[key]) {
      const updated = { ...deck };
      delete updated[key];
      setDeck(updated);
      safeSetStorage(DECK_KEY, JSON.stringify(updated));
      triggerToast(`已從單字本移除「${item.word}」`);
      return;
    }

    const entryToSave: WordEntry = cacheRef.current[key] || {
      word: item.word,
      lemma: item.word,
      corrected_from: null,
      definitions: [{ pos: item.pos, meaning_zh: item.meaning_zh }],
    };

    const updatedDeck: Record<string, FlashcardItem> = {
      ...deck,
      [key]: { entry: entryToSave, fsrsCard: createEmptyCard(new Date()) },
    };
    setDeck(updatedDeck);
    safeSetStorage(DECK_KEY, JSON.stringify(updatedDeck));
    triggerToast(`已收錄 Level ${item.exactLevel}「${item.word}」`);

    if (!cacheRef.current[key]) {
      void enrichWordsInBackground([item.word]);
    }
  };

  const handleBatchAddLevelWords = () => {
    const uncollected = shuffledLevelWords.filter((w) => !deck[w.word.toLowerCase()]);
    if (uncollected.length === 0) {
      triggerToast('本級別目前顯示的單字已全部收錄！');
      return;
    }

    const batch = fisherYatesShuffle(uncollected).slice(0, 10);
    const updatedDeck = { ...deck };
    const wordsToEnrich: string[] = [];

    batch.forEach((item) => {
      const key = item.word.toLowerCase();
      updatedDeck[key] = {
        entry: cacheRef.current[key] || {
          word: item.word,
          lemma: item.word,
          corrected_from: null,
          definitions: [{ pos: item.pos, meaning_zh: item.meaning_zh }],
        },
        fsrsCard: createEmptyCard(new Date()),
      };
      if (!cacheRef.current[key]) wordsToEnrich.push(item.word);
    });

    setDeck(updatedDeck);
    safeSetStorage(DECK_KEY, JSON.stringify(updatedDeck));
    triggerToast(`已隨機收錄 ${batch.length} 個 Level ${selectedLevelGroup} 單字！`);

    if (wordsToEnrich.length > 0) {
      void enrichWordsInBackground(wordsToEnrich);
    }
  };

  const handleGenerateMore7000Words = async () => {
    setLoadingMore7000(true);
    try {
      const excludeWords = Array.from(
        new Set([...all7000Words.map((w) => w.word), ...Object.keys(deck)])
      );
      const res = await fetch('/api/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          levelGroup: selectedLevelGroup,
          excludeWords,
          randomLetters: pickRandomLetters(5),
          randomTheme: pickRandomOne(RANDOM_GSAT_DOMAINS),
          randomSeed: Math.floor(Math.random() * 100000),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '推薦生成失敗');

      const incoming: GsatWordItem[] = (Array.isArray(data.words) ? data.words : []).map(
        (w: { word: string; pos?: string; meaning_zh?: string; exactLevel?: number; tag?: string }) => ({
          word: String(w.word).trim(),
          pos: w.pos || 'v.',
          meaning_zh: w.meaning_zh || '',
          levelGroup: selectedLevelGroup,
          exactLevel:
            typeof w.exactLevel === 'number'
              ? w.exactLevel
              : selectedLevelGroup === '1-2'
                ? 2
                : Number(selectedLevelGroup),
          tag: w.tag || '學測高頻',
        })
      );

      if (incoming.length === 0) {
        triggerToast('未取得新單字，請再試一次');
        return;
      }

      const nextExtra = [...incoming, ...extra7000Words];
      setExtra7000Words(nextExtra);
      setLatest7000Words(incoming.map((w) => w.word));
      safeSetStorage(EXTRA_7000_KEY, JSON.stringify(nextExtra));
      triggerToast(`已新增 ${incoming.length} 個新單字並置頂顯示！`);
    } catch (err) {
      triggerToast(err instanceof Error ? err.message : '推薦生成失敗');
    } finally {
      setLoadingMore7000(false);
    }
  };

  const allConfusableGroups = useMemo(() => {
    if (confusableShuffleSeed === 0) {
      return [...extraConfusables, ...INITIAL_CONFUSABLE_GROUPS];
    }
    return [...extraConfusables, ...fisherYatesShuffle(INITIAL_CONFUSABLE_GROUPS)];
  }, [extraConfusables, confusableShuffleSeed]);

  const filteredConfusableGroups = useMemo(() => {
    if (confusableFilter === 'all') return allConfusableGroups;
    return allConfusableGroups.filter((g) => g.category === confusableFilter);
  }, [allConfusableGroups, confusableFilter]);

  const startConfusableDrill = useCallback(
    (categoryOverride?: 'all' | ConfusableCategory) => {
      const activeCat = categoryOverride ?? confusableFilter;
      const sourceGroups =
        activeCat === 'all'
          ? allConfusableGroups
          : allConfusableGroups.filter((g) => g.category === activeCat);

      const pool: ConfusableDrillItem[] = [];
      sourceGroups.forEach((group) => {
        group.quizzes.forEach((q) => {
          pool.push({
            ...q,
            options: fisherYatesShuffle(q.options),
            groupTitle: group.title,
            category: group.category,
          });
        });
      });

      const unseenPool = pool.filter((q) => !seenDrillSentencesRef.current.has(q.sentence));
      let selected: ConfusableDrillItem[] = [];

      if (unseenPool.length >= 5) {
        selected = fisherYatesShuffle(unseenPool).slice(0, 5);
      } else {
        const seenPool = pool.filter((q) => seenDrillSentencesRef.current.has(q.sentence));
        seenDrillSentencesRef.current.clear();
        selected = [
          ...fisherYatesShuffle(unseenPool),
          ...fisherYatesShuffle(seenPool).slice(0, Math.max(0, 5 - unseenPool.length)),
        ];
      }

      selected.forEach((q) => seenDrillSentencesRef.current.add(q.sentence));
      setDrillQuestions(selected);
      setDrillAnswers({});
      setDrillSubmitted(false);
    },
    [allConfusableGroups, confusableFilter]
  );

  useEffect(() => {
    if (tab === 'confusable' && confusableSubTab === 'quiz' && drillQuestions.length === 0) {
      startConfusableDrill();
    }
  }, [tab, confusableSubTab, drillQuestions.length, startConfusableDrill]);

  const handleSaveConfusableItems = (
    itemsToSave: {
      word: string;
      pos?: string;
      meaning_zh: string;
      example_en?: string;
      example_zh?: string;
    }[]
  ) => {
    const updatedDeck = { ...deck };
    const wordsToEnrich: string[] = [];
    let addedCount = 0;

    itemsToSave.forEach((item) => {
      const cleanWord = item.word.trim();
      const key = cleanWord.toLowerCase();
      if (updatedDeck[key]) return;

      updatedDeck[key] = {
        entry: cacheRef.current[key] || {
          word: cleanWord,
          lemma: cleanWord,
          corrected_from: null,
          definitions: [{ pos: item.pos || 'v.', meaning_zh: item.meaning_zh }],
          examples: item.example_en
            ? [{ en: item.example_en, zh: item.example_zh || '' }]
            : [],
        },
        fsrsCard: createEmptyCard(new Date()),
      };
      addedCount++;
      if (!cacheRef.current[key]) wordsToEnrich.push(cleanWord);
    });

    if (addedCount === 0) {
      triggerToast('這些單字都已經在單字本裡了！');
      return;
    }

    setDeck(updatedDeck);
    safeSetStorage(DECK_KEY, JSON.stringify(updatedDeck));
    triggerToast(`已收錄 ${addedCount} 個易混淆字彙至單字本！`);

    if (wordsToEnrich.length > 0) {
      void enrichWordsInBackground(wordsToEnrich);
    }
  };

  const handleGenerateMoreConfusable = async () => {
    setLoadingMoreConfusable(true);
    try {
      const targetCategory: ConfusableCategory =
        confusableFilter === 'all'
          ? Math.random() < 0.5
            ? 'spelling'
            : 'phrasal'
          : confusableFilter;
      const res = await fetch('/api/confusable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: targetCategory,
          excludeTitles: allConfusableGroups.map((g) => g.title),
          randomLetters: pickRandomLetters(4),
          randomAngle: pickRandomOne(RANDOM_CONFUSABLE_ANGLES),
          randomSeed: Math.floor(Math.random() * 100000),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '生成失敗');
      if (!data?.title || !Array.isArray(data.items) || data.items.length === 0) {
        throw new Error('回傳格式異常，請再試一次');
      }

      const newGroup: ConfusableGroup = {
        id: `ai-${Date.now()}`,
        category: data.category === 'phrasal' ? 'phrasal' : 'spelling',
        title: String(data.title),
        tip_zh: String(data.tip_zh || ''),
        items: data.items,
        quizzes: Array.isArray(data.quizzes) ? data.quizzes : [],
      };

      const nextExtra = [newGroup, ...extraConfusables];
      setExtraConfusables(nextExtra);
      safeSetStorage(EXTRA_CONFUSABLES_KEY, JSON.stringify(nextExtra));
      triggerToast(`已新增易混淆題組「${newGroup.title}」！`);
    } catch (err) {
      triggerToast(err instanceof Error ? err.message : '生成失敗');
    } finally {
      setLoadingMoreConfusable(false);
    }
  };

  const drillScoreSummary = useMemo(() => {
    if (!drillSubmitted || drillQuestions.length === 0) return null;
    let correct = 0;
    const missedWords: string[] = [];
    drillQuestions.forEach((q, idx) => {
      const userAns = drillAnswers[idx];
      if (userAns && userAns.toLowerCase() === q.answer.toLowerCase()) {
        correct++;
      } else {
        missedWords.push(q.answer);
      }
    });
    return {
      total: drillQuestions.length,
      correct,
      missedWords: Array.from(new Set(missedWords)),
    };
  }, [drillSubmitted, drillQuestions, drillAnswers]);

  const handleOcrFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setOcrError('');
    setOcrResult(null);
    setOcrLoading(true);

    try {
      const compressedDataUrl = await compressImageToDataUrl(file);
      setOcrPreviewUrl(compressedDataUrl);

      const res = await fetch('/api/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: compressedDataUrl }),
      });
      const data: OcrResultData & { error?: string } = await res.json();
      if (!res.ok) throw new Error(data.error || '圖片辨識失敗');

      const words = Array.isArray(data.extracted_words) ? data.extracted_words : [];
      if (words.length === 0) {
        throw new Error('圖片中未偵測到明顯的英文單字，請嘗試拍得更清晰一點。');
      }

      setOcrResult({
        summary_zh: data.summary_zh || '已完成圖片單字萃取',
        extracted_words: words,
      });

      const initialSelection: Record<string, boolean> = {};
      words.forEach((item) => {
        const key = item.word.trim().toLowerCase();
        if (key && !deck[key]) initialSelection[key] = true;
      });
      setOcrSelectedKeys(initialSelection);
    } catch (err) {
      setOcrError(err instanceof Error ? err.message : '辨識失敗');
    } finally {
      setOcrLoading(false);
    }
  };

  const handleBatchAddOcrWords = () => {
    if (!ocrResult) return;
    const chosenItems = ocrResult.extracted_words.filter(
      (item) => ocrSelectedKeys[item.word.trim().toLowerCase()]
    );
    if (chosenItems.length === 0) {
      triggerToast('請至少勾選 1 個單字');
      return;
    }

    const updatedDeck = { ...deck };
    const newlyAddedWords: string[] = [];

    chosenItems.forEach((item) => {
      const cleanWord = item.word.trim();
      const key = cleanWord.toLowerCase();
      if (updatedDeck[key]) return;

      const cachedFull = cacheRef.current[key];
      updatedDeck[key] = {
        entry: cachedFull || {
          word: cleanWord,
          lemma: cleanWord,
          corrected_from: null,
          definitions: [{ pos: item.pos || 'n.', meaning_zh: item.context_meaning_zh }],
          examples: item.example_from_text
            ? [{ en: item.example_from_text, zh: '（擷取自考卷／文章原句）' }]
            : [],
        },
        fsrsCard: createEmptyCard(new Date()),
      };
      newlyAddedWords.push(cleanWord);
    });

    setDeck(updatedDeck);
    safeSetStorage(DECK_KEY, JSON.stringify(updatedDeck));
    setOcrSelectedKeys({});
    triggerToast(`已成功將 ${newlyAddedWords.length} 個單字批量加入單字本！`);

    if (newlyAddedWords.length > 0) {
      void enrichWordsInBackground(newlyAddedWords);
    }
  };

  const toggleDeckWord = (entry: WordEntry) => {
    const key = entry.word.toLowerCase();
    if (deck[key]) {
      const updated = { ...deck };
      delete updated[key];
      setDeck(updated);
      safeSetStorage(DECK_KEY, JSON.stringify(updated));
      triggerToast(`已從單字本移除「${entry.word}」`);
    } else {
      const updated: Record<string, FlashcardItem> = {
        ...deck,
        [key]: { entry, fsrsCard: createEmptyCard(new Date()) },
      };
      setDeck(updated);
      safeSetStorage(DECK_KEY, JSON.stringify(updated));
      triggerToast(`已收藏「${entry.word}」至單字本`);
    }
  };

  const pickWeakWordsFromDeck = useCallback(() => {
    const items = Object.values(deck);
    if (items.length === 0) return history.slice(0, 6);
    const sorted = [...items].sort((a, b) => {
      const scoreA =
        (a.fsrsCard.lapses || 0) * 10 +
        (a.fsrsCard.state === 1 || a.fsrsCard.state === 3 ? 6 : 0) +
        (a.fsrsCard.state === 0 ? 3 : 0);
      const scoreB =
        (b.fsrsCard.lapses || 0) * 10 +
        (b.fsrsCard.state === 1 || b.fsrsCard.state === 3 ? 6 : 0) +
        (b.fsrsCard.state === 0 ? 3 : 0);
      return scoreB - scoreA;
    });
    return sorted.slice(0, 6).map((item) => item.entry.word);
  }, [deck, history]);

  useEffect(() => {
    if (tab === 'story' && selectedStoryWords.length === 0) {
      const autoPicked = pickWeakWordsFromDeck();
      if (autoPicked.length > 0) setSelectedStoryWords(autoPicked);
    }
  }, [tab, selectedStoryWords.length, pickWeakWordsFromDeck]);

  const handleGenerateStory = async () => {
    if (selectedStoryWords.length === 0) {
      setStoryError('請先選擇至少 1 個單字');
      return;
    }

    setStoryLoading(true);
    setStoryError('');
    window.speechSynthesis?.cancel();
    setIsSpeakingStory(false);

    try {
      const payloadWords = selectedStoryWords.map((w) => {
        const key = w.toLowerCase();
        const entry = deck[key]?.entry || cacheRef.current[key];
        return {
          word: entry?.word || w,
          meaning_zh: entry?.definitions?.[0]?.meaning_zh || '',
        };
      });

      const res = await fetch('/api/story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ words: payloadWords, topic: storyTopic }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '短文生成失敗');

      const newStory: GeneratedStory = {
        id: String(Date.now()),
        createdAt: new Date().toLocaleDateString('zh-TW'),
        targetWords: selectedStoryWords,
        ...data,
      };

      setCurrentStory(newStory);
      setUserClozeAnswers({});
      setClozeSubmitted(false);
      setActiveBlankIdx(1);
      setStoryViewMode('cloze');
      setShowStoryTranslation(false);

      const updatedStories = [newStory, ...savedStories].slice(0, 6);
      setSavedStories(updatedStories);
      safeSetStorage(STORIES_KEY, JSON.stringify(updatedStories));
    } catch (err) {
      setStoryError(err instanceof Error ? err.message : '生成短文失敗');
    } finally {
      setStoryLoading(false);
    }
  };

  const scheduleMissedWordsNow = (missedBaseWords: string[]) => {
    const updatedDeck = { ...deck };
    const wordsToEnrich: string[] = [];
    let count = 0;

    missedBaseWords.forEach((raw) => {
      const cleanWord = raw.trim();
      const key = cleanWord.toLowerCase();
      if (!key) return;

      if (updatedDeck[key]) {
        updatedDeck[key] = {
          ...updatedDeck[key],
          fsrsCard: { ...updatedDeck[key].fsrsCard, due: new Date() },
        };
        count++;
      } else {
        const cachedFull = cacheRef.current[key];
        updatedDeck[key] = {
          entry: cachedFull || {
            word: cleanWord,
            lemma: cleanWord,
            corrected_from: null,
            definitions: [{ pos: '', meaning_zh: '（AI 克漏字錯題）' }],
          },
          fsrsCard: createEmptyCard(new Date()),
        };
        if (!cachedFull) wordsToEnrich.push(cleanWord);
        count++;
      }
    });

    if (count > 0) {
      setDeck(updatedDeck);
      safeSetStorage(DECK_KEY, JSON.stringify(updatedDeck));
      triggerToast(`已將 ${count} 個錯題單字排入「背單字」立即複習`);
      if (wordsToEnrich.length > 0) void enrichWordsInBackground(wordsToEnrich);
    }
  };

  // ==================== FSRS 背單字 ====================
  const dueCards = useMemo(() => {
    if (nowTick === 0) return [];
    return Object.values(deck)
      .filter((item) => new Date(item.fsrsCard.due).getTime() <= nowTick)
      .sort((a, b) => new Date(a.fsrsCard.due).getTime() - new Date(b.fsrsCard.due).getTime());
  }, [deck, nowTick]);

  const deckStats = useMemo(() => {
    const items = Object.values(deck);
    const mastered = items.filter((i) => i.fsrsCard.state === 2).length;
    return { total: items.length, due: dueCards.length, mastered };
  }, [deck, dueCards.length]);

  const activeReview = dueCards[0];

  const resetCardInteractionState = useCallback(() => {
    setFlipped(false);
    setShowHint(false);
    setSpellingInput('');
    setSpellingResult('idle');
    setShowLetterClue(false);
  }, []);

  useEffect(() => {
    if (tab === 'review' && reviewMode === 'spelling' && !flipped && activeReview) {
      setTimeout(() => spellingInputRef.current?.focus(), 80);
    }
  }, [tab, reviewMode, flipped, activeReview]);

  const nextIntervals = useMemo(() => {
    if (!activeReview || nowTick === 0) return null;
    const now = new Date(nowTick);
    const log = scheduler.repeat(activeReview.fsrsCard, now);
    return {
      [Rating.Again]: formatInterval(log[Rating.Again].card.due, now),
      [Rating.Hard]: formatInterval(log[Rating.Hard].card.due, now),
      [Rating.Good]: formatInterval(log[Rating.Good].card.due, now),
      [Rating.Easy]: formatInterval(log[Rating.Easy].card.due, now),
    };
  }, [activeReview, nowTick]);

  const handleGrade = useCallback(
    (grade: Grade) => {
      if (!activeReview) return;
      const now = new Date();
      const recordLog = scheduler.repeat(activeReview.fsrsCard, now);
      const nextCard = recordLog[grade].card;

      const key = activeReview.entry.word.toLowerCase();
      const updatedDeck: Record<string, FlashcardItem> = {
        ...deck,
        [key]: { ...activeReview, fsrsCard: nextCard },
      };
      setDeck(updatedDeck);
      safeSetStorage(DECK_KEY, JSON.stringify(updatedDeck));
      setNowTick(Date.now());
      resetCardInteractionState();
      setSessionReviewed((c) => c + 1);
    },
    [activeReview, deck, resetCardInteractionState]
  );

  const maskedExample = useMemo(() => {
    if (!activeReview) return null;
    const ex = getExamples(activeReview.entry)[0];
    if (!ex) return null;
    const base = activeReview.entry.word.trim();
    const words = base.split(/\s+/);
    let regex: RegExp;

    if (words.length > 1) {
      const firstStem = words[0].length > 3 ? words[0].slice(0, -1) : words[0];
      const escapedFirst = firstStem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const escapedRest = words
        .slice(1)
        .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('\\s+');
      regex = new RegExp(`\\b${escapedFirst}[a-zA-Z]*\\s+${escapedRest}\\b`, 'gi');
    } else {
      const stem = base.length > 4 ? base.slice(0, -1) : base;
      const escapedStem = stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      regex = new RegExp(`\\b${escapedStem}[a-zA-Z]*\\b`, 'gi');
    }

    const matches = ex.en.match(regex);
    const inSentenceForm = matches?.[0] || base;
    return { masked: ex.en.replace(regex, '________'), zh: ex.zh, inSentenceForm };
  }, [activeReview]);

  const letterClueText = useMemo(() => {
    if (!activeReview) return '';
    const target = (maskedExample?.inSentenceForm || activeReview.entry.word).trim();
    if (target.length <= 2) return `${target[0]} _ (${target.length} 個字母)`;
    const middle = Array(target.length - 2).fill('_').join(' ');
    return `${target[0]} ${middle} ${target[target.length - 1]}（共 ${target.length} 個字母）`;
  }, [activeReview, maskedExample]);

  const handleCheckSpelling = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReview || !spellingInput.trim()) return;

    const userAns = spellingInput.trim().toLowerCase();
    const candidates = [
      activeReview.entry.word.trim().toLowerCase(),
      activeReview.entry.lemma?.trim().toLowerCase(),
      maskedExample?.inSentenceForm.trim().toLowerCase(),
    ].filter((v): v is string => Boolean(v));

    setSpellingResult(new Set(candidates).has(userAns) ? 'correct' : 'wrong');
    setFlipped(true);
    speak(activeReview.entry.word);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (tab !== 'review' || !activeReview) return;

      if (e.code === 'Space' && reviewMode === 'flip' && !flipped) {
        e.preventDefault();
        setFlipped(true);
      } else if (e.key.toLowerCase() === 's') {
        speak(activeReview.entry.word);
      } else if (flipped) {
        if (e.key === '1') handleGrade(Rating.Again);
        if (e.key === '2') handleGrade(Rating.Hard);
        if (e.key === '3') handleGrade(Rating.Good);
        if (e.key === '4') handleGrade(Rating.Easy);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [tab, activeReview, reviewMode, flipped, handleGrade, speak]);

  // ==================== 單字本與通勤語音連播 ====================
  const filteredDeckList = useMemo(() => {
    return Object.values(deck)
      .filter((item) => {
        const matchesSearch =
          !deckSearch.trim() ||
          item.entry.word.toLowerCase().includes(deckSearch.toLowerCase()) ||
          item.entry.definitions.some((d) => d.meaning_zh.includes(deckSearch.trim()));
        if (!matchesSearch) return false;
        if (deckFilter === 'new') return item.fsrsCard.state === 0;
        if (deckFilter === 'learning') return item.fsrsCard.state === 1 || item.fsrsCard.state === 3;
        if (deckFilter === 'review') return item.fsrsCard.state === 2;
        return true;
      })
      .sort((a, b) => a.entry.word.localeCompare(b.entry.word));
  }, [deck, deckFilter, deckSearch]);

  useEffect(() => {
    if (filteredDeckList.length > 0 && commuteIndex >= filteredDeckList.length) {
      setCommuteIndex(0);
    }
  }, [filteredDeckList.length, commuteIndex]);

  const totalDeckCount = Object.keys(deck).length;

  const playCommuteWordAt = useCallback(
    (index: number) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        triggerToast('目前瀏覽器不支援語音合成功能');
        stopCommutePlayer();
        return;
      }
      if (filteredDeckList.length === 0) {
        stopCommutePlayer();
        return;
      }

      const safeIndex =
        ((index % filteredDeckList.length) + filteredDeckList.length) % filteredDeckList.length;
      const entry = filteredDeckList[safeIndex].entry;

      setCommuteIndex(safeIndex);
      window.speechSynthesis.cancel();
      window.speechSynthesis.resume();
      if (commuteTimerRef.current) clearTimeout(commuteTimerRef.current);

      const segments: { text: string; lang: string; label: string; rateMultiplier?: number }[] = [
        { text: entry.word, lang: 'en-US', label: '英文發音' },
      ];

      if (commuteSpellLetters && /^[a-zA-Z\s-]+$/.test(entry.word) && entry.word.length <= 18) {
        const spelled = entry.word
          .split('')
          .map((ch) => (ch === ' ' ? 'space' : ch === '-' ? 'hyphen' : ch))
          .join(', ');
        segments.push({ text: spelled, lang: 'en-US', label: '拼讀字母', rateMultiplier: 0.9 });
      }

      const zhSummary = entry.definitions
        ?.slice(0, 2)
        .map((d) => `${formatPosForSpeech(d.pos)}，${d.meaning_zh}`)
        .join('；');
      if (zhSummary) segments.push({ text: zhSummary, lang: 'zh-TW', label: '中文釋義' });

      const firstEx = getExamples(entry)[0];
      if (commuteReadExample && firstEx) {
        segments.push({ text: firstEx.en, lang: 'en-US', label: '學測例句' });
        if (firstEx.zh && firstEx.zh !== '（擷取自考卷／文章原句）') {
          segments.push({ text: firstEx.zh, lang: 'zh-TW', label: '例句翻譯' });
        }
      }

      let segIdx = 0;
      const speakNextSegment = () => {
        if (!commutePlayingRef.current) return;
        if (segIdx >= segments.length) {
          setCommuteStageLabel('準備下一字...');
          commuteTimerRef.current = setTimeout(() => {
            if (commutePlayingRef.current) playCommuteWordAt(safeIndex + 1);
          }, 950);
          return;
        }
        const seg = segments[segIdx];
        setCommuteStageLabel(seg.label);
        const utterance = new SpeechSynthesisUtterance(seg.text);
        utterance.lang = seg.lang;
        utterance.rate = Math.min(1.4, Math.max(0.7, commuteRate * (seg.rateMultiplier || 1)));
        activeUtteranceRef.current = utterance;
        utterance.onend = () => {
          if (!commutePlayingRef.current) return;
          segIdx += 1;
          commuteTimerRef.current = setTimeout(speakNextSegment, 420);
        };
        utterance.onerror = () => {
          if (!commutePlayingRef.current) return;
          segIdx += 1;
          commuteTimerRef.current = setTimeout(speakNextSegment, 420);
        };
        window.speechSynthesis.speak(utterance);
      };

      speakNextSegment();
    },
    [filteredDeckList, commuteSpellLetters, commuteReadExample, commuteRate, stopCommutePlayer, triggerToast]
  );

  const toggleCommutePlay = () => {
    if (isCommutePlaying) {
      stopCommutePlayer();
    } else {
      if (filteredDeckList.length === 0) {
        triggerToast('目前清單沒有可播放的單字');
        return;
      }
      commutePlayingRef.current = true;
      setIsCommutePlaying(true);
      playCommuteWordAt(commuteIndex);
    }
  };

  const stepCommuteWord = (delta: number) => {
    if (filteredDeckList.length === 0) return;
    const nextIdx =
      (((commuteIndex + delta) % filteredDeckList.length) + filteredDeckList.length) %
      filteredDeckList.length;
    setCommuteIndex(nextIdx);
    if (isCommutePlaying) {
      commutePlayingRef.current = true;
      playCommuteWordAt(nextIdx);
    }
  };

  const activeCommuteItem =
    filteredDeckList.length > 0 ? filteredDeckList[commuteIndex % filteredDeckList.length] : null;

  const renderStoryPassage = (story: GeneratedStory) => {
    const parts = story.passage_with_markers.split(/(\{\{.*?\}\})/g);
    let blankCounter = 0;

    return parts.map((part, idx) => {
      const match = part.match(/^\{\{(.*?)\}\}$/);
      if (!match) return <span key={idx}>{part}</span>;

      blankCounter += 1;
      const currentBlankNumber = blankCounter;
      const wordInText = match[1];
      const clozeMeta =
        story.cloze_items?.find((c) => c.index === currentBlankNumber) ||
        story.cloze_items?.[currentBlankNumber - 1];
      const baseWord = clozeMeta?.base_word || wordInText;

      if (storyViewMode === 'read') {
        return (
          <button
            key={idx}
            type="button"
            onMouseEnter={() => prefetchWord(baseWord)}
            onClick={() => void executeLookup(baseWord)}
            title={`點擊查看「${baseWord}」詳解`}
            className="mx-0.5 px-2 py-0.5 rounded-lg bg-sky-100/90 text-sky-800 font-semibold border-b-2 border-sky-400 hover:bg-sky-200 transition cursor-pointer"
          >
            {wordInText}
          </button>
        );
      }

      const selectedAns = userClozeAnswers[currentBlankNumber];
      const isCorrect =
        clozeSubmitted && selectedAns?.toLowerCase() === clozeMeta?.answer.toLowerCase();
      const isWrong = clozeSubmitted && !isCorrect;
      const isSelectedBlank = activeBlankIdx === currentBlankNumber && !clozeSubmitted;

      let pillStyle = 'bg-sky-50 text-sky-700 border-sky-300 hover:bg-sky-100';
      if (isSelectedBlank) {
        pillStyle = 'bg-sky-600 text-white border-sky-600 shadow-xs ring-2 ring-sky-300';
      } else if (isCorrect) {
        pillStyle = 'bg-teal-50 text-teal-800 border-teal-400 font-bold';
      } else if (isWrong) {
        pillStyle = 'bg-rose-50 text-rose-700 border-rose-400 font-bold';
      } else if (selectedAns) {
        pillStyle = 'bg-blue-100/80 text-blue-900 border-blue-400 font-semibold';
      }

      return (
        <button
          key={idx}
          type="button"
          onClick={() => setActiveBlankIdx(currentBlankNumber)}
          className={`mx-1 px-2.5 py-0.5 rounded-lg border text-sm font-medium inline-flex items-center gap-1 transition ${pillStyle}`}
        >
          <span className="text-xs opacity-75">({currentBlankNumber})</span>
          <span>
            {clozeSubmitted
              ? isCorrect
                ? clozeMeta?.answer
                : `${selectedAns || '未作答'} → ${clozeMeta?.answer}`
              : selectedAns || '______'}
          </span>
        </button>
      );
    });
  };

  const clozeScoreSummary = useMemo(() => {
    if (!currentStory || !clozeSubmitted) return null;
    const total = currentStory.cloze_items.length;
    let correctCount = 0;
    const missedWords: string[] = [];
    currentStory.cloze_items.forEach((item) => {
      const userAns = userClozeAnswers[item.index];
      if (userAns && userAns.toLowerCase() === item.answer.toLowerCase()) {
        correctCount++;
      } else {
        missedWords.push(item.base_word || item.answer);
      }
    });
    return { total, correctCount, missedWords: Array.from(new Set(missedWords)) };
  }, [currentStory, clozeSubmitted, userClozeAnswers]);

  const selectedOcrCount = Object.values(ocrSelectedKeys).filter(Boolean).length;

  const navItems: NavItem[] = [
    { id: 'dict', label: '查字典', icon: BookOpen },
    { id: 'vocab7000', label: '7000字', icon: Award },
    { id: 'confusable', label: '易混淆', icon: Scale },
    { id: 'review', label: '背單字', icon: Brain, badge: dueCards.length },
    { id: 'story', label: 'AI短文', icon: FileText },
    { id: 'deck', label: '單字本', icon: Library, count: totalDeckCount },
  ];

  return (
    <main className="relative min-h-screen bg-[#F4F7FB] text-slate-800 pb-28 sm:pb-16 selection:bg-sky-200 selection:text-sky-950">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,_rgba(56,189,248,0.14),_transparent_70%)] z-0"
      />

      <header className="bg-white/80 backdrop-blur-xl border-b border-slate-200/75 sticky top-0 z-20 shadow-[0_2px_18px_rgba(15,23,42,0.03)]">
        <div className="max-w-3xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2">
          <div
            onClick={() => {
              stopCommutePlayer();
              setTab('dict');
            }}
            className="flex items-center gap-2.5 cursor-pointer select-none group shrink-0"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-sm shadow-sky-600/25 group-hover:scale-105 transition-transform">
              <GraduationCap className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            </div>
            <div>
              <h1 className="font-extrabold text-sm text-slate-900 tracking-tight leading-none">
                學測 AI 辭典
              </h1>
              <p className="text-[10px] text-sky-600/90 mt-0.5 font-semibold tracking-wide">
                GSAT Smart Learning
              </p>
            </div>
          </div>

          <nav className="hidden sm:flex bg-slate-100/90 p-1 rounded-2xl border border-slate-200/70">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.id !== 'deck') stopCommutePlayer();
                    setTab(item.id);
                    if (item.id === 'review') resetCardInteractionState();
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 ${
                    active
                      ? 'bg-white text-sky-700 shadow-xs ring-1 ring-slate-200/60'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {item.label}
                  {(item.badge ?? 0) > 0 && (
                    <span className="px-1.5 py-0.2 text-[10px] font-bold rounded-full bg-rose-500 text-white tabular-nums">
                      {item.badge}
                    </span>
                  )}
                  {(item.count ?? 0) > 0 && (
                    <span className="text-[10px] text-slate-400 font-medium hidden md:inline tabular-nums">
                      ({item.count})
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            {dueCards.length > 0 && tab !== 'review' && (
              <button
                type="button"
                onClick={() => {
                  stopCommutePlayer();
                  setTab('review');
                  resetCardInteractionState();
                }}
                className="sm:hidden px-2.5 py-1 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-[11px] font-bold inline-flex items-center gap-1"
              >
                <Brain className="w-3 h-3" /> 待複習 {dueCards.length}
              </button>
            )}

            {!isStandalone && (
              <button
                type="button"
                onClick={handleInstallClick}
                title="安裝到手機主畫面"
                className="p-2 rounded-xl bg-white border border-slate-200/90 text-sky-700 hover:bg-sky-50 text-xs font-medium flex items-center gap-1 shadow-2xs transition"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {enrichingProgress && (
        <div className="relative z-10 bg-gradient-to-r from-sky-600 to-blue-600 text-white text-xs py-1.5 px-4 text-center flex items-center justify-center gap-2 shadow-xs">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>
            正在背景高速並發補齊完整高中辭典詳解（{enrichingProgress.done}/{enrichingProgress.total}）...
          </span>
        </div>
      )}

      <div className="relative z-10 max-w-2xl mx-auto px-4 pt-5 sm:pt-6">
        {/* ==================== 分頁一：查字典 ==================== */}
        {tab === 'dict' && (
          <>
            <form onSubmit={handleSearchSubmit} className="flex gap-2 mb-4">
              <div className="relative flex-1 group">
                <Search className="w-5 h-5 text-sky-400 group-focus-within:text-sky-600 transition-colors absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="輸入單字或片語，或點擊右側相機拍考卷..."
                  className="w-full pl-11 pr-9 py-3 bg-white border border-slate-200/90 rounded-2xl shadow-[0_6px_24px_-6px_rgba(14,116,144,0.08)] focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-500 transition text-slate-800 placeholder:text-slate-400"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-3 top-3.5 text-slate-400 hover:text-sky-600 p-0.5 rounded-full hover:bg-sky-50"
                    title="清除輸入"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <input
                ref={ocrFileInputRef}
                type="file"
                accept="image/*"
                onChange={handleOcrFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => ocrFileInputRef.current?.click()}
                disabled={ocrLoading}
                title="拍下考卷或英文文章，批量抓取核心單字"
                className="px-3.5 py-3 bg-white border border-slate-200/90 text-sky-700 hover:bg-sky-50 hover:border-sky-300 font-medium rounded-2xl shadow-[0_6px_24px_-6px_rgba(14,116,144,0.08)] transition shrink-0 flex items-center gap-1.5 active:scale-[0.98]"
              >
                {ocrLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin text-sky-600" />
                ) : (
                  <Camera className="w-5 h-5 text-sky-600" />
                )}
                <span className="hidden sm:inline text-sm">拍照抓字</span>
              </button>

              <button
                type="submit"
                disabled={loading || !query.trim()}
                className="px-5 py-3 bg-gradient-to-r from-sky-500 to-blue-600 text-white font-semibold rounded-2xl hover:opacity-95 disabled:opacity-40 shadow-sm shadow-sky-600/25 transition shrink-0 active:scale-[0.98]"
              >
                查詢
              </button>
            </form>

            {history.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-4 mb-1">
                <span className="text-xs text-slate-400 shrink-0 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-sky-500" /> 最近：
                </span>
                {history.map((wordItem) => (
                  <button
                    key={wordItem}
                    onMouseEnter={() => prefetchWord(wordItem)}
                    onClick={() => void executeLookup(wordItem)}
                    className={`px-3 py-1 rounded-full text-xs border transition shrink-0 ${
                      currentEntry?.word.toLowerCase() === wordItem
                        ? 'bg-sky-600 border-sky-600 text-white font-semibold shadow-2xs'
                        : 'bg-white border-slate-200/80 text-slate-600 hover:border-sky-400 hover:text-sky-700'
                    }`}
                  >
                    {wordItem}
                  </button>
                ))}
              </div>
            )}

            {ocrError && (
              <div className="p-4 mb-4 bg-rose-50 text-rose-700 rounded-2xl border border-rose-200 text-sm flex items-center justify-between gap-2">
                <span>{ocrError}</span>
                <button type="button" onClick={() => setOcrError('')} className="text-rose-500">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {ocrLoading && (
              <div className="mb-6 bg-white rounded-3xl border border-sky-200 shadow-[0_8px_30px_rgba(14,116,144,0.06)] p-6 text-center space-y-3">
                <Loader2 className="w-8 h-8 text-sky-600 animate-spin mx-auto" />
                <p className="text-sm font-bold text-slate-800">正在掃描圖片並萃取出學測核心單字...</p>
                <p className="text-xs text-slate-400">AI 正在分析上下文語意與 Level 3–6 字彙分級</p>
              </div>
            )}

            {!ocrLoading && ocrResult && (
              <section className="mb-6 bg-white rounded-3xl border border-sky-200/90 shadow-[0_8px_30px_rgba(14,116,144,0.06)] overflow-hidden animate-fade-up">
                <div className="p-5 sm:p-6 bg-gradient-to-r from-sky-50 to-blue-50/60 border-b border-sky-100 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    {ocrPreviewUrl && (
                      <img
                        src={ocrPreviewUrl}
                        alt="掃描圖片縮圖"
                        className="w-14 h-14 rounded-xl object-cover border border-sky-200 shrink-0 bg-white"
                      />
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-sky-600 text-white text-[11px] font-bold">
                          拍照 OCR 萃取
                        </span>
                        <span className="text-xs text-slate-500">
                          共抓出 {ocrResult.extracted_words.length} 個核心單字
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-800 mt-1.5">{ocrResult.summary_zh}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOcrResult(null);
                      setOcrPreviewUrl(null);
                    }}
                    className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-white/80 shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      已勾選 <strong className="text-sky-700">{selectedOcrCount}</strong> 個單字準備加入單字本
                    </span>
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          const all: Record<string, boolean> = {};
                          ocrResult.extracted_words.forEach((item) => {
                            const k = item.word.trim().toLowerCase();
                            if (!deck[k]) all[k] = true;
                          });
                          setOcrSelectedKeys(all);
                        }}
                        className="text-sky-600 hover:underline font-medium"
                      >
                        全選新單字
                      </button>
                      <button
                        type="button"
                        onClick={() => setOcrSelectedKeys({})}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        清除勾選
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                    {ocrResult.extracted_words.map((item, idx) => {
                      const key = item.word.trim().toLowerCase();
                      const alreadyInDeck = Boolean(deck[key]);
                      const isChecked = Boolean(ocrSelectedKeys[key]);

                      return (
                        <div
                          key={`${key}-${idx}`}
                          onMouseEnter={() => prefetchWord(item.word)}
                          onClick={() => {
                            if (alreadyInDeck) return;
                            setOcrSelectedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
                          }}
                          className={`p-3.5 rounded-2xl border transition flex items-start justify-between gap-3 ${
                            alreadyInDeck
                              ? 'bg-slate-50/70 border-slate-200/70 opacity-75'
                              : isChecked
                                ? 'bg-sky-50/70 border-sky-300 cursor-pointer'
                                : 'bg-white border-sky-100 hover:border-sky-200 cursor-pointer'
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="mt-0.5 shrink-0">
                              {alreadyInDeck ? (
                                <span className="w-5 h-5 rounded-md bg-teal-100 text-teal-700 flex items-center justify-center">
                                  <Check className="w-3.5 h-3.5" />
                                </span>
                              ) : (
                                <span
                                  className={`w-5 h-5 rounded-md border flex items-center justify-center transition ${
                                    isChecked
                                      ? 'bg-sky-600 border-sky-600 text-white'
                                      : 'bg-white border-slate-300'
                                  }`}
                                >
                                  {isChecked && <Check className="w-3.5 h-3.5" />}
                                </span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-base text-slate-900">{item.word}</span>
                                {item.original_in_text &&
                                  item.original_in_text.toLowerCase() !== key && (
                                    <span className="text-xs text-slate-400">
                                      (原文: {item.original_in_text})
                                    </span>
                                  )}
                                <span className="px-1.5 py-0.5 text-[11px] font-bold bg-sky-100 text-sky-700 rounded">
                                  {item.pos}
                                </span>
                                {item.ceec_level && (
                                  <span className="px-2 py-0.5 text-[11px] font-medium bg-indigo-50 text-indigo-700 rounded-full">
                                    {item.ceec_level}
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-slate-700 mt-1">{item.context_meaning_zh}</p>
                              {item.example_from_text && (
                                <p className="text-xs text-slate-400 italic mt-1 line-clamp-2">
                                  “{item.example_from_text}”
                                </p>
                              )}
                            </div>
                          </div>

                          <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => speak(item.word)}
                              className="p-1.5 text-slate-400 hover:text-sky-600 rounded-lg hover:bg-white"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void executeLookup(item.word)}
                              className="px-2.5 py-1 text-xs font-medium text-sky-700 bg-white border border-sky-200 rounded-xl hover:bg-sky-50 inline-flex items-center gap-0.5"
                            >
                              詳解 <ArrowUpRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => ocrFileInputRef.current?.click()}
                      className="px-4 py-3 rounded-2xl bg-slate-100 text-slate-700 text-xs sm:text-sm font-medium hover:bg-slate-200 transition shrink-0"
                    >
                      重拍一張
                    </button>
                    <button
                      type="button"
                      onClick={handleBatchAddOcrWords}
                      disabled={selectedOcrCount === 0}
                      className="flex-1 py-3 bg-gradient-to-r from-sky-500 to-blue-600 text-white text-sm font-medium rounded-2xl hover:opacity-95 disabled:opacity-40 shadow-sm flex items-center justify-center gap-1.5 transition"
                    >
                      <BookmarkPlus className="w-4 h-4" /> 批量加入單字本（{selectedOcrCount} 字）
                    </button>
                  </div>
                </div>
              </section>
            )}

            {error && (
              <div className="p-4 mb-4 bg-rose-50 text-rose-700 rounded-2xl border border-rose-200 text-sm">
                {error}
              </div>
            )}

            {loading && (
              <div className="bg-white rounded-3xl shadow-[0_14px_44px_-12px_rgba(14,116,144,0.12)] border border-slate-200/80 overflow-hidden">
                <div className="h-1.5 w-full bg-gradient-to-r from-sky-400 via-blue-600 to-indigo-500" />
                <div className="p-6 sm:p-8 space-y-6">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-5">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">{query}</h2>
                        <button
                          type="button"
                          onClick={() => speak(query)}
                          className="p-2 rounded-full bg-sky-100 text-sky-700 hover:bg-sky-200 transition"
                        >
                          <Volume2 className="w-5 h-5" />
                        </button>
                      </div>
                      <p className="text-xs text-sky-600 flex items-center gap-1.5 font-medium">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        第一軌極速載入基本資訊與字族中，進階文法將同步無縫補齊...
                      </p>
                    </div>
                  </div>
                  <div className="space-y-3 animate-pulse">
                    <div className="h-4 w-28 bg-sky-100 rounded" />
                    <div className="h-5 w-3/4 bg-slate-200 rounded" />
                    <div className="h-5 w-2/3 bg-slate-100 rounded" />
                  </div>
                  <div className="grid grid-cols-2 gap-3 animate-pulse">
                    <div className="h-20 bg-sky-50/70 rounded-2xl" />
                    <div className="h-20 bg-sky-50/70 rounded-2xl" />
                  </div>
                </div>
              </div>
            )}

            {!loading && currentEntry && (
              <WordDetailCard
                key={currentEntry.word}
                entry={currentEntry}
                isInDeck={Boolean(deck[currentEntry.word.toLowerCase()])}
                detailsLoading={detailsLoading}
                detailsError={detailsError}
                expanding={expandingEntry}
                onToggleDeck={toggleDeckWord}
                onLookup={(w, f) => void executeLookup(w, f)}
                onRetryDetails={(entry) =>
                  void runDetailsStage(entry.word, entry, activeLookupIdRef.current, true)
                }
                onExpandMore={(entry) => void handleExpandEntry(entry)}
                onPrefetch={prefetchWord}
                onSpeak={speak}
              />
            )}

            {!loading && !currentEntry && !error && !ocrResult && !ocrLoading && (
              <div className="space-y-4 animate-fade-up">
                {deckStats.total > 0 && (
                  <div className="grid grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setTab('deck')}
                      className="bg-white rounded-2xl border border-slate-200/80 p-3.5 text-left hover:border-sky-300 hover:shadow-sm transition relative overflow-hidden"
                    >
                      <div className="h-1 inset-x-0 top-0 absolute bg-gradient-to-r from-sky-400 to-blue-500" />
                      <p className="text-[11px] text-slate-400 font-semibold mt-0.5">單字本收錄</p>
                      <p className="text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
                        {deckStats.total}{' '}
                        <span className="text-xs font-medium text-slate-400">字</span>
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTab('review');
                        resetCardInteractionState();
                      }}
                      className="bg-white rounded-2xl border border-slate-200/80 p-3.5 text-left hover:border-rose-300 hover:shadow-sm transition relative overflow-hidden"
                    >
                      <div
                        className={`h-1 inset-x-0 top-0 absolute bg-gradient-to-r ${
                          deckStats.due > 0
                            ? 'from-rose-400 to-orange-500'
                            : 'from-teal-400 to-emerald-500'
                        }`}
                      />
                      <p className="text-[11px] text-slate-400 font-semibold mt-0.5">今日待複習</p>
                      <p
                        className={`text-xl font-extrabold mt-1 tabular-nums ${
                          deckStats.due > 0 ? 'text-rose-600' : 'text-teal-600'
                        }`}
                      >
                        {deckStats.due}{' '}
                        <span className="text-xs font-medium text-slate-400">字</span>
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTab('deck')}
                      className="bg-white rounded-2xl border border-slate-200/80 p-3.5 text-left hover:border-indigo-300 hover:shadow-sm transition relative overflow-hidden"
                    >
                      <div className="h-1 inset-x-0 top-0 absolute bg-gradient-to-r from-indigo-400 to-violet-500" />
                      <p className="text-[11px] text-slate-400 font-semibold mt-0.5">已熟記字彙</p>
                      <p className="text-xl font-extrabold text-indigo-700 mt-1 tabular-nums">
                        {deckStats.mastered}{' '}
                        <span className="text-xs font-medium text-slate-400">字</span>
                      </p>
                    </button>
                  </div>
                )}

                <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_12px_40px_-14px_rgba(14,116,144,0.1)] p-8 sm:p-10 text-center space-y-5">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white flex items-center justify-center mx-auto shadow-md shadow-sky-500/20">
                    <Sparkles className="w-7 h-7" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-slate-900 font-extrabold text-lg tracking-tight">
                      輸入單字查詢，或拍下考卷批量抓字
                    </p>
                    <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
                      雙軌極速載入：1.5 秒秒顯音標字族，並自動補齊介系詞對照、片語拆合規則、Level 3–6 同反義字與學測測驗
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    {['agree', 'adapt', 'alleviate', 'turn down', 'put off', 'take for granted'].map(
                      (sample) => (
                        <button
                          key={sample}
                          onMouseEnter={() => prefetchWord(sample)}
                          onClick={() => void executeLookup(sample)}
                          className="px-3.5 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 border border-sky-200/70 text-sky-700 text-xs font-semibold transition active:scale-95"
                        >
                          {sample}
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* ==================== 分頁二：7000 單字 ==================== */}
        {tab === 'vocab7000' && (
          <div className="space-y-4 animate-fade-up">
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {CEEC_LEVEL_GROUPS.map((group) => {
                const isSelected = selectedLevelGroup === group.id;
                const groupItems = all7000Words.filter((w) => w.levelGroup === group.id);
                const collectedInGroup = groupItems.filter((w) =>
                  Boolean(deck[w.word.toLowerCase()])
                ).length;

                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => setSelectedLevelGroup(group.id)}
                    className={`px-3.5 py-2.5 rounded-2xl border text-left transition shrink-0 ${
                      isSelected
                        ? 'bg-gradient-to-br from-sky-500 to-blue-600 border-sky-600 text-white shadow-sm shadow-sky-600/20'
                        : 'bg-white border-slate-200/80 text-slate-700 hover:border-sky-300'
                    }`}
                  >
                    <div className="text-xs font-bold">{group.shortLabel}</div>
                    <div className={`text-[11px] mt-0.5 tabular-nums ${isSelected ? 'text-sky-100' : 'text-slate-400'}`}>
                      已收 {collectedInGroup}/{groupItems.length}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_8px_30px_rgba(14,116,144,0.06)] p-5 sm:p-6 space-y-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg font-extrabold text-slate-900">{activeLevelMeta.label}</h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200/80 text-xs font-semibold">
                    {activeLevelMeta.targetBadge}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
                  {activeLevelMeta.description}
                </p>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="text-slate-500">
                    本級別收錄進度：
                    <strong className="text-sky-700 ml-1 tabular-nums">
                      {currentLevelStats.collected} / {currentLevelStats.total} 字
                    </strong>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setLatest7000Words([]);
                        setVocab7000ShuffleSeed(Math.random() + 0.001);
                        triggerToast('已重新隨機洗牌單字順序');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 font-semibold inline-flex items-center gap-1 transition"
                    >
                      <Shuffle className="w-3.5 h-3.5" /> 洗牌
                    </button>
                    <button
                      type="button"
                      onClick={() => setHideCollected7000((v) => !v)}
                      className={`px-2.5 py-1 rounded-lg transition ${
                        hideCollected7000
                          ? 'bg-sky-100 text-sky-800 font-semibold'
                          : 'text-slate-500 hover:bg-slate-100'
                      }`}
                    >
                      {hideCollected7000 ? '✓ 僅顯示未收錄' : '隱藏已收錄'}
                    </button>
                  </div>
                </div>

                <div className="w-full h-1.5 bg-sky-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-500 to-blue-600 transition-all duration-300"
                    style={{
                      width: `${
                        currentLevelStats.total === 0
                          ? 0
                          : Math.round((currentLevelStats.collected / currentLevelStats.total) * 100)
                      }%`,
                    }}
                  />
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleBatchAddLevelWords}
                    className="flex-1 py-2.5 px-3.5 bg-gradient-to-r from-sky-500 to-blue-600 text-white text-xs sm:text-sm font-semibold rounded-2xl hover:opacity-95 shadow-sm inline-flex items-center justify-center gap-1.5 transition"
                  >
                    <BookmarkPlus className="w-4 h-4" /> 隨機收藏 10 個未收錄單字
                  </button>

                  <button
                    type="button"
                    disabled={loadingMore7000}
                    onClick={handleGenerateMore7000Words}
                    className="py-2.5 px-4 bg-sky-50 text-sky-700 border border-sky-200/90 hover:bg-sky-100 text-xs sm:text-sm font-semibold rounded-2xl disabled:opacity-50 inline-flex items-center justify-center gap-1.5 transition shrink-0"
                  >
                    {loadingMore7000 ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> 推薦中...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" /> AI 再推薦 10 字
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {currentLevelWords.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center space-y-3">
                <p className="text-sm font-semibold text-slate-700">
                  太棒了！本級別目前列表的單字你都已經收錄進單字本了。
                </p>
                <div className="flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setHideCollected7000(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200"
                  >
                    顯示全部單字
                  </button>
                  <button
                    type="button"
                    disabled={loadingMore7000}
                    onClick={handleGenerateMore7000Words}
                    className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-medium hover:bg-sky-700"
                  >
                    請 AI 再推薦 10 字
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {currentLevelWords.map((item) => {
                  const isCollected = Boolean(deck[item.word.toLowerCase()]);
                  const isNewlyGenerated = latest7000Words.some(
                    (w) => w.toLowerCase() === item.word.toLowerCase()
                  );

                  return (
                    <div
                      key={item.word}
                      onMouseEnter={() => prefetchWord(item.word)}
                      onTouchStart={() => prefetchWord(item.word)}
                      className={`p-4 rounded-2xl border transition flex items-center justify-between gap-3 ${
                        isCollected
                          ? 'bg-teal-50/35 border-teal-200/80'
                          : isNewlyGenerated
                            ? 'bg-sky-50/40 border-sky-300 shadow-[0_2px_12px_rgba(14,116,144,0.06)]'
                            : 'bg-white border-slate-200/80 shadow-2xs hover:border-sky-300'
                      }`}
                    >
                      <div onClick={() => void executeLookup(item.word)} className="flex-1 cursor-pointer min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          {isNewlyGenerated && (
                            <span className="px-2 py-0.5 text-[10px] font-bold bg-sky-600 text-white rounded-full">
                              NEW
                            </span>
                          )}
                          <span className="font-bold text-base sm:text-lg text-slate-900 hover:text-sky-700">
                            {item.word}
                          </span>
                          <span className="px-1.5 py-0.5 text-[11px] font-bold bg-sky-100 text-sky-700 rounded">
                            {item.pos}
                          </span>
                          <span className="px-2 py-0.5 text-[11px] font-medium bg-indigo-50 text-indigo-700 rounded-full">
                            Level {item.exactLevel}
                          </span>
                          <span className="px-2 py-0.5 text-[11px] bg-amber-50 text-amber-800 rounded-full">
                            {item.tag}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 mt-1">{item.meaning_zh}</p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => speak(item.word)}
                          className="p-2 text-slate-400 hover:text-sky-600 rounded-xl hover:bg-sky-50 transition"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void executeLookup(item.word)}
                          className="px-2.5 py-1.5 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-xl inline-flex items-center gap-0.5 transition"
                        >
                          詳解 <ArrowUpRight className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggle7000Word(item)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1 transition ${
                            isCollected
                              ? 'bg-teal-100/80 text-teal-800 hover:bg-teal-200/70'
                              : 'bg-sky-600 text-white hover:bg-sky-700 shadow-2xs'
                          }`}
                        >
                          {isCollected ? (
                            <>
                              <Check className="w-3.5 h-3.5" /> 已收錄
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" /> 收錄
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================== 分頁三：易混淆字與動詞片語 ==================== */}
        {tab === 'confusable' && (
          <div className="space-y-4 animate-fade-up">
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_8px_30px_rgba(14,116,144,0.06)] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
                    <Scale className="w-5 h-5 text-sky-600" />
                    易混淆字＆動詞片語辨析特訓
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    攻克學測詞彙題與克漏字最愛考的形近字與家族片語陷阱
                  </p>
                </div>

                <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/70">
                  <button
                    type="button"
                    onClick={() => setConfusableSubTab('cards')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      confusableSubTab === 'cards' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    辨析對照卡
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfusableSubTab('quiz');
                      if (drillQuestions.length === 0) startConfusableDrill();
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      confusableSubTab === 'quiz' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    5 題快問快答
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <div className="flex gap-1.5">
                  {[
                    { id: 'all', label: '全部題組' },
                    { id: 'spelling', label: '形近易混淆字' },
                    { id: 'phrasal', label: '高頻動詞片語' },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        const nextCat = cat.id as 'all' | ConfusableCategory;
                        setConfusableFilter(nextCat);
                        if (confusableSubTab === 'quiz') startConfusableDrill(nextCat);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                        confusableFilter === cat.id
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-slate-50 text-slate-600 border-slate-200/80 hover:border-sky-300'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {confusableSubTab === 'cards' ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setConfusableShuffleSeed(Math.random() + 0.001);
                        triggerToast('已重新洗牌辨析題組順序');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-medium inline-flex items-center gap-1 transition"
                    >
                      <Shuffle className="w-3.5 h-3.5" /> 洗牌
                    </button>
                    <button
                      type="button"
                      disabled={loadingMoreConfusable}
                      onClick={handleGenerateMoreConfusable}
                      className="px-3.5 py-1.5 rounded-xl bg-sky-50 text-sky-700 border border-sky-200/90 hover:bg-sky-100 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 transition"
                    >
                      {loadingMoreConfusable ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" /> AI 出題中...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" /> AI 再出一組
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => startConfusableDrill()}
                    className="px-3.5 py-1.5 rounded-xl bg-sky-50 text-sky-700 border border-sky-200/90 hover:bg-sky-100 text-xs font-semibold inline-flex items-center gap-1.5 transition"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> 換 5 題新題目
                  </button>
                )}
              </div>
            </div>

            {confusableSubTab === 'cards' && (
              <div className="space-y-4">
                {filteredConfusableGroups.map((group) => {
                  const allInDeck = group.items.every((it) =>
                    Boolean(deck[it.word.trim().toLowerCase()])
                  );

                  return (
                    <article
                      key={group.id}
                      className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_8px_30px_rgba(14,116,144,0.05)] overflow-hidden"
                    >
                      <div className="p-5 bg-gradient-to-r from-sky-50/90 to-white border-b border-slate-100 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                group.category === 'phrasal'
                                  ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/70'
                                  : 'bg-sky-100/80 text-sky-800'
                              }`}
                            >
                              {group.category === 'phrasal' ? '動詞片語組' : '形近辨析組'}
                            </span>
                            <h3 className="text-lg font-extrabold text-slate-900 tracking-tight">
                              {group.title}
                            </h3>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleSaveConfusableItems(group.items)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1 transition ${
                              allInDeck
                                ? 'bg-teal-50 text-teal-700 border border-teal-200'
                                : 'bg-sky-600 text-white hover:bg-sky-700 shadow-2xs'
                            }`}
                          >
                            {allInDeck ? (
                              <>
                                <Check className="w-3.5 h-3.5" /> 本組已全收錄
                              </>
                            ) : (
                              <>
                                <BookmarkPlus className="w-3.5 h-3.5" /> 一鍵收錄本組
                              </>
                            )}
                          </button>
                        </div>

                        {group.tip_zh && (
                          <div className="p-3 rounded-2xl bg-amber-50/75 border border-amber-200/70 text-xs text-amber-900 leading-relaxed">
                            {group.tip_zh}
                          </div>
                        )}
                      </div>

                      <div className="p-5 space-y-3">
                        {group.items.map((item) => {
                          const isCollected = Boolean(deck[item.word.trim().toLowerCase()]);
                          return (
                            <div
                              key={item.word}
                              onMouseEnter={() => prefetchWord(item.word)}
                              className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 space-y-2"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <button
                                    type="button"
                                    onClick={() => void executeLookup(item.word)}
                                    className="font-extrabold text-base text-slate-900 hover:text-sky-700 inline-flex items-center gap-0.5"
                                  >
                                    {item.word} <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
                                  </button>
                                  <span className="px-1.5 py-0.5 text-[11px] font-bold bg-sky-600 text-white rounded">
                                    {item.pos}
                                  </span>
                                  <span className="font-semibold text-sm text-slate-800">
                                    {item.meaning_zh}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => speak(item.word)}
                                    className="p-1.5 text-slate-400 hover:text-sky-600 rounded-lg hover:bg-white"
                                  >
                                    <Volume2 className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSaveConfusableItems([item])}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition ${
                                      isCollected
                                        ? 'bg-teal-100/80 text-teal-800'
                                        : 'bg-white border border-sky-200 text-sky-700 hover:bg-sky-50'
                                    }`}
                                  >
                                    {isCollected ? (
                                      <>
                                        <Check className="w-3.5 h-3.5" /> 已收
                                      </>
                                    ) : (
                                      <>
                                        <Plus className="w-3.5 h-3.5" /> 收錄
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>

                              {item.collocation && (
                                <p className="text-xs text-sky-800 bg-sky-100/60 px-2.5 py-1 rounded-lg inline-block font-medium">
                                  常考搭配：{item.collocation}
                                </p>
                              )}

                              <div className="text-xs sm:text-sm text-slate-700 pt-0.5 space-y-0.5">
                                <p className="flex items-start justify-between gap-2">
                                  <span>{item.example_en}</span>
                                  <button
                                    type="button"
                                    onClick={() => speak(item.example_en)}
                                    className="text-slate-400 hover:text-sky-600 shrink-0 mt-0.5"
                                  >
                                    <Volume2 className="w-3.5 h-3.5" />
                                  </button>
                                </p>
                                <p className="text-xs text-slate-500">{item.example_zh}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {confusableSubTab === 'quiz' && (
              <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_8px_30px_rgba(14,116,144,0.05)] p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-sky-700">
                    學測仿真辨析測驗（共 {drillQuestions.length} 題）
                  </span>
                  {!drillSubmitted && (
                    <span className="text-xs text-slate-400">
                      已作答 {Object.keys(drillAnswers).length} / {drillQuestions.length}
                    </span>
                  )}
                </div>

                <div className="space-y-4">
                  {drillQuestions.map((q, qIdx) => {
                    const chosen = drillAnswers[qIdx];
                    const isRight =
                      drillSubmitted && chosen?.toLowerCase() === q.answer.toLowerCase();

                    return (
                      <div key={qIdx} className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-sky-700">第 {qIdx + 1} 題</span>
                          {drillSubmitted && (
                            <span
                              className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                                isRight ? 'bg-teal-100 text-teal-800' : 'bg-rose-100 text-rose-700'
                              }`}
                            >
                              {isRight ? '答對' : `正解：${q.answer}`}
                            </span>
                          )}
                        </div>
                        <p className="text-sm sm:text-base font-medium text-slate-800 leading-relaxed">
                          {q.sentence}
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          {q.options.map((opt, oIdx) => {
                            const letter = ['A', 'B', 'C', 'D'][oIdx] || '';
                            const isSelected = chosen === opt;
                            const isCorrectOpt = opt.toLowerCase() === q.answer.toLowerCase();

                            let btnClass = 'bg-white border-slate-200 text-slate-700 hover:border-sky-300';
                            if (!drillSubmitted && isSelected) {
                              btnClass = 'bg-sky-600 border-sky-600 text-white font-semibold shadow-2xs';
                            } else if (drillSubmitted) {
                              if (isCorrectOpt) btnClass = 'bg-teal-50 border-teal-400 text-teal-800 font-bold';
                              else if (isSelected && !isCorrectOpt)
                                btnClass = 'bg-rose-50 border-rose-400 text-rose-700 line-through';
                              else btnClass = 'bg-white/60 border-slate-100 text-slate-400';
                            }

                            return (
                              <button
                                key={oIdx}
                                type="button"
                                disabled={drillSubmitted}
                                onClick={() => setDrillAnswers((prev) => ({ ...prev, [qIdx]: opt }))}
                                className={`px-3 py-2 rounded-xl border text-xs sm:text-sm text-left transition ${btnClass}`}
                              >
                                <span className="opacity-65 mr-1.5">({letter})</span>
                                {opt}
                              </button>
                            );
                          })}
                        </div>

                        {drillSubmitted && (
                          <div className="p-3 rounded-xl bg-white border border-sky-100 text-xs text-slate-600 leading-relaxed space-y-1">
                            <p className="text-[11px] text-sky-600 font-semibold">考點題組：{q.groupTitle}</p>
                            <p>
                              <strong className="text-slate-800">解析：</strong>
                              {q.explanation_zh}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {!drillSubmitted ? (
                  <button
                    type="button"
                    disabled={Object.keys(drillAnswers).length === 0}
                    onClick={() => setDrillSubmitted(true)}
                    className="w-full py-3.5 bg-gradient-to-r from-sky-500 to-blue-600 text-white font-medium rounded-2xl hover:opacity-95 disabled:opacity-40 shadow-sm transition"
                  >
                    送出對答案
                  </button>
                ) : (
                  drillScoreSummary && (
                    <div className="p-4 rounded-2xl bg-sky-50/90 border border-sky-200 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-sm">
                        <p className="font-bold text-slate-900">
                          特訓成績：答對 {drillScoreSummary.correct} / {drillScoreSummary.total} 題
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {drillScoreSummary.missedWords.length === 0
                            ? '觀念非常清晰，全部答對！'
                            : `建議加強單字：${drillScoreSummary.missedWords.join(', ')}`}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {drillScoreSummary.missedWords.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              handleSaveConfusableItems(
                                drillScoreSummary.missedWords.map((w) => ({
                                  word: w,
                                  meaning_zh: '（易混淆辨析錯題）',
                                }))
                              )
                            }
                            className="px-3.5 py-2 rounded-xl bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 transition"
                          >
                            錯題一鍵收進單字本
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => startConfusableDrill()}
                          className="px-3.5 py-2 rounded-xl bg-white border border-sky-200 text-sky-700 text-xs font-medium hover:bg-sky-50 transition"
                        >
                          再練 5 題
                        </button>
                      </div>
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        )}

        {/* ==================== 分頁四：背單字 ==================== */}
        {tab === 'review' && (
          <div className="space-y-4 animate-fade-up">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-[0_4px_20px_rgba(14,116,144,0.04)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/70">
                  <button
                    onClick={() => {
                      setReviewMode('flip');
                      resetCardInteractionState();
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      reviewMode === 'flip' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" /> 經典翻卡
                  </button>
                  <button
                    onClick={() => {
                      setReviewMode('spelling');
                      resetCardInteractionState();
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      reviewMode === 'spelling' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    <Keyboard className="w-3.5 h-3.5" /> 拼寫填空
                  </button>
                </div>

                <div className="text-xs text-slate-500 font-medium tabular-nums">
                  已複習 <span className="text-sky-600 font-bold">{sessionReviewed}</span> · 剩餘{' '}
                  <span className="text-slate-900 font-bold">{dueCards.length}</span> 字
                </div>
              </div>

              <div className="w-full h-1.5 bg-sky-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-500 to-blue-600 transition-all duration-300"
                  style={{
                    width: `${
                      sessionReviewed + dueCards.length === 0
                        ? 100
                        : Math.round((sessionReviewed / (sessionReviewed + dueCards.length)) * 100)
                    }%`,
                  }}
                />
              </div>
            </div>

            {activeReview ? (
              <div className="bg-white rounded-3xl shadow-[0_14px_42px_-12px_rgba(14,116,144,0.12)] border border-slate-200/80 overflow-hidden">
                <div className="h-1.5 w-full bg-gradient-to-r from-sky-400 via-blue-600 to-indigo-500" />
                <div className="p-6 sm:p-8 min-h-[400px] flex flex-col justify-between">
                  {reviewMode === 'flip' && (
                    <div className="text-center my-auto space-y-4">
                      <div className="flex items-center justify-center gap-3">
                        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                          {activeReview.entry.word}
                        </h2>
                        <button
                          onClick={() => speak(activeReview.entry.word)}
                          className="p-2.5 rounded-full bg-sky-50 text-sky-600 hover:bg-sky-100 transition"
                          title="發音 (快捷鍵 S)"
                        >
                          <Volume2 className="w-5 h-5" />
                        </button>
                      </div>
                      <p className="text-slate-400 text-sm font-mono">{getPhonetic(activeReview.entry)}</p>

                      {!flipped && maskedExample && (
                        <div className="pt-2">
                          {!showHint ? (
                            <button
                              onClick={() => setShowHint(true)}
                              className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-sky-700 bg-sky-50/80 px-3.5 py-1.5 rounded-full transition"
                            >
                              <Eye className="w-3.5 h-3.5" /> 顯示語境例句提示
                            </button>
                          ) : (
                            <div className="max-w-md mx-auto text-sm bg-slate-50 p-3.5 rounded-2xl border border-slate-200/70 text-slate-700 leading-relaxed">
                              {maskedExample.masked}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {reviewMode === 'spelling' && !flipped && (
                    <div className="my-auto space-y-5">
                      <div className="text-center space-y-2">
                        <span className="inline-block px-3 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-semibold">
                          請根據中文釋義與例句拼出英文單字
                        </span>
                        <div className="space-y-1.5 pt-2">
                          {activeReview.entry.definitions?.map((d, i) => (
                            <p key={i} className="text-lg sm:text-xl font-bold text-slate-800">
                              {d.pos && (
                                <span className="text-xs font-bold text-sky-700 bg-sky-100/80 px-2 py-0.5 rounded mr-2">
                                  {d.pos}
                                </span>
                              )}
                              {d.meaning_zh}
                            </p>
                          ))}
                        </div>
                      </div>

                      {maskedExample && (
                        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1.5 text-center">
                          <p className="text-sm sm:text-base text-slate-800 font-medium leading-relaxed">
                            {maskedExample.masked}
                          </p>
                          <p className="text-xs text-slate-500">{maskedExample.zh}</p>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => speak(activeReview.entry.word)}
                          className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full bg-sky-50 text-sky-700 hover:bg-sky-100 transition"
                        >
                          <Volume2 className="w-3.5 h-3.5" /> 聽發音提示
                        </button>

                        {!showLetterClue ? (
                          <button
                            type="button"
                            onClick={() => setShowLetterClue(true)}
                            className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full bg-slate-100 text-slate-600 hover:text-slate-900 transition"
                          >
                            <HelpCircle className="w-3.5 h-3.5" /> 顯示首尾字母提示
                          </button>
                        ) : (
                          <span className="text-xs font-mono px-3 py-1.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80">
                            {letterClueText}
                          </span>
                        )}
                      </div>

                      <form onSubmit={handleCheckSpelling} className="max-w-md mx-auto space-y-3">
                        <input
                          ref={spellingInputRef}
                          type="text"
                          value={spellingInput}
                          onChange={(e) => setSpellingInput(e.target.value)}
                          autoComplete="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          placeholder="在此輸入英文單字後按 Enter..."
                          className="w-full text-center text-xl font-semibold tracking-wide py-3 px-4 bg-white border-2 border-sky-200 rounded-2xl focus:outline-none focus:border-sky-500 transition"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSpellingResult('wrong');
                              setFlipped(true);
                            }}
                            className="px-4 py-3 rounded-2xl bg-slate-100 text-slate-600 text-sm font-medium hover:bg-slate-200 transition"
                          >
                            不會，看答案
                          </button>
                          <button
                            type="submit"
                            disabled={!spellingInput.trim()}
                            className="flex-1 py-3 bg-gradient-to-r from-sky-500 to-blue-600 text-white font-medium rounded-2xl hover:opacity-95 disabled:opacity-40 shadow-sm transition"
                          >
                            送出檢查
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                  {flipped && (
                    <div className="space-y-4">
                      {reviewMode === 'spelling' && (
                        <div
                          className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                            spellingResult === 'correct'
                              ? 'bg-teal-50 border-teal-200 text-teal-900'
                              : 'bg-rose-50 border-rose-200 text-rose-900'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            {spellingResult === 'correct' ? (
                              <CheckCircle2 className="w-5 h-5 text-teal-600 shrink-0" />
                            ) : (
                              <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                            )}
                            <div className="text-sm">
                              {spellingResult === 'correct' ? (
                                <p className="font-bold">拼寫正確！你的輸入：{spellingInput}</p>
                              ) : (
                                <p>
                                  <span className="font-bold">正確拼法：{activeReview.entry.word}</span>
                                  {spellingInput && (
                                    <span className="text-xs ml-2 opacity-80">（你的輸入：{spellingInput}）</span>
                                  )}
                                </p>
                              )}
                            </div>
                          </div>
                          <button
                            onClick={() => speak(activeReview.entry.word)}
                            className="p-2 rounded-full bg-white/80 text-slate-700 hover:text-sky-600 shrink-0"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}

                      {reviewMode === 'spelling' && (
                        <div className="text-center pb-1">
                          <h2 className="text-3xl font-extrabold text-slate-900">{activeReview.entry.word}</h2>
                          <p className="text-xs font-mono text-slate-400 mt-0.5">
                            {getPhonetic(activeReview.entry)}
                          </p>
                        </div>
                      )}

                      <div className="pt-4 border-t border-slate-100 text-left space-y-3.5">
                        {activeReview.entry.definitions?.map((d, i) => (
                          <div key={i} className="text-base">
                            {d.pos && (
                              <span className="px-2 py-0.5 text-xs font-bold bg-sky-600 text-white rounded mr-2">
                                {d.pos}
                              </span>
                            )}
                            <span className="font-semibold text-slate-800">{d.meaning_zh}</span>
                          </div>
                        ))}

                        {activeReview.entry.collocations && activeReview.entry.collocations.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {activeReview.entry.collocations.slice(0, 4).map((col, idx) => (
                              <span
                                key={idx}
                                className="text-xs px-2.5 py-1 bg-sky-50 text-sky-800 rounded-xl font-medium"
                              >
                                {typeof col === 'string' ? col : `${col.phrase}（${col.meaning_zh}）`}
                              </span>
                            ))}
                          </div>
                        )}

                        {activeReview.entry.synonyms && activeReview.entry.synonyms.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            <span className="text-teal-700 font-semibold">同義：</span>
                            {activeReview.entry.synonyms.slice(0, 3).map((s, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 rounded-lg bg-teal-50 text-teal-800 border border-teal-200/70 font-medium"
                              >
                                {s.word}
                              </span>
                            ))}
                          </div>
                        )}

                        {activeReview.entry.grammar_usage?.[0] && (
                          <p className="text-xs text-amber-900 bg-amber-50/80 border border-amber-200/70 p-3.5 rounded-2xl leading-relaxed">
                            <span className="font-bold">文法考點：</span>
                            {getGrammarSummary(activeReview.entry.grammar_usage[0])}
                          </p>
                        )}

                        {getExamples(activeReview.entry)[0] && (
                          <div className="text-sm text-slate-700 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/70 space-y-1">
                            <p className="flex items-start justify-between gap-2">
                              <span>{getExamples(activeReview.entry)[0].en}</span>
                              <button
                                onClick={() => speak(getExamples(activeReview.entry)[0].en)}
                                className="text-slate-400 hover:text-sky-600 shrink-0 mt-0.5"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                              </button>
                            </p>
                            <p className="text-slate-500 text-xs">{getExamples(activeReview.entry)[0].zh}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {!flipped && reviewMode === 'flip' && (
                    <button
                      onClick={() => setFlipped(true)}
                      className="w-full py-3.5 bg-gradient-to-r from-sky-500 to-blue-600 text-white font-semibold rounded-2xl hover:opacity-95 flex items-center justify-center gap-2 mt-6 shadow-sm transition active:scale-[0.99]"
                    >
                      <RotateCw className="w-4 h-4" /> 顯示答案
                      <span className="hidden sm:inline text-xs text-sky-100 ml-1">(Space)</span>
                    </button>
                  )}

                  {flipped && (
                    <div className="grid grid-cols-4 gap-2 mt-6">
                      {[
                        {
                          grade: Rating.Again as Grade,
                          label: '忘記',
                          keyHint: '1',
                          highlight: reviewMode === 'spelling' && spellingResult === 'wrong',
                          style: 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100',
                        },
                        {
                          grade: Rating.Hard as Grade,
                          label: '困難',
                          keyHint: '2',
                          highlight: false,
                          style: 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100',
                        },
                        {
                          grade: Rating.Good as Grade,
                          label: '良好',
                          keyHint: '3',
                          highlight: reviewMode === 'spelling' && spellingResult === 'correct',
                          style: 'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100',
                        },
                        {
                          grade: Rating.Easy as Grade,
                          label: '簡單',
                          keyHint: '4',
                          highlight: false,
                          style: 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100',
                        },
                      ].map((btn) => (
                        <button
                          key={btn.label}
                          onClick={() => handleGrade(btn.grade)}
                          className={`py-2.5 px-1 rounded-2xl border font-semibold flex flex-col items-center gap-0.5 transition active:scale-95 ${
                            btn.style
                          } ${btn.highlight ? 'ring-2 ring-offset-1 ring-sky-500' : ''}`}
                        >
                          <span className="text-sm">
                            {btn.label}
                            <span className="hidden sm:inline text-[10px] opacity-60 ml-1">[{btn.keyHint}]</span>
                          </span>
                          <span className="text-[11px] opacity-80">{nextIntervals?.[btn.grade]}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_8px_30px_rgba(14,116,144,0.04)] p-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <p className="text-lg font-bold text-slate-800">今日到期單字已全部複習完成！</p>
                <p className="text-sm text-slate-500">
                  可以前往「7000字」或「易混淆」特訓區收錄更多學測必考字彙。
                </p>
                <div className="flex justify-center gap-2.5 pt-2">
                  <button
                    onClick={() => setTab('confusable')}
                    className="px-4 py-2.5 bg-slate-100 text-slate-700 text-sm font-medium rounded-2xl hover:bg-slate-200 transition"
                  >
                    易混淆字特訓
                  </button>
                  <button
                    onClick={() => setTab('story')}
                    className="px-4 py-2.5 bg-sky-600 text-white text-sm font-medium rounded-2xl hover:bg-sky-700 transition"
                  >
                    生成 AI 情境短文
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== 分頁五：AI 短文 ==================== */}
        {tab === 'story' && (
          <div className="space-y-5 animate-fade-up">
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_8px_30px_rgba(14,116,144,0.05)] p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
                    <Wand2 className="w-5 h-5 text-sky-600" />
                    AI 錯題情境短文與克漏字
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    自動挑選不熟單字，編寫學測級閱讀短文與四選一克漏字實戰題
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const refreshed = pickWeakWordsFromDeck();
                    setSelectedStoryWords(refreshed);
                    triggerToast('已重新抓取最需加強的單字');
                  }}
                  className="text-xs px-3 py-1.5 rounded-xl bg-sky-50 text-sky-700 hover:bg-sky-100 font-semibold inline-flex items-center gap-1 transition"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> 自動抓錯題
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>目標單字（{selectedStoryWords.length}/8 字）：</span>
                  <button
                    type="button"
                    onClick={() => setShowWordPicker((v) => !v)}
                    className="text-sky-600 hover:text-sky-800 font-semibold inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {showWordPicker ? '收起單字庫' : '從單字本挑選'}
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 min-h-[34px]">
                  {selectedStoryWords.length === 0 ? (
                    <span className="text-xs text-slate-400 py-1">
                      尚未選擇單字，請點擊「從單字本挑選」或先去收錄單字。
                    </span>
                  ) : (
                    selectedStoryWords.map((w) => (
                      <span
                        key={w}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-sky-800 border border-sky-200/80 text-xs font-semibold"
                      >
                        {w}
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedStoryWords((prev) => prev.filter((item) => item !== w))
                          }
                          className="text-sky-400 hover:text-rose-500"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))
                  )}
                </div>

                {showWordPicker && (
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                    <p className="text-[11px] text-slate-500">點擊單字加入或移除（最多 8 個）：</p>
                    {totalDeckCount === 0 && history.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        目前單字本與查詢紀錄皆為空，請先至「查字典」或「7000字」新增單字。
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                        {Array.from(
                          new Set([...Object.values(deck).map((d) => d.entry.word), ...history])
                        ).map((wordOption) => {
                          const isSelected = selectedStoryWords.some(
                            (s) => s.toLowerCase() === wordOption.toLowerCase()
                          );
                          return (
                            <button
                              key={wordOption}
                              type="button"
                              onClick={() => {
                                if (isSelected) {
                                  setSelectedStoryWords((prev) =>
                                    prev.filter((s) => s.toLowerCase() !== wordOption.toLowerCase())
                                  );
                                } else if (selectedStoryWords.length < 8) {
                                  setSelectedStoryWords((prev) => [...prev, wordOption]);
                                } else {
                                  triggerToast('單篇短文最多支援 8 個單字');
                                }
                              }}
                              className={`px-2.5 py-1 rounded-lg text-xs border transition ${
                                isSelected
                                  ? 'bg-sky-600 text-white border-sky-600'
                                  : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300'
                              }`}
                            >
                              {wordOption}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-100">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
                  {STORY_TOPICS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setStoryTopic(t)}
                      className={`px-2.5 py-1 rounded-xl text-xs transition shrink-0 ${
                        storyTopic === t
                          ? 'bg-sky-100 text-sky-800 font-semibold'
                          : 'text-slate-500 hover:bg-slate-100'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleGenerateStory}
                  disabled={storyLoading || selectedStoryWords.length === 0}
                  className="px-5 py-2.5 bg-gradient-to-r from-sky-500 to-blue-600 text-white text-sm font-semibold rounded-2xl hover:opacity-95 disabled:opacity-40 shadow-sm shadow-sky-600/20 inline-flex items-center justify-center gap-1.5 shrink-0 transition"
                >
                  <Sparkles className="w-4 h-4" />
                  {storyLoading ? 'AI 編寫短文中...' : '生成學測短文'}
                </button>
              </div>
            </div>

            {storyError && (
              <div className="p-4 bg-rose-50 text-rose-700 rounded-2xl border border-rose-200 text-sm">
                {storyError}
              </div>
            )}

            {storyLoading && (
              <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 space-y-4 animate-pulse">
                <div className="h-6 w-2/3 bg-sky-100 rounded-xl" />
                <div className="space-y-2.5 pt-2">
                  <div className="h-4 w-full bg-slate-100 rounded" />
                  <div className="h-4 w-full bg-slate-100 rounded" />
                  <div className="h-4 w-5/6 bg-slate-100 rounded" />
                </div>
              </div>
            )}

            {!storyLoading && currentStory && (
              <article className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_8px_30px_rgba(14,116,144,0.06)] overflow-hidden">
                <div className="p-6 sm:p-7 bg-gradient-to-b from-sky-50/80 to-white border-b border-slate-100 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex bg-slate-100 p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setStoryViewMode('cloze')}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                          storyViewMode === 'cloze' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-600'
                        }`}
                      >
                        克漏字實戰
                      </button>
                      <button
                        type="button"
                        onClick={() => setStoryViewMode('read')}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                          storyViewMode === 'read' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-600'
                        }`}
                      >
                        沉浸閱讀
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleSpeakStory(currentStory.passage_with_markers)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition ${
                          isSpeakingStory
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-sky-50 text-sky-700 hover:bg-sky-100'
                        }`}
                      >
                        {isSpeakingStory ? (
                          <>
                            <Square className="w-3.5 h-3.5 fill-current" /> 停止朗讀
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" /> 朗讀全文
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowStoryTranslation((v) => !v)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition ${
                          showStoryTranslation
                            ? 'bg-sky-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        <Languages className="w-3.5 h-3.5" /> 中文翻譯
                      </button>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                      {currentStory.title_en}
                    </h3>
                    <p className="text-xs sm:text-sm text-sky-700/80 mt-1">{currentStory.title_zh}</p>
                  </div>
                </div>

                <div className="p-6 sm:p-7 space-y-5">
                  <div className="text-base sm:text-[17px] text-slate-800 leading-[2.05]">
                    {renderStoryPassage(currentStory)}
                  </div>

                  {storyViewMode === 'read' && (
                    <p className="text-xs text-sky-600/80">
                      提示：點擊文中藍色標記單字，可直接跳轉查看完整學測辭典解析。
                    </p>
                  )}

                  {showStoryTranslation && (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 text-sm text-slate-600 leading-relaxed space-y-1">
                      <p className="text-xs font-bold text-sky-700">全文翻譯｜</p>
                      <p>{currentStory.translation_zh}</p>
                    </div>
                  )}

                  {storyViewMode === 'cloze' && currentStory.cloze_items?.length > 0 && (
                    <div className="pt-5 border-t border-slate-100 space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-slate-800">
                          克漏字選項作答（共 {currentStory.cloze_items.length} 題）
                        </h4>
                        {!clozeSubmitted && (
                          <span className="text-xs text-slate-400">
                            已作答 {Object.keys(userClozeAnswers).length} /{' '}
                            {currentStory.cloze_items.length}
                          </span>
                        )}
                      </div>

                      <div className="space-y-3">
                        {currentStory.cloze_items.map((item) => {
                          const chosen = userClozeAnswers[item.index];
                          const isFocused = activeBlankIdx === item.index && !clozeSubmitted;

                          return (
                            <div
                              key={item.index}
                              onClick={() => setActiveBlankIdx(item.index)}
                              className={`p-4 rounded-2xl border transition ${
                                isFocused ? 'bg-sky-50/50 border-sky-300' : 'bg-slate-50/80 border-slate-200/70'
                              }`}
                            >
                              <div className="flex items-center justify-between mb-2.5">
                                <span className="text-xs font-bold text-sky-700">
                                  第 ({item.index}) 格
                                </span>
                                {clozeSubmitted && (
                                  <button
                                    type="button"
                                    onMouseEnter={() => prefetchWord(item.base_word || item.answer)}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      void executeLookup(item.base_word || item.answer);
                                    }}
                                    className="text-xs text-sky-600 hover:underline inline-flex items-center gap-0.5"
                                  >
                                    查看「{item.base_word || item.answer}」詳解
                                    <ArrowUpRight className="w-3 h-3" />
                                  </button>
                                )}
                              </div>

                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {item.options.map((opt, oIdx) => {
                                  const letter = ['A', 'B', 'C', 'D'][oIdx] || '';
                                  const isSelected = chosen === opt;
                                  const isRightAnswer = opt.toLowerCase() === item.answer.toLowerCase();

                                  let optBtnStyle =
                                    'bg-white border-slate-200 text-slate-700 hover:border-sky-300';
                                  if (!clozeSubmitted && isSelected) {
                                    optBtnStyle = 'bg-sky-600 border-sky-600 text-white font-semibold shadow-2xs';
                                  } else if (clozeSubmitted) {
                                    if (isRightAnswer)
                                      optBtnStyle = 'bg-teal-50 border-teal-400 text-teal-800 font-bold';
                                    else if (isSelected && !isRightAnswer)
                                      optBtnStyle = 'bg-rose-50 border-rose-400 text-rose-700 line-through';
                                    else optBtnStyle = 'bg-white/60 border-slate-100 text-slate-400';
                                  }

                                  return (
                                    <button
                                      key={oIdx}
                                      type="button"
                                      disabled={clozeSubmitted}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setUserClozeAnswers((prev) => ({
                                          ...prev,
                                          [item.index]: opt,
                                        }));
                                        if (item.index < currentStory.cloze_items.length) {
                                          setActiveBlankIdx(item.index + 1);
                                        }
                                      }}
                                      className={`px-3 py-2 rounded-xl border text-xs sm:text-sm text-left transition ${optBtnStyle}`}
                                    >
                                      <span className="opacity-65 mr-1.5">({letter})</span>
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>

                              {clozeSubmitted && item.explanation_zh && (
                                <p className="mt-2.5 text-xs text-slate-600 bg-white p-2.5 rounded-xl border border-sky-100 leading-relaxed">
                                  <span className="font-bold text-sky-700">解析：</span>
                                  {item.explanation_zh}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {!clozeSubmitted ? (
                        <button
                          type="button"
                          onClick={() => {
                            setClozeSubmitted(true);
                            setShowStoryTranslation(true);
                          }}
                          disabled={Object.keys(userClozeAnswers).length === 0}
                          className="w-full py-3.5 bg-gradient-to-r from-sky-500 to-blue-600 text-white font-medium rounded-2xl hover:opacity-95 disabled:opacity-40 shadow-sm transition"
                        >
                          交卷並查看解析
                        </button>
                      ) : (
                        clozeScoreSummary && (
                          <div className="p-4 rounded-2xl bg-sky-50/90 border border-sky-200 flex flex-wrap items-center justify-between gap-3">
                            <div className="text-sm">
                              <p className="font-bold text-slate-900">
                                測驗完成！答對 {clozeScoreSummary.correctCount} / {clozeScoreSummary.total} 題
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {clozeScoreSummary.missedWords.length === 0
                                  ? '太強了，所有單字都完全掌握！'
                                  : `答錯單字：${clozeScoreSummary.missedWords.join(', ')}`}
                              </p>
                            </div>
                            <div className="flex gap-2">
                              {clozeScoreSummary.missedWords.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => scheduleMissedWordsNow(clozeScoreSummary.missedWords)}
                                  className="px-3.5 py-2 rounded-xl bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 transition"
                                >
                                  錯題排入立即複習
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setUserClozeAnswers({});
                                  setClozeSubmitted(false);
                                  setActiveBlankIdx(1);
                                }}
                                className="px-3.5 py-2 rounded-xl bg-white border border-sky-200 text-sky-700 text-xs font-medium hover:bg-sky-50 transition"
                              >
                                重新測驗
                              </button>
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  )}
                </div>
              </article>
            )}

            {savedStories.length > 1 && (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-2">
                <p className="text-xs font-semibold text-slate-500">近期生成的短文紀錄：</p>
                <div className="flex flex-wrap gap-2">
                  {savedStories.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setCurrentStory(st);
                        setUserClozeAnswers({});
                        setClozeSubmitted(false);
                        setActiveBlankIdx(1);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs border transition ${
                        currentStory?.id === st.id
                          ? 'bg-sky-600 text-white border-sky-600 font-medium'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-sky-300'
                      }`}
                    >
                      {st.title_zh || st.title_en}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== 分頁六：單字本管理 ==================== */}
        {tab === 'deck' && (
          <div className="space-y-4 animate-fade-up">
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_4px_20px_rgba(14,116,144,0.04)] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                  <FileJson className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-xs sm:text-sm font-bold text-slate-800">
                    單字本備份與跨裝置轉移（.json）
                  </h2>
                  <p className="text-[11px] text-slate-500 truncate">
                    目前本機共 {totalDeckCount} 字 · 匯出後傳到手機即可合併記憶進度
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <input
                  ref={backupFileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportFileSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => backupFileInputRef.current?.click()}
                  className="px-3 py-2 rounded-xl bg-sky-50 text-sky-700 border border-sky-200/90 hover:bg-sky-100 text-xs font-medium inline-flex items-center gap-1.5 transition"
                >
                  <Upload className="w-3.5 h-3.5" /> 匯入還原
                </button>
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="px-3 py-2 rounded-xl bg-sky-600 text-white hover:bg-sky-700 text-xs font-medium inline-flex items-center gap-1.5 shadow-2xs transition"
                >
                  <Download className="w-3.5 h-3.5" /> 匯出備份
                </button>
              </div>
            </div>

            {totalDeckCount > 0 && (
              <div className="bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 text-white rounded-3xl p-5 shadow-[0_12px_32px_rgba(2,132,199,0.25)] space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                      <Headphones className="w-4.5 h-4.5 text-sky-100" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm font-bold tracking-tight">通勤自動語音連播</h2>
                        {isCommutePlaying && (
                          <span className="inline-flex items-end gap-0.5 h-3">
                            <span className="w-0.5 h-2 bg-white rounded-full animate-pulse" />
                            <span className="w-0.5 h-3 bg-sky-200 rounded-full animate-pulse" />
                            <span className="w-0.5 h-1.5 bg-white rounded-full animate-pulse" />
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-sky-100/85 tabular-nums">
                        {isCommutePlaying
                          ? `正在朗讀第 ${(commuteIndex % Math.max(1, filteredDeckList.length)) + 1} / ${filteredDeckList.length} 字 · ${commuteStageLabel}`
                          : `循環播放目前篩選清單（共 ${filteredDeckList.length} 字）`}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setCommuteRate((r) => (r === 0.95 ? 1.15 : r === 1.15 ? 0.8 : 0.95))
                    }
                    className="px-2.5 py-1 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-mono transition"
                  >
                    {commuteRate === 0.8 ? '0.8x 慢速' : commuteRate === 1.15 ? '1.15x 快速' : '1.0x 標準'}
                  </button>
                </div>

                {activeCommuteItem && (
                  <div className="bg-white/12 backdrop-blur-xs rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg sm:text-xl font-extrabold tracking-tight truncate">
                          {activeCommuteItem.entry.word}
                        </span>
                        <span className="text-xs font-mono text-sky-100/80 shrink-0">
                          {getPhonetic(activeCommuteItem.entry)}
                        </span>
                      </div>
                      <p className="text-xs text-sky-100 truncate mt-0.5">
                        {activeCommuteItem.entry.definitions?.[0]?.pos}{' '}
                        {activeCommuteItem.entry.definitions?.[0]?.meaning_zh}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => stepCommuteWord(-1)}
                        className="p-2 rounded-xl bg-white/15 hover:bg-white/25 transition"
                      >
                        <SkipBack className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={toggleCommutePlay}
                        className="px-4 py-2 rounded-xl bg-white text-sky-700 font-bold text-xs sm:text-sm hover:bg-sky-50 shadow-xs inline-flex items-center gap-1.5 transition active:scale-95"
                      >
                        {isCommutePlaying ? (
                          <>
                            <Pause className="w-4 h-4 fill-current" /> 暫停
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4 fill-current" /> 開始連播
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => stepCommuteWord(1)}
                        className="p-2 rounded-xl bg-white/15 hover:bg-white/25 transition"
                      >
                        <SkipForward className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-sky-100/80">朗讀項目：</span>
                  <span className="px-2.5 py-1 rounded-lg bg-white/20 font-medium">單字 ＋ 中文</span>
                  <button
                    type="button"
                    onClick={() => setCommuteSpellLetters((v) => !v)}
                    className={`px-2.5 py-1 rounded-lg transition ${
                      commuteSpellLetters
                        ? 'bg-white text-sky-800 font-semibold'
                        : 'bg-white/10 text-sky-100 hover:bg-white/20'
                    }`}
                  >
                    {commuteSpellLetters ? '✓ 拼讀字母' : '+ 拼讀字母'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCommuteReadExample((v) => !v)}
                    className={`px-2.5 py-1 rounded-lg transition ${
                      commuteReadExample
                        ? 'bg-white text-sky-800 font-semibold'
                        : 'bg-white/10 text-sky-100 hover:bg-white/20'
                    }`}
                  >
                    {commuteReadExample ? '✓ 學測例句' : '+ 學測例句'}
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 justify-between">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-sky-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={deckSearch}
                  onChange={(e) => {
                    setDeckSearch(e.target.value);
                    setCommuteIndex(0);
                  }}
                  placeholder="搜尋已收藏的英文或中文..."
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200/90 rounded-2xl focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-500"
                />
              </div>
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                {[
                  { id: 'all', label: '全部' },
                  { id: 'new', label: '新字彙' },
                  { id: 'learning', label: '學習中' },
                  { id: 'review', label: '已熟記' },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => {
                      stopCommutePlayer();
                      setDeckFilter(f.id as typeof deckFilter);
                      setCommuteIndex(0);
                    }}
                    className={`px-3.5 py-2 rounded-2xl text-xs font-medium border transition shrink-0 ${
                      deckFilter === f.id
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-white text-slate-600 border-slate-200/80 hover:bg-sky-50'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredDeckList.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center text-sm text-slate-500">
                {totalDeckCount === 0
                  ? '單字本還是空的，可以到「7000字」或「易混淆」按級別批量收錄單字，或從上方匯入備份檔！'
                  : '沒有符合篩選條件的單字。'}
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredDeckList.map((item, idx) => {
                  const status = getCardStatusBadge(item.fsrsCard.state);
                  const isDue = nowTick > 0 && new Date(item.fsrsCard.due).getTime() <= nowTick;
                  const isCurrentPlayingRow =
                    isCommutePlaying && commuteIndex % filteredDeckList.length === idx;

                  return (
                    <div
                      key={item.entry.word}
                      className={`p-4 rounded-2xl border transition flex items-center justify-between gap-3 ${
                        isCurrentPlayingRow
                          ? 'bg-sky-50/90 border-sky-400 shadow-sm'
                          : 'bg-white border-slate-200/80 shadow-2xs hover:border-sky-300'
                      }`}
                    >
                      <div
                        onClick={() => {
                          stopCommutePlayer();
                          setDetailsError('');
                          void executeLookup(item.entry.word, false);
                        }}
                        className="flex-1 cursor-pointer min-w-0"
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          {isCurrentPlayingRow && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-bold">
                              <Volume2 className="w-3 h-3 animate-pulse" /> 朗讀中
                            </span>
                          )}
                          <span className="font-bold text-base text-slate-900">{item.entry.word}</span>
                          <span className="text-xs font-mono text-slate-400">
                            {getPhonetic(item.entry)}
                          </span>
                          <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium ${status.className}`}>
                            {status.label}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 truncate mt-1">
                          {item.entry.definitions?.[0]?.pos} {item.entry.definitions?.[0]?.meaning_zh}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {nowTick > 0 && (
                          <span
                            className={`text-xs hidden sm:inline mr-1 ${
                              isDue ? 'text-rose-600 font-semibold' : 'text-slate-400'
                            }`}
                          >
                            {isDue ? '現在到期' : `${formatInterval(item.fsrsCard.due, new Date(nowTick))}後`}
                          </span>
                        )}
                        <button
                          onClick={() => speak(item.entry.word)}
                          className="p-2 text-slate-400 hover:text-sky-600 rounded-xl hover:bg-sky-50 transition"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => toggleDeckWord(item.entry)}
                          className="p-2 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* JSON 匯入確認彈窗 */}
      {pendingBackup && (
        <div
          onClick={() => setPendingBackup(null)}
          className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs z-40 flex items-end sm:items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl border border-sky-100"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <FileJson className="w-5 h-5 text-sky-600" />
                確認匯入單字備份檔
              </h3>
              <button
                type="button"
                onClick={() => setPendingBackup(null)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1.5 text-xs sm:text-sm">
              <p className="text-slate-600 truncate">
                <span className="font-semibold text-slate-800">檔案名稱：</span>
                {pendingBackup.fileName}
              </p>
              {pendingBackup.payload.exportedAt && (
                <p className="text-slate-600">
                  <span className="font-semibold text-slate-800">匯出時間：</span>
                  {new Date(pendingBackup.payload.exportedAt).toLocaleString('zh-TW')}
                </p>
              )}
              <p className="text-slate-600">
                <span className="font-semibold text-slate-800">內含單字：</span>
                共 <strong className="text-sky-700">{pendingBackup.totalWords}</strong> 字（其中{' '}
                <strong className="text-teal-700">{pendingBackup.newWordsCount}</strong> 字為新字）
              </p>
            </div>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => applyBackupRestore('merge')}
                className="w-full py-3 px-4 bg-gradient-to-r from-sky-500 to-blue-600 text-white text-sm font-medium rounded-2xl hover:opacity-95 shadow-sm transition text-left flex items-center justify-between"
              >
                <div>
                  <p className="font-bold">智慧合併（推薦）</p>
                  <p className="text-[11px] text-sky-100 mt-0.5">
                    保留兩邊所有單字，重複單字自動取複習進度較新者
                  </p>
                </div>
                <Check className="w-5 h-5 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => applyBackupRestore('overwrite')}
                className="w-full py-2.5 px-4 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 text-xs sm:text-sm font-medium rounded-2xl transition text-left"
              >
                完全覆蓋本機資料（以備份檔為準，清除目前未備份的新字）
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PWA 手機安裝教學彈窗 */}
      {showInstallModal && (
        <div
          onClick={() => setShowInstallModal(false)}
          className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs z-40 flex items-end sm:items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl border border-sky-100"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900">安裝「學測 AI 辭典」到手機桌面</h3>
              <button
                type="button"
                onClick={() => setShowInstallModal(false)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs sm:text-sm">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1">
                <p className="font-bold text-sky-800">iPhone / iPad（Safari 瀏覽器）</p>
                <p className="text-slate-600 leading-relaxed">
                  1. 點擊工具列的 <Share className="w-3.5 h-3.5 inline mx-0.5 text-sky-600" />{' '}
                  <strong>「分享」</strong>，再選擇<strong>「加入主畫面」</strong>。
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1">
                <p className="font-bold text-sky-800">Android 手機（Chrome 瀏覽器）</p>
                <p className="text-slate-600 leading-relaxed">
                  1. 點擊右上角 <strong>「⋮」</strong> 選單，選擇<strong>「安裝應用程式」</strong>。
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowInstallModal(false)}
              className="w-full py-2.5 bg-sky-600 text-white text-sm font-medium rounded-2xl hover:bg-sky-700 transition"
            >
              我知道了
            </button>
          </div>
        </div>
      )}

      {/* 手機版固定底部導覽列 */}
      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-white/92 backdrop-blur-xl border-t border-slate-200/80 pb-safe shadow-[0_-6px_24px_rgba(15,23,42,0.06)]">
        <div className="grid grid-cols-6 gap-0.5 px-1.5 py-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id !== 'deck') stopCommutePlayer();
                  setTab(item.id);
                  if (item.id === 'review') resetCardInteractionState();
                }}
                className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl transition ${
                  active ? 'text-sky-600 bg-sky-50/90' : 'text-slate-500'
                }`}
              >
                <div className="relative">
                  <Icon className={`w-4.5 h-4.5 ${active ? 'stroke-[2.3]' : ''}`} />
                  {(item.badge ?? 0) > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 px-1 min-w-[16px] h-4 flex items-center justify-center text-[9px] font-bold rounded-full bg-rose-500 text-white tabular-nums">
                      {(item.badge ?? 0) > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </div>
                <span className={`text-[10px] mt-0.5 ${active ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {toast && (
        <div className="fixed bottom-24 sm:bottom-6 left-1/2 -translate-x-1/2 bg-slate-900/95 backdrop-blur-md text-white text-xs sm:text-sm px-4.5 py-2.5 rounded-full shadow-xl z-40 whitespace-nowrap">
          {toast}
        </div>
      )}
    </main>
  );
}
