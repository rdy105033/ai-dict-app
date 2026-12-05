'use client';

import React, { useState } from 'react';
import {
  Volume2,
  BookmarkPlus,
  Check,
  Sparkles,
  ArrowUpRight,
  RefreshCw,
  Award,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Plus,
  Loader2,
  Copy,
} from 'lucide-react';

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

export function getPhonetic(entry: WordEntry): string {
  return entry.phonetic_kk || entry.phonetic_us || '';
}

export function getExamples(entry: WordEntry): ExampleSentence[] {
  if (entry.examples && entry.examples.length > 0) return entry.examples;
  return entry.definitions?.[0]?.examples || [];
}

export function getGrammarSummary(item: GrammarRuleItem | string): string {
  return typeof item === 'string' ? item : item.rule;
}

export function isLegacyThinEntry(entry: WordEntry): boolean {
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

export default function WordDetailCard({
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
      // clipboard blocked or unsupported
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <article className="animate-fade-up bg-white rounded-3xl shadow-[0_14px_44px_-12px_rgba(14,116,144,0.12)] border border-slate-200/80 overflow-hidden">
      {/* 頂部質感漸層飾條 */}
      <div className="h-1.5 w-full bg-gradient-to-r from-sky-400 via-blue-600 to-indigo-500" />

      {/* ==================== 1. 基本資訊 ==================== */}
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

          {/* 動作按鈕區 */}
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

        {/* 快速章節跳轉錨點列 */}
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
                              <ArrowUpRight className="w-3 h-3 opacity-60" />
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
              <div className="h-20 rounded-2xl bg-amber-50/50 border border-amber-100" />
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
