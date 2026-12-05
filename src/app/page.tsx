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
}

interface AntonymItem {
  word: string;
  meaning_zh: string;
  nuance?: string;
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
  word_forms?: string;
  definitions: Definition[];
  collocations?: (CollocationItem | string)[];
  synonyms?: SynonymItem[];
  antonyms?: AntonymItem[];
  grammar_usage?: (GrammarRuleItem | string)[];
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

const CACHE_KEY = 'ai_dict_cache_v4';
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
  const exCount = getExamples(entry).length;
  return colCount < 3 || synCount < 2 || gramCount < 2 || exCount < 2 || !entry.word_forms;
}

function getGrammarSummary(item: GrammarRuleItem | string): string {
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
    if (!force && existingCached) {
      setCurrentEntry(existingCached);
      updateHistory(existingCached.word.toLowerCase());
      return;
    }

    setLoading(true);
    try {
      const data = await fetchWordEntry(normalized, force);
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
            // ignore background enrich failures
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

  // ==================== 7000 單字 ====================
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

  // ==================== 易混淆字與動詞片語 ====================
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

  // ==================== OCR ====================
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

  // ==================== FSRS 複習 ====================
  const dueCards = useMemo(() => {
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

  // ==================== 單字本與通勤播放 ====================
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
            {[
              { id: 'dict', label: '查字典', icon: BookOpen },
              { id: 'vocab7000', label: '7000字', icon: Award },
              { id: 'confusable', label: '易混淆', icon: Scale },
              { id: 'review', label: '背單字', icon: Brain, badge: dueCards.length },
              { id: 'story', label: 'AI短文', icon: FileText },
              { id: 'deck', label: '單字本', icon: Library, count: totalDeckCount },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.id !== 'deck') stopCommutePlayer();
                    setTab(item.id as typeof tab);
                    if (item.id === 'review') resetCardInteractionState();
                  }}
                  className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all shrink-0 ${
                    active ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-600 hover:text-sky-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {item.label}
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span className="px-1.5 py-0.2 text-[10px] font-bold rounded-full bg-rose-500 text-white">
                      {item.badge}
                    </span>
                  )}
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span className="text-[10px] text-sky-600/80 font-normal hidden sm:inline">
                      ({item.count})
                    </span>
                  )}
                </button>
              );
            })}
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
            正在背景高速並發補齊完整 5 大區塊解析（{enrichingProgress.done}/{enrichingProgress.total}）...
          </span>
        </div>
      )}

      <div className="max-w-2xl mx-auto px-4 pt-6">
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
                  className="w-full pl-11 pr-9 py-3 bg-white border border-sky-200/90 rounded-2xl shadow-[0_4px_20px_rgba(14,116,144,0.04)] focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 transition text-slate-800 placeholder:text-slate-400"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    classNa
