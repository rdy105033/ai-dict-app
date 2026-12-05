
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
} from 'lucide-react';

interface Definition {
  pos: string;
  meaning_zh: string;
  usage_tip?: string;
  examples?: { en: string; zh: string }[];
}

interface CollocationItem {
  phrase: string;
  meaning_zh: string;
  example_en?: string;
  example_zh?: string;
}

interface GrammarRuleItem {
  tag?: string;
  rule: string;
  bad_example?: string;
  good_example?: string;
}

interface SynonymItem {
  word: string;
  level?: string;
  meaning_zh?: string;
  nuance: string;
  example_en?: string;
}

interface AntonymItem {
  word: string;
  meaning_zh: string;
  nuance?: string;
}

interface ConfusableHintItem {
  word: string;
  pos?: string;
  meaning_zh: string;
  difference_zh: string;
}

interface ExampleSentence {
  tag?: string;
  en: string;
  zh: string;
}

interface WordEntry {
  word: string;
  lemma: string;
  corrected_from: string | null;
  phonetic_kk?: string;
  phonetic_us?: string;
  ceec_level?: string;
  exam_focus?: string;
  word_forms?: string;
  word_roots?: string;
  definitions: Definition[];
  collocations?: (CollocationItem | string)[];
  grammar_usage?: (GrammarRuleItem | string)[];
  usage_notes?: string[];
  synonyms?: SynonymItem[];
  antonyms?: AntonymItem[];
  confusables?: ConfusableHintItem[];
  examples?: ExampleSentence[];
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

const CACHE_KEY = 'ai_dict_cache_v3';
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
  const usageNotesCount = entry.usage_notes?.length || 0;
  return colCount < 4 || synCount < 3 || gramCount < 4 || usageNotesCount < 1;
}

function getGrammarRuleSummary(item: GrammarRuleItem | string): string {
  return typeof item === 'string' ? item : item.rule;
}

export default function DictionaryApp() {
  const [tab, setTab] = useState<'dict' | 'vocab7000' | 'confusable' | 'review' | 'story' | 'deck'>('dict');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentEntry, setCurrentEntry] = useState<WordEntry | null>(null);

  const [cache, setCache] = useState<Record<string, WordEntry>>({});
  const [history, setHistory] = useState<string[]>([]);
  const [deck, setDeck] = useState<Record<string, FlashcardItem>>({});
  const [nowTick, setNowTick] = useState(() => Date.now());

  const cacheRef = useRef<Record<string, WordEntry>>({});
  const inflightLookupRef = useRef<Map<string, Promise<WordEntry>>>(new Map());
  const prefetchedSetRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    cacheRef.current = cache;
  }, [cache]);

  useEffect(() => {
    const timer = setInterval(() => {
      setNowTick(Date.now());
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  // 7000 單字分級推薦狀態
  const [selectedLevelGroup, setSelectedLevelGroup] = useState<CeecLevelGroup>('4');
  const [extra7000Words, setExtra7000Words] = useState<GsatWordItem[]>([]);
  const [latest7000Words, setLatest7000Words] = useState<string[]>([]);
  const [vocab7000ShuffleSeed, setVocab7000ShuffleSeed] = useState<number>(0);
  const [loadingMore7000, setLoadingMore7000] = useState(false);
  const [hideCollected7000, setHideCollected7000] = useState(false);

  // 易混淆字與動詞片語特訓狀態
  const [confusableSubTab, setConfusableSubTab] = useState<'cards' | 'quiz'>('cards');
  const [confusableFilter, setConfusableFilter] = useState<'all' | ConfusableCategory>('all');
  const [extraConfusables, setExtraConfusables] = useState<ConfusableGroup[]>([]);
  const [confusableShuffleSeed, setConfusableShuffleSeed] = useState<number>(0);
  const [loadingMoreConfusable, setLoadingMoreConfusable] = useState(false);
  const [drillQuestions, setDrillQuestions] = useState<ConfusableDrillItem[]>([]);
  const [drillAnswers, setDrillAnswers] = useState<Record<number, string>>({});
  const [drillSubmitted, setDrillSubmitted] = useState(false);
  const seenDrillSentencesRef = useRef<Set<string>>(new Set());

  // 考卷拍照 OCR 狀態
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrError, setOcrError] = useState('');
  const [ocrPreviewUrl, setOcrPreviewUrl] = useState<string | null>(null);
  const [ocrResult, setOcrResult] = useState<OcrResultData | null>(null);
  const [ocrSelectedKeys, setOcrSelectedKeys] = useState<Record<string, boolean>>({});
  const [enrichingProgress, setEnrichingProgress] = useState<{ done: number; total: number } | null>(
    null
  );
  const ocrFileInputRef = useRef<HTMLInputElement>(null);

  // JSON 匯出／匯入備份狀態
  const backupFileInputRef = useRef<HTMLInputElement>(null);
  const [pendingBackup, setPendingBackup] = useState<{
    fileName: string;
    payload: BackupPayload;
    totalWords: number;
    newWordsCount: number;
  } | null>(null);

  // PWA 安裝提示狀態
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);

  // 背單字模式
  const [reviewMode, setReviewMode] = useState<'flip' | 'spelling'>('flip');
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [sessionReviewed, setSessionReviewed] = useState(0);

  // 拼寫測驗狀態
  const [spellingInput, setSpellingInput] = useState('');
  const [spellingResult, setSpellingResult] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showLetterClue, setShowLetterClue] = useState(false);
  const spellingInputRef = useRef<HTMLInputElement>(null);

  // 單字本篩選狀態
  const [deckFilter, setDeckFilter] = useState<'all' | 'new' | 'learning' | 'review'>('all');
  const [deckSearch, setDeckSearch] = useState('');

  // 通勤語音連播狀態
  const [isCommutePlaying, setIsCommutePlaying] = useState(false);
  const [commuteIndex, setCommuteIndex] = useState(0);
  const [commuteStageLabel, setCommuteStageLabel] = useState('');
  const [commuteSpellLetters, setCommuteSpellLetters] = useState(true);
  const [commuteReadExample, setCommuteReadExample] = useState(true);
  const [commuteRate, setCommuteRate] = useState<number>(0.95);
  const commutePlayingRef = useRef(false);
  const commuteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // AI 錯題情境短文與克漏字狀態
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
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 2600);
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

  // ==================== 統一查詢核心 ====================
  const fetchWordEntry = useCallback(
    async (rawWord: string, force = false): Promise<WordEntry> => {
      const cleaned = rawWord.replace(/\+\s*[A-Za-z/-]+/g, '').trim();
      const normalized = cleaned.toLowerCase();

      if (!force && cacheRef.current[normalized]) {
        return cacheRef.current[normalized];
      }

      const inflightKey = force ? `force:${normalized}` : normalized;
      const existingPromise = inflightLookupRef.current.get(inflightKey);
      if (existingPromise) {
        return existingPromise;
      }

      const promise = (async () => {
        try {
          const res = await fetch('/api/lookup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ word: normalized, force }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || '查詢發生錯誤');

          const entry = data as WordEntry;
          const canonicalKey = entry.word.toLowerCase();

          setCache((prev) => {
            const next = {
              ...prev,
              [normalized]: entry,
              [canonicalKey]: entry,
            };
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
            const next = {
              ...prev,
              [targetKey]: { ...prev[targetKey], entry },
            };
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

    const timer = setTimeout(() => {
      prefetchWord(trimmed);
    }, 450);

    return () => clearTimeout(timer);
  }, [query, tab, prefetchWord]);

  // ==================== JSON 匯出／還原備份功能 ====================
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

    const jsonStr = JSON.stringify(backupData, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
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
          payload: {
            ...parsed,
            deck: incomingDeck,
          },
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

  const executeLookup = async (rawWord: string, force = false) => {
    const cleanedInput = rawWord.replace(/\+\s*[A-Za-z/-]+/g, '').trim();
    const normalized = cleanedInput.toLowerCase();
    if (!normalized) return;

    stopCommutePlayer();
    setTab('dict');
    setQuery(cleanedInput);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const existingCached = cacheRef.current[normalized];
    if (!force && existingCached && !isLegacyThinEntry(existingCached)) {
      setCurrentEntry(existingCached);
      updateHistory(existingCached.word.toLowerCase());
      return;
    }

    setLoading(true);
    try {
      const data = await fetchWordEntry(normalized, force || Boolean(existingCached));
      setCurrentEntry(data);
      updateHistory(data.word.toLowerCase());
      if (force) {
        triggerToast(`已重新深度解析「${data.word}」`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '查詢失敗');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeLookup(query);
  };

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
            // 單字背景補齊失敗不影響已建立卡片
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

  // ==================== 7000 單字分級推薦 ====================
  const all7000Words = useMemo(() => {
    const map = new Map<string, GsatWordItem>();
    [...extra7000Words, ...INITIAL_GSAT_7000_WORDS].forEach((item) => {
      const key = item.word.toLowerCase();
      if (!map.has(key)) {
        map.set(key, item);
      }
    });
    return Array.from(map.values());
  }, [extra7000Words]);

  const activeLevelMeta = useMemo(
    () =>
      CEEC_LEVEL_GROUPS.find((g) => g.id === selectedLevelGroup) || CEEC_LEVEL_GROUPS[2],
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
      const randomLetters = pickRandomLetters(5);
      const randomTheme = pickRandomOne(RANDOM_GSAT_DOMAINS);

      const res = await fetch('/api/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          levelGroup: selectedLevelGroup,
          excludeWords,
          randomLetters,
          randomTheme,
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

  // ==================== 易混淆字與動詞片語辨析 ====================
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
      const excludeTitles = allConfusableGroups.map((g) => g.title);
      const randomLetters = pickRandomLetters(4);
      const randomAngle = pickRandomOne(RANDOM_CONFUSABLE_ANGLES);

      const res = await fetch('/api/confusable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: targetCategory,
          excludeTitles,
          randomLetters,
          randomAngle,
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

  // ==================== 考卷拍照 OCR 處理流程 ====================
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
        if (key && !deck[key]) {
          initialSelection[key] = true;
        }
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
      const entryToSave: WordEntry = cachedFull || {
        word: cleanWord,
        lemma: cleanWord,
        corrected_from: null,
        definitions: [{ pos: item.pos || 'n.', meaning_zh: item.context_meaning_zh }],
        examples: item.example_from_text
          ? [{ en: item.example_from_text, zh: '（擷取自考卷／文章原句）' }]
          : [],
      };

      updatedDeck[key] = {
        entry: entryToSave,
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
    if (items.length === 0) {
      return history.slice(0, 6);
    }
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
      if (autoPicked.length > 0) {
        setSelectedStoryWords(autoPicked);
      }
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
          fsrsCard: {
            ...updatedDeck[key].fsrsCard,
            due: new Date(),
          },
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
      if (wordsToEnrich.length > 0) {
        void enrichWordsInBackground(wordsToEnrich);
      }
    }
  };

  const dueCards = useMemo(() => {
    return Object.values(deck)
      .filter((item) => new Date(item.fsrsCard.due).getTime() <= nowTick)
      .sort((a, b) => new Date(a.fsrsCard.due).getTime() - new Date(b.fsrsCard.due).getTime());
  }, [deck, nowTick]);

  const deckStats = useMemo(() => {
    const items = Object.values(deck);
    const mastered = items.filter((i) => i.fsrsCard.state === 2).length;
    return {
      total: items.length,
      due: dueCards.length,
      mastered,
    };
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
    if (!activeReview) return null;
    const now = new Date();
    const log = scheduler.repeat(activeReview.fsrsCard, now);
    return {
      [Rating.Again]: formatInterval(log[Rating.Again].card.due, now),
      [Rating.Hard]: formatInterval(log[Rating.Hard].card.due, now),
      [Rating.Good]: formatInterval(log[Rating.Good].card.due, now),
      [Rating.Easy]: formatInterval(log[Rating.Easy].card.due, now),
    };
  }, [activeReview]);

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

    return {
      masked: ex.en.replace(regex, '________'),
      zh: ex.zh,
      inSentenceForm,
    };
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

    const validAnswers = new Set(candidates);
    const isCorrect = validAnswers.has(userAns);
    setSpellingResult(isCorrect ? 'correct' : 'wrong');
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
      const targetItem = filteredDeckList[safeIndex];
      const entry = targetItem.entry;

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
        segments.push({
          text: spelled,
          lang: 'en-US',
          label: '拼讀字母',
          rateMultiplier: 0.9,
        });
      }

      const zhSummary = entry.definitions
        ?.slice(0, 2)
        .map((d) => `${formatPosForSpeech(d.pos)}，${d.meaning_zh}`)
        .join('；');

      if (zhSummary) {
        segments.push({ text: zhSummary, lang: 'zh-TW', label: '中文釋義' });
      }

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
            if (commutePlayingRef.current) {
              playCommuteWordAt(safeIndex + 1);
            }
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
    [
      filteredDeckList,
      commuteSpellLetters,
      commuteReadExample,
      commuteRate,
      stopCommutePlayer,
      triggerToast,
    ]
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
      if (!match) {
        return <span key={idx}>{part}</span>;
      }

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
            onClick={() => executeLookup(baseWord)}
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

  return (
    <main className="min-h-screen bg-[#F2F6FA] text-slate-800 pb-24 selection:bg-sky-200 selection:text-sky-950">
      {/* 柔霧藍毛玻璃頂部導覽列 */}
      <header className="bg-[#F2F6FA]/88 backdrop-blur-xl border-b border-sky-200/70 sticky top-0 z-20 shadow-[0_2px_16px_rgba(14,116,144,0.04)]">
        <div className="max-w-3xl mx-auto px-2.5 sm:px-4 py-3 flex items-center justify-between gap-1.5">
          <div
            onClick={() => {
              stopCommutePlayer();
              setTab('dict');
            }}
            className="flex items-center gap-2 cursor-pointer select-none group shrink-0"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white flex items-center justify-center shadow-sm shadow-sky-600/20 group-hover:scale-105 transition-transform">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div className="hidden lg:block">
              <h1 className="font-bold text-sm text-slate-900 tracking-tight leading-none">
                學測 AI 辭典
              </h1>
              <p className="text-[10px] text-sky-600/80 mt-0.5 font-medium">
                GSAT Smart Learning
              </p>
            </div>
          </div>

          <nav className="flex bg-sky-100/80 p-1 rounded-2xl border border-sky-200/50 overflow-x-auto">
            <button
              onClick={() => {
                stopCommutePlayer();
                setTab('dict');
              }}
              className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all shrink-0 ${
                tab === 'dict'
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-slate-600 hover:text-sky-800'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" /> 查字典
            </button>

            <button
              onClick={() => {
                stopCommutePlayer();
                setTab('vocab7000');
              }}
              className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all shrink-0 ${
                tab === 'vocab7000'
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-slate-600 hover:text-sky-800'
              }`}
            >
              <Award className="w-3.5 h-3.5" /> 7000字
            </button>

            <button
              onClick={() => {
                stopCommutePlayer();
                setTab('confusable');
              }}
              className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all shrink-0 ${
                tab === 'confusable'
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-slate-600 hover:text-sky-800'
              }`}
            >
              <Scale className="w-3.5 h-3.5" /> 易混淆
            </button>

            <button
              onClick={() => {
                stopCommutePlayer();
                setTab('review');
                resetCardInteractionState();
              }}
              className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all shrink-0 ${
                tab === 'review'
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-slate-600 hover:text-sky-800'
              }`}
            >
              <Brain className="w-3.5 h-3.5" /> 背單字
              {dueCards.length > 0 && (
                <span className="px-1.5 py-0.2 text-[10px] font-bold rounded-full bg-rose-500 text-white">
                  {dueCards.length}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                stopCommutePlayer();
                setTab('story');
              }}
              className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all shrink-0 ${
                tab === 'story'
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-slate-600 hover:text-sky-800'
              }`}
            >
              <FileText className="w-3.5 h-3.5" /> AI短文
            </button>

            <button
              onClick={() => setTab('deck')}
              className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all shrink-0 ${
                tab === 'deck'
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-slate-600 hover:text-sky-800'
              }`}
            >
              <Library className="w-3.5 h-3.5" /> 單字本
              {totalDeckCount > 0 && (
                <span className="text-[10px] text-sky-600/80 font-normal hidden sm:inline">
                  ({totalDeckCount})
                </span>
              )}
            </button>
          </nav>

          {!isStandalone && (
            <button
              type="button"
              onClick={handleInstallClick}
              title="安裝到手機主畫面"
              className="p-2 rounded-xl bg-white border border-sky-200/80 text-sky-700 hover:bg-sky-50 text-xs font-medium flex items-center gap-1 shadow-2xs transition shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </header>

      {enrichingProgress && (
        <div className="bg-gradient-to-r from-sky-600 to-blue-600 text-white text-xs py-1.5 px-4 text-center flex items-center justify-center gap-2 shadow-xs">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>
            正在背景高速並發補齊完整文法、搭配詞與同反義詞（{enrichingProgress.done}/
            {enrichingProgress.total}）...
          </span>
        </div>
      )}

      <div className="max-w-2xl mx-auto px-4 pt-6">
        {/* ==================== 分頁一：查字典 ＋ 拍照 OCR 抓字 ==================== */}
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
                  className="w-full pl-11 pr-9 py-3 bg-white border border-sky-200/90 rounded-2xl shadow-[0_4px_20px_rgba(14,116,144,0.04)] focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 transition text-slate-800 placeholder:text-slate-400"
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
                className="px-3.5 py-3 bg-white border border-sky-200/90 text-sky-700 hover:bg-sky-50 hover:border-sky-300 font-medium rounded-2xl shadow-[0_4px_20px_rgba(14,116,144,0.04)] transition shrink-0 flex items-center gap-1.5 active:scale-[0.98]"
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
                className="px-5 py-3 bg-gradient-to-r from-sky-500 to-blue-600 text-white font-medium rounded-2xl hover:opacity-95 disabled:opacity-40 shadow-sm shadow-sky-600/20 transition shrink-0 active:scale-[0.98]"
              >
                查詢
              </button>
            </form>

            {history.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-2">
                <span className="text-xs text-slate-400 shrink-0 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-sky-500" /> 最近：
                </span>
                {history.map((wordItem) => (
                  <button
                    key={wordItem}
                    onMouseEnter={() => prefetchWord(wordItem)}
                    onClick={() => executeLookup(wordItem)}
                    className={`px-3 py-1 rounded-full text-xs border transition shrink-0 ${
                      currentEntry?.word.toLowerCase() === wordItem
                        ? 'bg-sky-600 border-sky-600 text-white font-medium shadow-2xs'
                        : 'bg-white border-sky-200/80 text-slate-600 hover:border-sky-400 hover:text-sky-700'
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
                <button
                  type="button"
                  onClick={() => setOcrError('')}
                  className="text-rose-500 hover:text-rose-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {ocrLoading && (
              <div className="mb-6 bg-white rounded-3xl border border-sky-200 shadow-[0_8px_30px_rgba(14,116,144,0.06)] p-6 text-center space-y-3">
                <Loader2 className="w-8 h-8 text-sky-600 animate-spin mx-auto" />
                <p className="text-sm font-bold text-slate-800">
                  正在掃描圖片並萃取出學測核心單字...
                </p>
                <p className="text-xs text-slate-400">
                  AI 正在分析上下文語意與 Level 3–6 字彙分級
                </p>
              </div>
            )}

            {!ocrLoading && ocrResult && (
              <section className="mb-6 bg-white rounded-3xl border border-sky-200/90 shadow-[0_8px_30px_rgba(14,116,144,0.06)] overflow-hidden">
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
                      <p className="text-sm font-semibold text-slate-800 mt-1.5">
                        {ocrResult.summary_zh}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setOcrResult(null);
                      setOcrPreviewUrl(null);
                    }}
                    className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-white/80 shrink-0"
                    title="關閉 OCR 結果"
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
                            setOcrSelectedKeys((prev) => ({
                              ...prev,
                              [key]: !prev[key],
                            }));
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
                                <span className="font-bold text-base text-slate-900">
                                  {item.word}
                                </span>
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
                                {alreadyInDeck && (
                                  <span className="text-[11px] text-teal-700 font-medium">
                                    · 已在單字本
                                  </span>
                                )}
                              </div>

                              <p className="text-sm text-slate-700 mt-1">
                                {item.context_meaning_zh}
                              </p>

                              {item.example_from_text && (
                                <p className="text-xs text-slate-400 italic mt-1 line-clamp-2">
                                  “{item.example_from_text}”
                                </p>
                              )}
                            </div>
                          </div>

                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-1 shrink-0"
                          >
                            <button
                              type="button"
                              onClick={() => speak(item.word)}
                              className="p-1.5 text-slate-400 hover:text-sky-600 rounded-lg hover:bg-white"
                              title="發音"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => executeLookup(item.word)}
                              className="px-2.5 py-1 text-xs font-medium text-sky-700 bg-white border border-sky-200 rounded-xl hover:bg-sky-50 inline-flex items-center gap-0.5"
                            >
                              詳解
                              <ArrowUpRight className="w-3 h-3" />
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
                      <BookmarkPlus className="w-4 h-4" />
                      批量加入單字本（{selectedOcrCount} 字）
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
              <div className="bg-white rounded-3xl shadow-[0_8px_30px_rgba(14,116,144,0.06)] border border-sky-100 p-6 sm:p-8 space-y-6">
                <div className="flex justify-between items-center border-b border-sky-50 pb-5">
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                        {query}
                      </h2>
                      <button
                        type="button"
                        onClick={() => speak(query)}
                        className="p-2 rounded-full bg-sky-100 text-sky-700 hover:bg-sky-200 transition"
                        title="先聽發音"
                      >
                        <Volume2 className="w-5 h-5" />
                      </button>
                    </div>
                    <p className="text-xs text-sky-600 flex items-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      正在彙整完整搭配詞、文法誤區、使用細節與同反義詞辨析...
                    </p>
                  </div>
                </div>
                <div className="space-y-3 animate-pulse">
                  <div className="h-4 w-24 bg-sky-100 rounded" />
                  <div className="h-5 w-3/4 bg-slate-200 rounded" />
                  <div className="h-5 w-2/3 bg-slate-100 rounded" />
                </div>
                <div className="grid grid-cols-2 gap-3 animate-pulse">
                  <div className="h-20 bg-sky-50/70 rounded-2xl" />
                  <div className="h-20 bg-sky-50/70 rounded-2xl" />
                </div>
              </div>
            )}

            {!loading && currentEntry && (
              <article className="bg-white rounded-3xl shadow-[0_10px_34px_rgba(14,116,144,0.06)] border border-sky-100 overflow-hidden">
                {/* 1. 頂部主資訊區 */}
                <div className="relative p-6 sm:p-8 bg-gradient-to-b from-sky-50/95 via-sky-50/35 to-white border-b border-sky-100/80 space-y-5">
                  {currentEntry.corrected_from && (
                    <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200/80 px-3.5 py-1.5 rounded-full inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      已自動從「<span className="line-through">{currentEntry.corrected_from}</span>」糾正拼寫
                    </div>
                  )}

                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 text-[11px] font-bold tracking-wider text-sky-600 uppercase">
                        <span className="w-5 h-5 rounded-md bg-sky-100 text-sky-700 inline-flex items-center justify-center">
                          1
                        </span>
                        基本資訊與核心釋義
                      </div>

                      <div className="flex items-center gap-3 mt-2">
                        <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                          {currentEntry.word}
                        </h2>
                        <button
                          onClick={() => speak(currentEntry.word)}
                          className="p-2.5 rounded-full bg-sky-100/90 text-sky-700 hover:bg-sky-200 active:scale-95 transition shadow-2xs"
                          title="美式發音"
                        >
                          <Volume2 className="w-5 h-5" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 mt-2.5">
                        {getPhonetic(currentEntry) && (
                          <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-600 font-mono text-xs sm:text-sm border border-slate-200/60">
                            KK {getPhonetic(currentEntry)}
                          </span>
                        )}
                        {currentEntry.ceec_level && (
                          <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200/70 rounded-lg text-xs font-semibold">
                            {currentEntry.ceec_level}
                          </span>
                        )}
                        {currentEntry.lemma &&
                          currentEntry.lemma.toLowerCase() !== currentEntry.word.toLowerCase() && (
                            <span className="px-2.5 py-0.5 bg-sky-100/70 text-sky-800 rounded-lg text-xs font-medium">
                              原型：{currentEntry.lemma}
                            </span>
                          )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => executeLookup(currentEntry.word, true)}
                        title="重新深度生成完整文法、搭配詞與同反義詞"
                        className={`flex items-center gap-1 px-3 py-2.5 rounded-2xl text-xs font-medium border transition active:scale-95 ${
                          isLegacyThinEntry(currentEntry)
                            ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                            : 'bg-white text-slate-600 border-sky-200/80 hover:bg-sky-50 hover:text-sky-700'
                        }`}
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>{isLegacyThinEntry(currentEntry) ? '升級詳解' : '重新生成'}</span>
                      </button>

                      <button
                        onClick={() => toggleDeckWord(currentEntry)}
                        className={`flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-sm font-medium transition active:scale-95 ${
                          deck[currentEntry.word.toLowerCase()]
                            ? 'bg-teal-50 text-teal-700 ring-1 ring-teal-200 hover:bg-teal-100'
                            : 'bg-gradient-to-r from-sky-500 to-blue-600 text-white hover:opacity-95 shadow-sm shadow-sky-600/20'
                        }`}
                      >
                        {deck[currentEntry.word.toLowerCase()] ? (
                          <>
                            <Check className="w-4 h-4" /> 已在單字本
                          </>
                        ) : (
                          <>
                            <BookmarkPlus className="w-4 h-4" /> 加入單字本
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* 核心詞性與釋義 */}
                  <div className="space-y-3 pt-1">
                    {currentEntry.definitions?.map((def, idx) => (
                      <div key={idx} className="flex items-start gap-3">
                        <span className="px-2.5 py-0.5 text-xs font-bold bg-sky-600 text-white rounded-md shrink-0 mt-0.5 shadow-2xs">
                          {def.pos}
                        </span>
                        <div className="space-y-0.5">
                          <p className="font-semibold text-base sm:text-lg text-slate-800 leading-snug">
                            {def.meaning_zh}
                          </p>
                          {def.usage_tip && (
                            <p className="text-xs text-slate-500">{def.usage_tip}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* 學測命題焦點 / 詞性變化 / 字根記憶 */}
                  {(currentEntry.exam_focus ||
                    currentEntry.word_forms ||
                    currentEntry.word_roots) && (
                    <div className="space-y-2 pt-1">
                      {currentEntry.exam_focus && (
                        <div className="text-xs sm:text-sm bg-sky-100/60 border border-sky-200/80 text-sky-950 px-4 py-3 rounded-2xl leading-relaxed flex items-start gap-2">
                          <Award className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-sky-900 mr-1.5">學測考點｜</span>
                            {currentEntry.exam_focus}
                          </div>
                        </div>
                      )}
                      {currentEntry.word_forms && (
                        <div className="text-xs sm:text-sm bg-[#F5F9FC] border border-sky-100 text-slate-700 px-4 py-3 rounded-2xl leading-relaxed">
                          <span className="font-semibold text-sky-900 mr-1.5">詞性家族｜</span>
                          {currentEntry.word_forms}
                        </div>
                      )}
                      {currentEntry.word_roots && (
                        <div className="text-xs sm:text-sm bg-indigo-50/55 border border-indigo-200/70 text-indigo-950 px-4 py-3 rounded-2xl leading-relaxed flex items-start gap-2">
                          <Sparkles className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-semibold text-indigo-900 mr-1.5">
                              字根記憶｜
                            </span>
                            {currentEntry.word_roots}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 下半部：搭配詞、文法誤區、使用情境、同反義詞、易混字、例句 */}
                <div className="p-6 sm:p-8 space-y-8">
                  {/* 2. 高頻搭配詞 */}
                  {currentEntry.collocations && currentEntry.collocations.length > 0 && (
                    <section className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                          <span className="w-5 h-5 rounded-md bg-sky-100 text-sky-700 text-xs inline-flex items-center justify-center">
                            2
                          </span>
                          高頻搭配與慣用語 (Collocations)
                        </h3>
                        <span className="text-[11px] text-slate-400">
                          共 {currentEntry.collocations.length} 組 · 寫作＆克漏字核心
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {currentEntry.collocations.map((col, i) => {
                          const phrase = typeof col === 'string' ? col : col.phrase;
                          const meaning = typeof col === 'string' ? '' : col.meaning_zh;
                          const exampleEn = typeof col === 'string' ? '' : col.example_en;
                          const exampleZh = typeof col === 'string' ? '' : col.example_zh;
                          return (
                            <div
                              key={i}
                              onClick={() => executeLookup(phrase)}
                              className="group p-3.5 rounded-2xl bg-[#F7FAFC] hover:bg-sky-50/90 border border-sky-100 hover:border-sky-300 cursor-pointer transition flex items-start justify-between gap-2 shadow-2xs"
                            >
                              <div className="min-w-0 space-y-1">
                                <p className="font-bold text-sm text-slate-900 group-hover:text-sky-700 leading-snug">
                                  {phrase}
                                </p>
                                {meaning && (
                                  <p className="text-xs font-medium text-sky-800/90">{meaning}</p>
                                )}
                                {exampleEn && (
                                  <p className="text-[11px] text-slate-500 italic leading-relaxed">
                                    {exampleEn}
                                  </p>
                                )}
                                {exampleZh && (
                                  <p className="text-[11px] text-slate-400">{exampleZh}</p>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  speak(
                                    (exampleEn || phrase).replace(/\+\s*[A-Za-z/-]+/g, '')
                                  );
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
                  )}

                  {/* 3. 核心文法與常見誤區 */}
                  {currentEntry.grammar_usage && currentEntry.grammar_usage.length > 0 && (
                    <section className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                          <span className="w-5 h-5 rounded-md bg-amber-100/90 text-amber-800 text-xs inline-flex items-center justify-center">
                            3
                          </span>
                          文法考點與常見誤區 (Grammar & Traps)
                        </h3>
                        <span className="text-[11px] text-slate-400">
                          共 {currentEntry.grammar_usage.length} 條考點
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {currentEntry.grammar_usage.map((item, i) => {
                          if (typeof item === 'string') {
                            return (
                              <div
                                key={i}
                                className="p-3.5 rounded-2xl bg-amber-50/50 border border-amber-200/75 text-xs sm:text-sm text-slate-800 leading-relaxed flex items-start gap-2.5"
                              >
                                <span className="w-5 h-5 rounded-full bg-amber-200/70 text-amber-900 text-[11px] font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                                  {i + 1}
                                </span>
                                <span>{getGrammarRuleSummary(item)}</span>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={i}
                              className="p-4 rounded-2xl bg-amber-50/45 border border-amber-200/75 space-y-2"
                            >
                              <div className="flex items-start gap-2.5">
                                <span className="w-5 h-5 rounded-full bg-amber-200/80 text-amber-900 text-[11px] font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                                  {i + 1}
                                </span>
                                <div className="space-y-1 flex-1 min-w-0">
                                  {item.tag && (
                                    <span className="inline-block px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[11px] font-bold mb-0.5">
                                      {item.tag}
                                    </span>
                                  )}
                                  <p className="text-xs sm:text-sm text-slate-800 leading-relaxed font-medium">
                                    {item.rule}
                                  </p>
                                </div>
                              </div>

                              {(item.bad_example || item.good_example) && (
                                <div className="pl-7 space-y-1 text-xs">
                                  {item.bad_example && (
                                    <p className="px-2.5 py-1.5 rounded-xl bg-rose-50/80 border border-rose-200/70 text-rose-800">
                                      <span className="font-bold mr-1">❌ 誤用：</span>
                                      <span className="line-through opacity-85">
                                        {item.bad_example}
                                      </span>
                                    </p>
                                  )}
                                  {item.good_example && (
                                    <p className="px-2.5 py-1.5 rounded-xl bg-teal-50/80 border border-teal-200/70 text-teal-900 flex items-center justify-between gap-2">
                                      <span>
                                        <span className="font-bold mr-1">✅ 正確：</span>
                                        {item.good_example}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => speak(item.good_example!)}
                                        className="text-teal-600 hover:text-teal-800 shrink-0"
                                        title="朗讀正確例句"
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
                    </section>
                  )}

                  {/* 4. 使用情境與語用提醒 */}
                  {currentEntry.usage_notes && currentEntry.usage_notes.length > 0 && (
                    <section className="space-y-3">
                      <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                        <span className="w-5 h-5 rounded-md bg-indigo-50 text-indigo-700 text-xs inline-flex items-center justify-center">
                          4
                        </span>
                        使用情境與語域提醒 (Usage Notes)
                      </h3>
                      <ul className="space-y-2 bg-indigo-50/40 border border-indigo-200/60 rounded-2xl p-4">
                        {currentEntry.usage_notes.map((note, i) => (
                          <li
                            key={i}
                            className="text-xs sm:text-sm text-slate-700 leading-relaxed flex items-start gap-2.5"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-2 shrink-0" />
                            <span>{note}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {/* 5. 同意字與反義字 */}
                  {((currentEntry.synonyms && currentEntry.synonyms.length > 0) ||
                    (currentEntry.antonyms && currentEntry.antonyms.length > 0)) && (
                    <section className="space-y-4">
                      <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                        <span className="w-5 h-5 rounded-md bg-teal-50 text-teal-700 text-xs inline-flex items-center justify-center">
                          5
                        </span>
                        同意字辨析與反義字對照 (Synonyms & Antonyms)
                      </h3>

                      {currentEntry.synonyms && currentEntry.synonyms.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-xs font-semibold text-teal-700">
                            同／近義替換字（共 {currentEntry.synonyms.length} 個，點擊可查詢）：
                          </p>
                          <div className="space-y-2.5">
                            {currentEntry.synonyms.map((syn, i) => (
                              <div
                                key={i}
                                className="p-3.5 rounded-2xl bg-teal-50/45 hover:bg-teal-50/80 border border-teal-200/65 text-sm transition space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <button
                                      onMouseEnter={() => prefetchWord(syn.word)}
                                      onClick={() => executeLookup(syn.word)}
                                      className="font-extrabold text-teal-800 hover:text-teal-600 inline-flex items-center gap-0.5"
                                    >
                                      {syn.word}
                                      <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
                                    </button>
                                    {syn.level && (
                                      <span className="px-1.5 py-0.5 rounded bg-white text-teal-700 border border-teal-200 text-[10px] font-bold">
                                        {syn.level}
                                      </span>
                                    )}
                                    {syn.meaning_zh && (
                                      <span className="px-2 py-0.5 rounded-md bg-teal-100/80 text-teal-900 text-xs font-medium">
                                        {syn.meaning_zh}
                                      </span>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => speak(syn.word)}
                                    className="p-1 text-teal-600/70 hover:text-teal-700 rounded-lg hover:bg-white/80"
                                    title="發音"
                                  >
                                    <Volume2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                                <p className="text-slate-700 text-xs sm:text-sm leading-relaxed">
                                  {syn.nuance}
                                </p>
                                {syn.example_en && (
                                  <p className="text-xs text-teal-900/75 italic bg-white/70 px-2.5 py-1.5 rounded-xl border border-teal-100">
                                    例：{syn.example_en}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {currentEntry.antonyms && currentEntry.antonyms.length > 0 && (
                        <div className="space-y-2 pt-1">
                          <p className="text-xs font-semibold text-rose-700">
                            反義字對照（共 {currentEntry.antonyms.length} 個，點擊可查詢）：
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {currentEntry.antonyms.map((ant, i) => (
                              <div
                                key={i}
                                onMouseEnter={() => prefetchWord(ant.word)}
                                onClick={() => executeLookup(ant.word)}
                                className="p-3.5 rounded-2xl bg-rose-50/50 hover:bg-rose-50 border border-rose-200/70 hover:border-rose-300 cursor-pointer transition space-y-1"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-bold text-sm text-rose-900 inline-flex items-center gap-0.5">
                                      {ant.word}
                                      <ArrowUpRight className="w-3 h-3 opacity-60" />
                                    </span>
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
                                      speak(ant.word);
                                    }}
                                    className="p-1 text-rose-400 hover:text-rose-700 rounded-lg hover:bg-white/80"
                                    title="發音"
                                  >
                                    <Volume2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                                {ant.nuance && (
                                  <p className="text-xs text-slate-600 leading-relaxed">
                                    {ant.nuance}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </section>
                  )}

                  {/* 6. 易混淆字速比 */}
                  {currentEntry.confusables && currentEntry.confusables.length > 0 && (
                    <section className="space-y-3">
                      <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                        <span className="w-5 h-5 rounded-md bg-purple-50 text-purple-700 text-xs inline-flex items-center justify-center">
                          6
                        </span>
                        形近／易混淆字對照 (Confusable Words)
                      </h3>
                      <div className="space-y-2">
                        {currentEntry.confusables.map((cf, i) => (
                          <div
                            key={i}
                            onMouseEnter={() => prefetchWord(cf.word)}
                            onClick={() => executeLookup(cf.word)}
                            className="p-3.5 rounded-2xl bg-purple-50/40 hover:bg-purple-50/80 border border-purple-200/60 cursor-pointer transition flex items-start justify-between gap-2"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-sm text-purple-900 inline-flex items-center gap-0.5">
                                  {cf.word}
                                  <ArrowUpRight className="w-3 h-3 opacity-60" />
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
                                speak(cf.word);
                              }}
                              className="p-1 text-purple-400 hover:text-purple-700 rounded-lg hover:bg-white shrink-0"
                              title="發音"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* 7. 學測級實戰例句 */}
                  {getExamples(currentEntry).length > 0 && (
                    <section className="space-y-3">
                      <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                        <span className="w-5 h-5 rounded-md bg-blue-100 text-blue-700 text-xs inline-flex items-center justify-center">
                          {currentEntry.confusables && currentEntry.confusables.length > 0 ? 7 : 6}
                        </span>
                        學測級實戰例句 (Example Sentences)
                      </h3>
                      <div className="space-y-3">
                        {getExamples(currentEntry).map((ex, i) => (
                          <div
                            key={i}
                            className="p-4 rounded-2xl bg-[#F7FAFC] border border-sky-100 space-y-1.5 hover:border-sky-200 transition"
                          >
                            {ex.tag && (
                              <span className="inline-block px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[10px] font-bold">
                                {ex.tag}
                              </span>
                            )}
                            <p className="text-sm sm:text-base text-slate-800 leading-relaxed flex items-start justify-between gap-3">
                              <span>{ex.en}</span>
                              <button
                                onClick={() => speak(ex.en)}
                                className="p-1.5 text-slate-400 hover:text-sky-600 rounded-lg hover:bg-white shrink-0"
                                title="朗讀例句"
                              >
                                <Volume2 className="w-4 h-4" />
                              </button>
                            </p>
                            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                              {ex.zh}
                            </p>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              </article>
            )}

            {!loading && !currentEntry && !error && !ocrResult && !ocrLoading && (
              <div className="space-y-4">
                {deckStats.total > 0 && (
                  <div className="grid grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setTab('deck')}
                      className="bg-white rounded-2xl border border-sky-100 p-3.5 text-left hover:border-sky-300 transition shadow-2xs"
                    >
                      <p className="text-[11px] text-slate-400 font-medium">單字本收錄</p>
                      <p className="text-xl font-extrabold text-slate-900 mt-0.5">
                        {deckStats.total} <span className="text-xs font-normal text-slate-400">字</span>
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTab('review');
                        resetCardInteractionState();
                      }}
                      className="bg-white rounded-2xl border border-sky-100 p-3.5 text-left hover:border-sky-300 transition shadow-2xs"
                    >
                      <p className="text-[11px] text-slate-400 font-medium">今日待複習</p>
                      <p
                        className={`text-xl font-extrabold mt-0.5 ${
                          deckStats.due > 0 ? 'text-rose-600' : 'text-teal-600'
                        }`}
                      >
                        {deckStats.due} <span className="text-xs font-normal text-slate-400">字</span>
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTab('deck')}
                      className="bg-white rounded-2xl border border-sky-100 p-3.5 text-left hover:border-sky-300 transition shadow-2xs"
                    >
                      <p className="text-[11px] text-slate-400 font-medium">已熟記字彙</p>
                      <p className="text-xl font-extrabold text-sky-700 mt-0.5">
                        {deckStats.mastered}{' '}
                        <span className="text-xs font-normal text-slate-400">字</span>
                      </p>
                    </button>
                  </div>
                )}

                <div className="bg-white rounded-3xl border border-sky-100 shadow-[0_8px_30px_rgba(14,116,144,0.04)] p-10 text-center space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-50 to-blue-100 text-sky-600 flex items-center justify-center mx-auto">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-slate-800 font-semibold text-base">
                      輸入單字查詢，或拍下考卷批量抓字
                    </p>
                    <p className="text-xs text-slate-400">
                      完整提供 5–7 組搭配詞、文法誤區 ❌→✅、使用情境、4–6 個同意字與反義字對照
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    {['addicted', 'adapt', 'alleviate', 'take for granted'].map((sample) => (
                      <button
                        key={sample}
                        onMouseEnter={() => prefetchWord(sample)}
                        onClick={() => executeLookup(sample)}
                        className="px-3.5 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-medium transition"
                      >
                        {sample}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* ==================== 分頁二：大考中心 7000 單字分級推薦 ==================== */}
        {tab === 'vocab7000' && (
          <div className="space-y-4">
            <div className="flex gap-1.5 overflow-x-auto pb-1">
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
                        ? 'bg-sky-600 border-sky-600 text-white shadow-sm shadow-sky-600/20'
                        : 'bg-white border-sky-100 text-slate-700 hover:border-sky-300'
                    }`}
                  >
                    <div className="text-xs font-bold">{group.shortLabel}</div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        isSelected ? 'text-sky-100' : 'text-slate-400'
                      }`}
                    >
                      已收 {collectedInGroup}/{groupItems.length}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="bg-white rounded-3xl border border-sky-100 shadow-[0_8px_30px_rgba(14,116,144,0.05)] p-5 sm:p-6 space-y-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg font-bold text-slate-900">{activeLevelMeta.label}</h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200/80 text-xs font-semibold">
                    {activeLevelMeta.targetBadge}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
                  {activeLevelMeta.description}
                </p>
              </div>

              <div className="space-y-3 pt-1 border-t border-sky-50">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="text-slate-500">
                    本級別收錄進度：
                    <strong className="text-sky-700 ml-1">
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
                      className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 font-medium inline-flex items-center gap-1 transition"
                      title="重新打亂目前列表順序"
                    >
                      <Shuffle className="w-3 h-3" /> 洗牌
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
                          : Math.round(
                              (currentLevelStats.collected / currentLevelStats.total) * 100
                            )
                      }%`,
                    }}
                  />
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleBatchAddLevelWords}
                    className="flex-1 py-2.5 px-3.5 bg-gradient-to-r from-sky-500 to-blue-600 text-white text-xs sm:text-sm font-medium rounded-2xl hover:opacity-95 shadow-sm inline-flex items-center justify-center gap-1.5 transition"
                  >
                    <BookmarkPlus className="w-4 h-4" />
                    隨機收藏 10 個未收錄單字
                  </button>

                  <button
                    type="button"
                    disabled={loadingMore7000}
                    onClick={handleGenerateMore7000Words}
                    className="py-2.5 px-4 bg-sky-50 text-sky-700 border border-sky-200/90 hover:bg-sky-100 text-xs sm:text-sm font-medium rounded-2xl disabled:opacity-50 inline-flex items-center justify-center gap-1.5 transition shrink-0"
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
              <div className="bg-white rounded-3xl border border-sky-100 p-10 text-center space-y-3">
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
                            : 'bg-white border-sky-100 shadow-[0_2px_10px_rgba(14,116,144,0.03)] hover:border-sky-300'
                      }`}
                    >
                      <div
                        onClick={() => executeLookup(item.word)}
                        className="flex-1 cursor-pointer min-w-0"
                      >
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
                          title="發音"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => executeLookup(item.word)}
                          className="px-2.5 py-1.5 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-xl inline-flex items-center gap-0.5 transition"
                        >
                          詳解
                          <ArrowUpRight className="w-3 h-3" />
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

        {/* ==================== 分頁三：學測高頻易混淆字＆動詞片語辨析特訓 ==================== */}
        {tab === 'confusable' && (
          <div className="space-y-4">
            <div className="bg-white rounded-3xl border border-sky-100 shadow-[0_8px_30px_rgba(14,116,144,0.05)] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Scale className="w-5 h-5 text-sky-600" />
                    易混淆字＆動詞片語辨析特訓
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    攻克學測詞彙題與克漏字最愛考的形近字與家族片語陷阱
                  </p>
                </div>

                <div className="flex bg-sky-50 p-1 rounded-xl border border-sky-100">
                  <button
                    type="button"
                    onClick={() => setConfusableSubTab('cards')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                      confusableSubTab === 'cards'
                        ? 'bg-white text-sky-700 shadow-2xs'
                        : 'text-slate-600 hover:text-sky-800'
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
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                      confusableSubTab === 'quiz'
                        ? 'bg-white text-sky-700 shadow-2xs'
                        : 'text-slate-600 hover:text-sky-800'
                    }`}
                  >
                    5 題快問快答
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-sky-50">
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
                        if (confusableSubTab === 'quiz') {
                          startConfusableDrill(nextCat);
                        }
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                        confusableFilter === cat.id
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-[#F7FAFC] text-slate-600 border-sky-100 hover:border-sky-300'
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
                      title="重新洗牌題組"
                    >
                      <Shuffle className="w-3.5 h-3.5" /> 洗牌
                    </button>
                    <button
                      type="button"
                      disabled={loadingMoreConfusable}
                      onClick={handleGenerateMoreConfusable}
                      className="px-3.5 py-1.5 rounded-xl bg-sky-50 text-sky-700 border border-sky-200/90 hover:bg-sky-100 text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50 transition"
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
                    className="px-3.5 py-1.5 rounded-xl bg-sky-50 text-sky-700 border border-sky-200/90 hover:bg-sky-100 text-xs font-medium inline-flex items-center gap-1.5 transition"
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
                      className="bg-white rounded-3xl border border-sky-100 shadow-[0_8px_30px_rgba(14,116,144,0.04)] overflow-hidden"
                    >
                      <div className="p-5 bg-gradient-to-r from-sky-50/90 to-white border-b border-sky-100 space-y-2.5">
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
                              className="p-4 rounded-2xl bg-[#F7FAFC] border border-sky-100 space-y-2"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <button
                                    type="button"
                                    onClick={() => executeLookup(item.word)}
                                    className="font-extrabold text-base text-slate-900 hover:text-sky-700 inline-flex items-center gap-0.5"
                                  >
                                    {item.word}
                                    <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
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
                                    title="發音"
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
                                        <Check className="w-3 h-3" /> 已收
                                      </>
                                    ) : (
                                      <>
                                        <Plus className="w-3 h-3" /> 收錄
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
                                    title="朗讀例句"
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
              <div className="bg-white rounded-3xl border border-sky-100 shadow-[0_8px_30px_rgba(14,116,144,0.05)] p-5 sm:p-6 space-y-5">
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
                      <div
                        key={qIdx}
                        className="p-4 rounded-2xl bg-[#F7FAFC] border border-sky-100 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-sky-700">
                            第 {qIdx + 1} 題
                          </span>
                          {drillSubmitted && (
                            <span
                              className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                                isRight
                                  ? 'bg-teal-100 text-teal-800'
                                  : 'bg-rose-100 text-rose-700'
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

                            let btnClass =
                              'bg-white border-sky-100 text-slate-700 hover:border-sky-300';
                            if (!drillSubmitted && isSelected) {
                              btnClass =
                                'bg-sky-600 border-sky-600 text-white font-semibold shadow-2xs';
                            } else if (drillSubmitted) {
                              if (isCorrectOpt) {
                                btnClass =
                                  'bg-teal-50 border-teal-400 text-teal-800 font-bold';
                              } else if (isSelected && !isCorrectOpt) {
                                btnClass =
                                  'bg-rose-50 border-rose-400 text-rose-700 line-through';
                              } else {
                                btnClass = 'bg-white/60 border-slate-100 text-slate-400';
                              }
                            }

                            return (
                              <button
                                key={oIdx}
                                type="button"
                                disabled={drillSubmitted}
                                onClick={() =>
                                  setDrillAnswers((prev) => ({ ...prev, [qIdx]: opt }))
                                }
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
                            <p className="text-[11px] text-sky-600 font-semibold">
                              考點題組：{q.groupTitle}
                            </p>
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
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-2xl border border-sky-100 shadow-[0_4px_20px_rgba(14,116,144,0.03)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex bg-sky-50 p-1 rounded-xl border border-sky-100">
                  <button
                    onClick={() => {
                      setReviewMode('flip');
                      resetCardInteractionState();
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                      reviewMode === 'flip'
                        ? 'bg-white text-sky-700 shadow-2xs'
                        : 'text-slate-600 hover:text-sky-800'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" /> 經典翻卡
                  </button>
                  <button
                    onClick={() => {
                      setReviewMode('spelling');
                      resetCardInteractionState();
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                      reviewMode === 'spelling'
                        ? 'bg-white text-sky-700 shadow-2xs'
                        : 'text-slate-600 hover:text-sky-800'
                    }`}
                  >
                    <Keyboard className="w-3.5 h-3.5" /> 拼寫填空
                  </button>
                </div>

                <div className="text-xs text-slate-500 font-medium">
                  已複習 <span className="text-sky-600 font-bold">{sessionReviewed}</span> · 剩餘{' '}
                  <span className="text-slate-800 font-bold">{dueCards.length}</span> 字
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
              <div className="bg-white rounded-3xl shadow-[0_8px_30px_rgba(14,116,144,0.05)] border border-sky-100 p-6 sm:p-8 min-h-[410px] flex flex-col justify-between">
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
                    <p className="text-slate-400 text-sm font-mono">
                      {getPhonetic(activeReview.entry)}
                    </p>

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
                          <div className="max-w-md mx-auto text-sm bg-[#F7FAFC] p-3.5 rounded-2xl border border-sky-100 text-slate-700 leading-relaxed">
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
                      <div className="p-4 rounded-2xl bg-[#F7FAFC] border border-sky-100 space-y-1.5 text-center">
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
                                  <span className="text-xs ml-2 opacity-80">
                                    （你的輸入：{spellingInput}）
                                  </span>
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
                        <h2 className="text-3xl font-extrabold text-slate-900">
                          {activeReview.entry.word}
                        </h2>
                        <p className="text-xs font-mono text-slate-400 mt-0.5">
                          {getPhonetic(activeReview.entry)}
                        </p>
                      </div>
                    )}

                    <div className="pt-4 border-t border-sky-100 text-left space-y-3.5">
                      {activeReview.entry.definitions?.map((d, i) => (
                        <div key={i} className="text-base">
                          {d.pos && (
                            <span className="px-2 py-0.5 text-xs font-bold bg-sky-600 text-white rounded mr-2">
                              {d.pos}
                            </span>
                          )}
                          <span className="font-semibold text-slate-800">{d.meaning_zh}</span>
