// ============================================================================
// SUPABASE EDGE FUNCTION: grade-speaking
// Chấm & sửa bài nói IELTS Speaking Part 1 bằng Gemini Multimodal (nghe trực tiếp
// file ghi âm + đối chiếu transcript) theo Bảng tiêu chí chính thức:
//   IELTS Speaking Band Descriptors (Band 0 – Band 9, 4 tiêu chí đồng trọng số 25%):
//   1. Fluency and coherence (FC)
//   2. Lexical resource (LR)
//   3. Grammatical range and accuracy (GRA)
//   4. Pronunciation (P)
//   Overall Band Score = trung bình cộng 4 tiêu chí làm tròn tới bước 0.5 gần nhất
//   (quy tắc IELTS chính thức: .25 -> .5, .75 -> lên band nguyên tiếp theo).
//
// Triển khai trên Supabase Dashboard (dự án IELTS Listening: plqpsxcvdwhtclokwafy):
// 1. Edge Functions -> Secrets:
//    - GEMINI_API_KEYS = <nhiều API key cách nhau bằng dấu phẩy hoặc xuống dòng để tự xoay vòng khi hết quota>
//    - GEMINI_API_KEY  = <API key mặc định (vẫn hỗ trợ 1 key hoặc nhiều key cách nhau bằng dấu phẩy)>
//    - (Tùy chọn) GEMINI_API_KEY_1 .. GEMINI_API_KEY_20
//    - CRON_SECRET     = <chuỗi bí mật dùng cho pg_cron>
// 2. Edge Functions -> grade-speaking -> Dán toàn bộ nội dung file này -> Deploy.
// 3. Tắt "Verify JWT with legacy secret" trong tab Settings / Details của grade-speaking.
// ============================================================================

import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

const AUDIO_BUCKET = "speaking-recordings";
const RELEASE_DELAY_HOURS = 6;
const MAX_STUDENT_GRADES_PER_QUESTION = 5;
const MAX_AUTO_RETRIES = 20;
const STALE_GRADING_MS = 3 * 60 * 1000;
const MAX_INLINE_AUDIO_BYTES = 14 * 1024 * 1024;
const GEMINI_TRANSCRIBE_TIMEOUT_MS = 60 * 1000;
const GEMINI_GRADE_TIMEOUT_MS = 50 * 1000;
const STORAGE_DOWNLOAD_TIMEOUT_MS = 15 * 1000;
const QUEUE_TIME_BUDGET_MS = 115 * 1000;

function getRetryCooldownMs(retryCount: number): number {
  if (retryCount <= 2) return 60 * 1000;
  if (retryCount <= 5) return 180 * 1000;
  return 600 * 1000;
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function promiseWithTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timeout (${Math.round(timeoutMs / 1000)}s)`)), timeoutMs);
      })
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" }
  });
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x4000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function repairInterleavedWebmBytes(u8: Uint8Array, ebmlOff: number): Uint8Array | null {
  if (!u8 || ebmlOff < 0 || ebmlOff >= u8.length - 16) return null;
  const clusterOffsets: number[] = [];
  for (let i = ebmlOff; i <= u8.length - 12; i++) {
    if (u8[i] === 0x1f && u8[i + 1] === 0x43 && u8[i + 2] === 0xb6 && u8[i + 3] === 0x75) {
      clusterOffsets.push(i);
    }
  }
  if (clusterOffsets.length < 2) {
    return ebmlOff > 0 ? u8.slice(ebmlOff) : null;
  }

  const parseCluster = (start: number, end: number) => {
    let p = start + 4;
    const sb = u8[p];
    let sLen = 1;
    for (let bit = 0x80; bit > 0 && !(sb & bit); bit >>= 1) sLen++;
    p += sLen;
    if (p >= end || u8[p] !== 0xe7) return null;
    const tcLen = u8[p + 1] & 0x7f;
    if (tcLen === 0 || tcLen > 6 || p + 2 + tcLen > end) return null;
    let tc = 0;
    for (let k = 0; k < tcLen; k++) tc = tc * 256 + u8[p + 2 + k];
    const headerEnd = p + 2 + tcLen;
    const headerBytes = u8.slice(start, headerEnd);
    const blocks: Array<{ relTc: number; bytes: Uint8Array }> = [];
    let q = headerEnd;
    while (q < end) {
      if (u8[q] !== 0xa3) break;
      const b0 = u8[q + 1];
      let vLen = 1;
      let bSize = 0;
      if (b0 & 0x80) {
        vLen = 1;
        bSize = b0 & 0x7f;
      } else if (b0 & 0x40) {
        vLen = 2;
        bSize = ((b0 & 0x3f) << 8) | u8[q + 2];
      } else if (b0 & 0x20) {
        vLen = 3;
        bSize = ((b0 & 0x1f) << 16) | (u8[q + 2] << 8) | u8[q + 3];
      } else {
        break;
      }
      const dataStart = q + 1 + vLen;
      const blockEnd = dataStart + bSize;
      if (blockEnd > end || bSize < 4) break;
      const relTcRaw = (u8[dataStart + 1] << 8) | u8[dataStart + 2];
      const relTc = relTcRaw >= 0x8000 ? relTcRaw - 0x10000 : relTcRaw;
      blocks.push({ relTc, bytes: u8.slice(q, blockEnd) });
      q = blockEnd;
    }
    const lastRel = blocks.length > 0 ? Math.max(0, blocks[blocks.length - 1].relTc) : 0;
    return { start, tc, endTc: tc + lastRel, headerBytes, blocks };
  };

  const clusters: Array<{
    start: number;
    tc: number;
    endTc: number;
    headerBytes: Uint8Array;
    blocks: Array<{ relTc: number; bytes: Uint8Array }>;
  }> = [];
  for (let i = 0; i < clusterOffsets.length; i++) {
    const end = i + 1 < clusterOffsets.length ? clusterOffsets[i + 1] : u8.length;
    const c = parseCluster(clusterOffsets[i], end);
    if (c) clusters.push(c);
  }
  if (clusters.length < 2) {
    return ebmlOff > 0 ? u8.slice(ebmlOff) : null;
  }

  let hasInterleaving = false;
  for (let i = 1; i < clusters.length; i++) {
    const prev = clusters[i - 1];
    const curr = clusters[i];
    if (curr.tc < prev.tc || curr.tc < prev.endTc - 500 || curr.tc - prev.endTc > 10000) {
      hasInterleaving = true;
      break;
    }
  }
  if (!hasInterleaving) {
    return ebmlOff > 0 ? u8.slice(ebmlOff) : null;
  }

  const outParts: Uint8Array[] = [u8.slice(ebmlOff, clusters[0].start)];
  let expectedMinTc = clusters[0].tc;
  let expectedEndTc = clusters[0].tc;
  for (let i = 0; i < clusters.length; i++) {
    const c = clusters[i];
    const isSequential =
      i === 0 || (c.tc >= expectedMinTc && c.tc >= expectedEndTc - 500 && c.tc - expectedEndTc <= 10000);
    if (isSequential) {
      outParts.push(c.headerBytes);
      let lastRel = -1;
      for (const blk of c.blocks) {
        if (blk.relTc > lastRel) {
          outParts.push(blk.bytes);
          lastRel = blk.relTc;
        } else {
          break;
        }
      }
      if (i + 1 < clusters.length) {
        const nextC = clusters[i + 1];
        const nextIsForeign =
          nextC.tc < c.tc || nextC.tc < c.endTc - 500 || nextC.tc - c.endTc > 10000;
        if (nextIsForeign && nextC.blocks.length > 0) {
          for (const fBlk of nextC.blocks) {
            if (fBlk.relTc >= lastRel + 40 && fBlk.relTc <= lastRel + 90) {
              outParts.push(fBlk.bytes);
              lastRel = fBlk.relTc;
            }
          }
        }
      }
      expectedMinTc = c.tc + 1;
      expectedEndTc = c.tc + Math.max(0, lastRel);
    }
  }

  const totalLen = outParts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const p of outParts) {
    out.set(p, pos);
    pos += p.length;
  }
  return out;
}

function toExactArrayBuffer(u8: Uint8Array): ArrayBuffer {
  return u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) as ArrayBuffer;
}

function trimCorruptedAudioPrefix(buffer: ArrayBuffer, fallbackMime: string): { buffer: ArrayBuffer; mimeType: string } {
  const u8 = new Uint8Array(buffer);
  if (u8.length < 16) return { buffer, mimeType: fallbackMime };
  if (u8[0] === 0x1a && u8[1] === 0x45 && u8[2] === 0xdf && u8[3] === 0xa3) {
    const deinterleaved = repairInterleavedWebmBytes(u8, 0);
    return { buffer: deinterleaved ? toExactArrayBuffer(deinterleaved) : buffer, mimeType: "audio/webm" };
  }
  if (u8[4] === 0x66 && u8[5] === 0x74 && u8[6] === 0x79 && u8[7] === 0x70) {
    return { buffer, mimeType: "audio/mp4" };
  }
  const scanMax = Math.min(u8.length - 8, 262144);
  for (let i = 1; i <= scanMax; i++) {
    if (u8[i] === 0x1a && u8[i + 1] === 0x45 && u8[i + 2] === 0xdf && u8[i + 3] === 0xa3) {
      const deinterleaved = repairInterleavedWebmBytes(u8, i);
      return { buffer: deinterleaved ? toExactArrayBuffer(deinterleaved) : buffer.slice(i), mimeType: "audio/webm" };
    }
  }
  for (let i = 4; i <= scanMax; i++) {
    if (
      u8[i] === 0x66 &&
      u8[i + 1] === 0x74 &&
      u8[i + 2] === 0x79 &&
      u8[i + 3] === 0x70 &&
      u8[i - 4] === 0x00 &&
      u8[i - 3] === 0x00
    ) {
      return { buffer: buffer.slice(i - 4), mimeType: "audio/mp4" };
    }
  }
  return { buffer, mimeType: fallbackMime };
}

function resolveCleanAudioMimeType(audioPath: string, blobType?: string): string {
  const lowerType = String(blobType || "").toLowerCase().split(";")[0].trim();
  const lowerPath = String(audioPath || "").toLowerCase();
  if (lowerType.includes("mp4") || lowerType.includes("m4a") || lowerPath.endsWith(".mp4") || lowerPath.endsWith(".m4a")) {
    return "audio/mp4";
  }
  if (lowerType.includes("ogg") || lowerPath.endsWith(".ogg")) {
    return "audio/ogg";
  }
  if (lowerType.includes("wav") || lowerPath.endsWith(".wav")) {
    return "audio/wav";
  }
  if (lowerType.includes("mpeg") || lowerType.includes("mp3") || lowerPath.endsWith(".mp3")) {
    return "audio/mp3";
  }
  return "audio/webm";
}

interface Stage1AudioAnalysis {
  attempt_id?: string;
  recognized_transcript: string;
  has_english_speech: boolean;
  intelligibility?: string;
  hesitation_level?: string;
  pronunciation_notes_vi: string;
  fluency_notes_vi: string;
  pronunciation_band_estimate: number | null;
  fluency_band_estimate: number | null;
  pronunciation_fixes: Array<{ word: string; ipa: string; issue_vi: string }>;
}

function buildAudioTranscribePrompt(params: {
  topicTitle: string;
  promptText: string;
  durationSec: number;
}) {
  return `Bạn là chuyên gia phiên âm (Verbatim ASR) và giám khảo IELTS Speaking nghe trực tiếp tiêu chí Pronunciation & Fluency and coherence cho học viên Việt Nam.

NGỮ CẢNH THAM KHẢO (CHỈ dùng để viết đúng chính tả từ khóa nếu học viên thực sự nói, TUYỆT ĐỐI KHÔNG chép lại hay tự bịa nội dung từ đề bài):
- Chủ đề: ${params.topicTitle || "IELTS Speaking Part 1"}
- Đề bài: "${params.promptText || "(Không có đề bài)"}"
- Thời lượng ghi âm: ~${params.durationSec || 0} giây

NHIỆM VỤ BẮT BUỘC — CHỈ NGHE FILE ÂM THANH ĐÍNH KÈM:
1. "recognized_transcript": Chép NGUYÊN VĂN 100% (VERBATIM) từng từ tiếng Anh học viên thực sự nói từ giây đầu tiên đến giây cuối cùng của file ghi âm.
   - TUYỆT ĐỐI KHÔNG sửa lỗi ngữ pháp, KHÔNG viết lại câu cho mượt, KHÔNG tóm tắt, KHÔNG bỏ sót bất kỳ ý/câu/đoạn nào.
   - Giữ nguyên lỗi nói thật, ngập ngừng, lặp từ và chỗ tự sửa; chỉ ghi "[inaudible]" ở đoạn thực sự mất tiếng/không thể nghe ra.
   - Nếu toàn bộ file im lặng, chỉ có tiếng ồn hoặc hoàn toàn không có tiếng Anh thì đặt "recognized_transcript": "" và "has_english_speech": false.
2. "intelligibility": chọn 1 mức phản ánh đúng thực tế nghe được: "clear" (rõ ràng, dễ hiểu), "mostly_clear" (phần lớn dễ hiểu, đôi chỗ hơi mờ), "partly_unclear" (khó nghe ở nhiều cụm), hoặc "unclear" (hầu như không hiểu/không có tiếng Anh).
3. "hesitation_level": chọn 1 mức: "very_low" (rất trôi chảy, hầu như không ngập ngừng), "low" (ít ngập ngừng, nhịp đều), "moderate" (có ngập ngừng/tự sửa rõ khi tìm từ hoặc ngữ pháp), hoặc "high" (ngập ngừng nhiều, ngắt quãng/lặp lại thường xuyên).
4. "pronunciation_notes_vi": 2–3 câu tiếng Việt mô tả trực tiếp theo IELTS Pronunciation Band Descriptor: độ rõ âm đơn lẻ/phonemes & âm cuối cố hữu của từ gốc, độ dễ hiểu (intelligibility), khả năng phân cụm (chunking), nhịp điệu (rhythm/stress-timing), trọng âm từ/câu, ngữ điệu (intonation), nối âm (connected speech), và mức ảnh hưởng của giọng vùng miền (accent). BỎ QUA hoàn toàn đuôi chia động từ "-s/-es/-ed".
5. "fluency_notes_vi": 2–3 câu tiếng Việt mô tả trực tiếp theo IELTS Fluency and coherence Band Descriptor: tốc độ nói, khả năng giữ mạch nói (ability to keep going), tần suất & nguyên nhân ngập ngừng (tìm ý content-related hay tìm từ/ngữ pháp mid-sentence), lặp từ và tự sửa lỗi (repetition / self-correction).
6. "pronunciation_band_estimate" và "fluency_band_estimate": số nguyên IELTS Band từ 0 đến 9 (0, 1, 2, 3, 4, 5, 6, 7, 8, 9) theo đúng IELTS Speaking Band Descriptors (đặt 0 nếu không có tiếng Anh).
7. "pronunciation_fixes": tối đa 6 từ thực sự phát âm sai âm vị (phonemes), sai trọng âm hoặc nuốt mất âm cuối CỐ HỮU của từ gốc (như nice, house, place, price, stress, relax...) làm giảm độ rõ chữ nghe được trong audio. BỎ QUA lỗi thiếu đuôi chia động từ "-s/-es/-ed". Mỗi từ chỉ ghi 1 lần. Nếu nghe rõ dễ hiểu hết thì trả [].

TRẢ VỀ DUY NHẤT 1 JSON HỢP LỆ (không bọc markdown):
{
  "has_english_speech": true,
  "recognized_transcript": "Chép nguyên văn toàn bộ lời nói tiếng Anh từ đầu đến cuối file âm thanh",
  "intelligibility": "clear | mostly_clear | partly_unclear | unclear",
  "hesitation_level": "very_low | low | moderate | high",
  "pronunciation_notes_vi": "Nhận xét ngắn gọn về phát âm, chunking, trọng âm, ngữ điệu nghe thực tế",
  "fluency_notes_vi": "Nhận xét ngắn gọn về độ trôi chảy, tốc độ, ngập ngừng, lặp từ, tự sửa nghe thực tế",
  "pronunciation_band_estimate": 6,
  "fluency_band_estimate": 6,
  "pronunciation_fixes": [
    {
      "word": "từ phát âm chưa chuẩn",
      "ipa": "/US IPA/",
      "issue_vi": "Mô tả ngắn lỗi phát âm/trọng âm và mẹo đọc chuẩn"
    }
  ]
}`;
}

interface ReferenceSample {
  b1_model?: string;
  b2_model?: string;
  b1_vocab?: string[];
  b2_vocab?: string[];
  topic_vocab?: string[];
}

const COURSE_DATA_URL =
  Deno.env.get("SPEAKING_DATA_URL") ||
  "https://english-nana.github.io/Ielts_speaking.listening/data/speaking-part1-data.js";
const COURSE_BANK_TTL_MS = 30 * 60 * 1000;
let courseSampleBankCache: {
  byQuestionId: Map<string, ReferenceSample>;
  byTopicId: Map<string, string[]>;
  loadedAt: number;
} | null = null;
let courseBankInFlight: Promise<void> | null = null;

function stripHtmlTags(raw: unknown): string {
  return String(raw || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeReferenceSample(raw: unknown): ReferenceSample | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const cleanArr = (val: unknown, max = 12): string[] =>
    Array.isArray(val)
      ? Array.from(new Set(val.map(v => stripHtmlTags(v)).filter(Boolean))).slice(0, max)
      : [];
  const sample: ReferenceSample = {
    b1_model: stripHtmlTags(obj.b1_model).slice(0, 700),
    b2_model: stripHtmlTags(obj.b2_model).slice(0, 900),
    b1_vocab: cleanArr(obj.b1_vocab, 10),
    b2_vocab: cleanArr(obj.b2_vocab, 10),
    topic_vocab: cleanArr(obj.topic_vocab, 16)
  };
  const hasAny =
    Boolean(sample.b1_model) ||
    Boolean(sample.b2_model) ||
    (sample.b1_vocab?.length || 0) > 0 ||
    (sample.b2_vocab?.length || 0) > 0 ||
    (sample.topic_vocab?.length || 0) > 0;
  return hasAny ? sample : null;
}

async function ensureCourseSampleBankLoaded(): Promise<void> {
  const now = Date.now();
  if (courseSampleBankCache && now - courseSampleBankCache.loadedAt < COURSE_BANK_TTL_MS) {
    return;
  }
  if (courseBankInFlight) {
    await courseBankInFlight;
    return;
  }
  courseBankInFlight = (async () => {
    try {
      const res = await fetchWithTimeout(COURSE_DATA_URL, { method: "GET" }, 5000);
      if (!res.ok) return;
      const text = await res.text();
      const match = text.match(/window\.SPEAKING_TOPICS\s*=\s*(\[[\s\S]*?\n\s*\]);/);
      if (!match) return;
      const topics = JSON.parse(match[1]);
      if (!Array.isArray(topics)) return;

      const byQuestionId = new Map<string, ReferenceSample>();
      const byTopicId = new Map<string, string[]>();

      for (const topic of topics) {
        if (!topic || typeof topic !== "object") continue;
        const topicId = String(topic.id || "").trim();
        const topicVocabSet = new Set<string>();
        const questions = Array.isArray(topic.questions) ? topic.questions : [];
        for (const q of questions) {
          if (!q || typeof q !== "object") continue;
          const qId = String(q.id || "").trim();
          const b1 = q.levels?.b1 || {};
          const b2 = q.levels?.b2 || {};
          const b1Model = stripHtmlTags(b1.modelAnswer);
          const b2Model = stripHtmlTags(b2.modelAnswer);
          const b1Vocab = Array.isArray(b1.vocab)
            ? b1.vocab.map((v: Record<string, unknown>) => stripHtmlTags(v?.word)).filter(Boolean)
            : [];
          const b2Vocab = Array.isArray(b2.vocab)
            ? b2.vocab.map((v: Record<string, unknown>) => stripHtmlTags(v?.word)).filter(Boolean)
            : [];
          for (const w of [...b2Vocab, ...b1Vocab]) topicVocabSet.add(w);
          if (qId && (b1Model || b2Model || b1Vocab.length > 0 || b2Vocab.length > 0)) {
            byQuestionId.set(qId, {
              b1_model: b1Model,
              b2_model: b2Model,
              b1_vocab: b1Vocab.slice(0, 10),
              b2_vocab: b2Vocab.slice(0, 10)
            });
          }
        }
        if (topicId && topicVocabSet.size > 0) {
          const topicVocabList = Array.from(topicVocabSet).slice(0, 18);
          byTopicId.set(topicId, topicVocabList);
          for (const q of questions) {
            const qId = String(q?.id || "").trim();
            if (!qId) continue;
            const existing = byQuestionId.get(qId);
            if (existing) {
              const own = new Set([...(existing.b1_vocab || []), ...(existing.b2_vocab || [])].map(s => s.toLowerCase()));
              existing.topic_vocab = topicVocabList.filter(w => !own.has(w.toLowerCase())).slice(0, 12);
            }
          }
        }
      }

      courseSampleBankCache = { byQuestionId, byTopicId, loadedAt: Date.now() };
    } catch (_e) {
      // Fail silently so network hiccups never block grading
    } finally {
      courseBankInFlight = null;
    }
  })();
  await courseBankInFlight;
}

async function resolveCourseReferenceSample(
  questionId: string,
  topicId: string,
  overrideSample?: ReferenceSample | null
): Promise<ReferenceSample | null> {
  if (overrideSample) return overrideSample;
  await ensureCourseSampleBankLoaded();
  if (!courseSampleBankCache) return null;
  const qSample = courseSampleBankCache.byQuestionId.get(questionId);
  if (qSample) return qSample;
  const tVocab = courseSampleBankCache.byTopicId.get(topicId);
  if (tVocab && tVocab.length > 0) {
    return { topic_vocab: tVocab };
  }
  return null;
}

function buildSpeakingGradingPrompt(params: {
  topicId: string;
  questionId: string;
  topicTitle: string;
  promptText: string;
  spokenTranscript: string;
  durationSec: number;
  targetLevel: string;
  hasAudio: boolean;
  audioAnalysis?: Stage1AudioAnalysis | null;
  referenceSample?: ReferenceSample | null;
}) {
  const practiceTabLabel = String(params.targetLevel || "B1").toUpperCase() === "B2" ? "Band 6.5" : "Band 4.5";
  const wordCount = String(params.spokenTranscript || "")
    .replace(/\[inaudible\]/gi, " ")
    .trim()
    .split(/\s+/)
    .filter(w => /[a-zA-Z]/.test(w)).length;

  const audioObs = params.audioAnalysis;
  const audioContextNote =
    params.hasAudio && audioObs
      ? `BƯỚC 1 ĐÃ NGHE TRỰC TIẾP FILE GHI ÂM THẬT CỦA HỌC VIÊN (~${params.durationSec || 0} giây · ~${wordCount} từ) VÀ GHI NHẬN:
- Độ dễ hiểu (Intelligibility): ${audioObs.intelligibility || "(chưa phân loại)"} | Mức ngập ngừng (Hesitation): ${audioObs.hesitation_level || "(chưa phân loại)"}
- Pronunciation nghe thực tế: ${audioObs.pronunciation_notes_vi || "(Không có ghi chú riêng)"} ${audioObs.pronunciation_band_estimate !== null ? `(ước lượng IELTS Band ${audioObs.pronunciation_band_estimate})` : ""}
- Fluency nghe thực tế: ${audioObs.fluency_notes_vi || "(Không có ghi chú riêng)"} ${audioObs.fluency_band_estimate !== null ? `(ước lượng IELTS Band ${audioObs.fluency_band_estimate})` : ""}
- Các từ phát âm chưa chuẩn nghe thấy: ${
          audioObs.pronunciation_fixes.length > 0
            ? audioObs.pronunciation_fixes.map(p => `${p.word} (${p.ipa || ""}): ${p.issue_vi}`).join(" | ")
            : "Không phát hiện từ phát âm sai gây khó hiểu."
        }
- BẮT BUỘC bám sát ghi nhận nghe thực tế này cho tiêu chí Pronunciation & Fluency and coherence (không tự bịa thêm lỗi phát âm không có trong ghi nhận, và không chấm chênh lệch phi lý so với band ước lượng nghe thực tế).`
      : `CẢNH BÁO: Không đọc được file âm thanh gốc, hệ thống chỉ có transcript văn bản sơ bộ từ trình duyệt (~${params.durationSec || 0} giây · ~${wordCount} từ):
- Dựa vào transcript văn bản, độ dài/mạch diễn đạt và thời lượng nói để ước lượng thận trọng, khách quan tiêu chí Fluency and coherence và Pronunciation (KHÔNG chấm phóng đại lên Band 7–9 cho Pronunciation khi chưa nghe trực tiếp audio).`;

  const ref = params.referenceSample;
  const courseRefLines: string[] = [];
  if (ref) {
    if (ref.b1_model) courseRefLines.push(`- Câu trả lời mẫu Band 4.5 trên trang web: "${ref.b1_model}"`);
    if (ref.b1_vocab && ref.b1_vocab.length > 0) {
      courseRefLines.push(`- Từ vựng & cụm từ Band 4.5 trong bài học: ${ref.b1_vocab.join(", ")}`);
    }
    if (ref.b2_model) courseRefLines.push(`- Câu trả lời mẫu Band 6.5 trên trang web: "${ref.b2_model}"`);
    if (ref.b2_vocab && ref.b2_vocab.length > 0) {
      courseRefLines.push(`- Từ vựng & cụm từ Band 6.5 trong bài học: ${ref.b2_vocab.join(", ")}`);
    }
    if (ref.topic_vocab && ref.topic_vocab.length > 0) {
      courseRefLines.push(`- Từ vựng/cụm tự nhiên khác cùng chủ đề trên trang web: ${ref.topic_vocab.join(", ")}`);
    }
  }
  const courseReferenceBlock =
    courseRefLines.length > 0
      ? `\nTÀI LIỆU BÀI MẪU & KHO TỪ VỰNG CHÍNH THỨC CỦA KHÓA HỌC CHO CÂU HỎI / CHỦ ĐỀ NÀY (CHỈ DÙNG ĐỂ GỢI Ý NÂNG CẤP TỰ NHIÊN & VIẾT PHẦN MẪU — TUYỆT ĐỐI KHÔNG ÉP HỌC VIÊN PHẢI NÓI GIỐNG HỆT BÀI MẪU HAY TRỪ ĐIỂM KHI HỌC VIÊN DÙNG Ý KHÁC):\n${courseRefLines.join("\n")}\n`
      : "";

  return `Bạn là giám khảo chấm thi IELTS Speaking chính thức (Certified IELTS Examiner) và là giáo viên hướng dẫn tận tâm, kỹ lưỡng, công tâm, giàu tính xây dựng dành cho học viên Việt Nam.

THÔNG TIN BÀI NÓI:
- Phần thi: IELTS Speaking Part 1 (Interview — trả lời tự nhiên, mạch lạc về bản thân và chủ đề quen thuộc, thường 2–4 câu, ~20–45 giây / ~30–80 từ)
- Chủ đề: ${params.topicTitle || "IELTS Speaking Part 1"}
- Câu hỏi của giám khảo: "${params.promptText || "(Không có câu hỏi)"}"
- Tab bài mẫu học viên đang mở: ${practiceTabLabel} (CHỈ LÀ NGỮ CẢNH THAM KHẢO — TUYỆT ĐỐI KHÔNG DÙNG ĐỂ KHỐNG CHẾ HAY ÉP BAND ĐIỂM)
- Thời lượng ghi âm: ${params.durationSec || 0} giây | Số từ ghi nhận: ${wordCount} từ
- Lời nói nguyên văn của học viên (VERBATIM TRANSCRIPT — TUYỆT ĐỐI KHÔNG THAY ĐỔI, KHÔNG THÊM BỚT):
"""
${params.spokenTranscript || ""}
"""
- Ghi nhận âm thanh: ${audioContextNote}
${courseReferenceBlock}

NGUYÊN TẮC CHẤM KỸ, CHÍNH XÁC & KHÁCH QUAN THEO IELTS SPEAKING BAND DESCRIPTORS (CỰC KỲ QUAN TRỌNG):
- Note (i): A candidate must fully fit the positive features of the descriptor at a particular level. (Thí sinh phải đáp ứng trọn vẹn các đặc điểm tích cực của mức band đó mới được trao mức band đó.)
- Note (ii): A candidate will be rated on their average performance across all criteria.
1. CHỐNG THIÊN LỆCH TRÌNH ĐỘ (ANTI-BIAS):
   - Tab bài mẫu "${practiceTabLabel}" KHÔNG PHẢI trình độ thật của học viên. Chấm 100% dựa trên bằng chứng thực tế trong bài nói (transcript + ghi nhận âm thanh).
   - Nếu bài nói thực sự đạt Band 7.0–8.5 dù đang mở tab Band 4.5, PHẢI chấm đúng Band 7.0–8.5. Ngược lại, nếu mở tab Band 6.5 nhưng chỉ dùng câu đơn cơ bản hoặc nhiều lỗi hệ thống, PHẢI chấm đúng Band 4.0–5.5.
2. CHỐNG THỔI PHỒNG ĐIỂM (ANTI-INFLATION) & PHẠT LẠC ĐỀ / QUÁ NGẮN:
   - KHÔNG nâng một bài chỉ dùng câu đơn giản, từ vựng lặp lại, phát triển ý mỏng lên Band 6.5–7.0+ chỉ vì nói trôi hoặc không mắc nhiều lỗi. Để đạt Band 6–7+, bài nói PHẢI thể hiện rõ: có kiểm soát cấu trúc câu phức (complex structures), vốn từ linh hoạt/collocations/tránh lặp từ, mở rộng ý có lý do + chi tiết/ví dụ rõ ràng, và phát âm/trôi chảy tương xứng.
   - Nếu câu trả lời quá cụt (< 15 từ), chỉ trả lời 1 câu ngắn không mở rộng hoặc lặp lại nguyên đề bài: Fluency and coherence tối đa Band 4.
   - Nếu trả lời LẠC ĐỀ hoàn toàn so với câu hỏi của giám khảo: Fluency and coherence tối đa Band 3 và điểm tổng không vượt quá Band 4.0.
3. CHỐNG DÌM ĐIỂM BẤT CÔNG (ANTI-DEFLATION):
   - KHÔNG trừ điểm chỉ vì bài Part 1 ngắn gọn đúng định dạng phỏng vấn (~30–80 từ): câu trả lời tự nhiên, trôi chảy, từ vựng linh hoạt/idiomatic, cấu trúc phức chính xác, phát âm rõ ràng HOÀN TOÀN có thể đạt Band 7.0 – 8.5+.
   - Ở Band 7–8, thí sinh VẪN ĐƯỢC PHÉP có một vài lỗi nhỏ không mang tính hệ thống (a few basic errors may persist / occasional inappropriacies) miễn không ảnh hưởng giao tiếp. KHÔNG hạ band quá khắt khe vì 1–2 lỗi vặt.
   - Giọng có âm sắc Việt nhẹ nhưng phát âm rõ âm, dễ hiểu, có chunking & trọng âm tốt vẫn hoàn toàn đạt Pronunciation Band 6–8. KHÔNG trừ điểm chỉ vì học viên không dùng câu chữ trong bài mẫu.

================================================================================
BẢNG TIÊU CHÍ CHÍNH THỨC: IELTS SPEAKING BAND DESCRIPTORS (4 TIÊU CHÍ × 25%)
Mỗi tiêu chí PHẢI chấm số nguyên từ 0 đến 9 (0, 1, 2, 3, 4, 5, 6, 7, 8, 9):
================================================================================

1. FLUENCY AND COHERENCE (fluency_coherence — 25%):
- Band 9: Fluent with only very occasional repetition or self-correction. Any hesitation that occurs is used only to prepare the content of the next utterance and not to find words or grammar. Speech is situationally appropriate and cohesive features are fully acceptable. Topic development is fully coherent and appropriately extended.
- Band 8: Fluent with only very occasional repetition or self-correction. Hesitation may occasionally be used to find words or grammar, but most will be content related. Topic development is coherent, appropriate and relevant.
- Band 7: Able to keep going and readily produce long turns without noticeable effort. Some hesitation, repetition and/or self-correction may occur, often mid-sentence and indicate problems with accessing appropriate language. However, these will not affect coherence. Flexible use of spoken discourse markers, connectives and cohesive features.
- Band 6: Able to keep going and demonstrates a willingness to produce long turns. Coherence may be lost at times as a result of hesitation, repetition and/or self-correction. Uses a range of spoken discourse markers, connectives and cohesive features though not always appropriately.
- Band 5: Usually able to keep going, but relies on repetition and self-correction to do so and/or on slow speech. Hesitations are often associated with mid-sentence searches for fairly basic lexis and grammar. Overuse of certain discourse markers, connectives and other cohesive features. More complex speech usually causes disfluency but simpler language may be produced fluently.
- Band 4: Unable to keep going without noticeable pauses. Speech may be slow with frequent repetition. Often self-corrects. Can link simple sentences but often with repetitious use of connectives. Some breakdowns in coherence.
- Band 3: Frequent, sometimes long, pauses occur while candidate searches for words. Limited ability to link simple sentences and go beyond simple responses to questions. Frequently unable to convey basic message.
- Band 2: Lengthy pauses before nearly every word. Isolated words may be recognisable but speech is of virtually no communicative significance.
- Band 1: Essentially none. Speech is totally incoherent.
- Band 0: Does not attend / no English speech.

2. LEXICAL RESOURCE (lexical_resource — 25%):
- Band 9: Total flexibility and precise use in all contexts. Sustained use of accurate and idiomatic language.
- Band 8: Wide resource, readily and flexibly used to discuss all topics and convey precise meaning. Skilful use of less common and idiomatic items despite occasional inaccuracies in word choice and collocation. Effective use of paraphrase as required.
- Band 7: Resource flexibly used to discuss a variety of topics. Some ability to use less common and idiomatic items and an awareness of style and collocation is evident though inappropriacies occur. Effective use of paraphrase as required.
- Band 6: Resource sufficient to discuss topics at length. Vocabulary use may be inappropriate but meaning is clear. Generally able to paraphrase successfully.
- Band 5: Resource sufficient to discuss familiar and unfamiliar topics but there is limited flexibility. Attempts paraphrase but not always with success.
- Band 4: Resource sufficient for familiar topics but only basic meaning can be conveyed on unfamiliar topics. Frequent inappropriacies and errors in word choice. Rarely attempts paraphrase.
- Band 3: Resource limited to simple vocabulary used primarily to convey personal information. Vocabulary inadequate for unfamiliar topics.
- Band 2: Very limited resource. Utterances consist of isolated words or memorised utterances. Little communication possible without the support of mime or gesture.
- Band 1: No resource bar a few isolated words. No communication possible.
- Band 0: Does not attend / no English speech.

3. GRAMMATICAL RANGE AND ACCURACY (grammatical_range_accuracy — 25%):
- Band 9: Structures are precise and accurate at all times, apart from 'mistakes' characteristic of native speaker speech.
- Band 8: Wide range of structures, flexibly used. The majority of sentences are error free. Occasional inappropriacies and non-systematic errors occur. A few basic errors may persist.
- Band 7: A range of structures flexibly used. Error-free sentences are frequent. Both simple and complex sentences are used effectively despite some errors. A few basic errors persist.
- Band 6: Produces a mix of short and complex sentence forms and a variety of structures with limited flexibility. Though errors frequently occur in complex structures, these rarely impede communication.
- Band 5: Basic sentence forms are fairly well controlled for accuracy. Complex structures are attempted but these are limited in range, nearly always contain errors and may lead to the need for reformulation.
- Band 4: Can produce basic sentence forms and some short utterances are error-free. Subordinate clauses are rare and, overall, turns are short, structures are repetitive and errors are frequent.
- Band 3: Basic sentence forms are attempted but grammatical errors are numerous except in apparently memorised utterances.
- Band 2: No evidence of basic sentence forms.
- Band 1: No rateable language unless memorised.
- Band 0: Does not attend / no English speech.

4. PRONUNCIATION (pronunciation — 25%):
- Band 9: Uses a full range of phonological features to convey precise and/or subtle meaning. Flexible use of features of connected speech is sustained throughout. Can be effortlessly understood throughout. Accent has no effect on intelligibility.
- Band 8: Uses a wide range of phonological features to convey precise and/or subtle meaning. Can sustain appropriate rhythm. Flexible use of stress and intonation across long utterances, despite occasional lapses. Can be easily understood throughout. Accent has minimal effect on intelligibility.
- Band 7: Displays all the positive features of band 6, and some, but not all, of the positive features of band 8.
- Band 6: Uses a range of phonological features, but control is variable. Chunking is generally appropriate, but rhythm may be affected by a lack of stress-timing and/or a rapid speech rate. Some effective use of intonation and stress, but this is not sustained. Individual words or phonemes may be mispronounced but this causes only occasional lack of clarity. Can generally be understood throughout without much effort.
- Band 5: Displays all the positive features of band 4, and some, but not all, of the positive features of band 6.
- Band 4: Uses some acceptable phonological features, but the range is limited. Produces some acceptable chunking, but there are frequent lapses in overall rhythm. Attempts to use intonation and stress, but control is limited. Individual words or phonemes are frequently mispronounced, causing lack of clarity. Understanding requires some effort and there may be patches of speech that cannot be understood.
- Band 3: Displays some features of band 2, and some, but not all, of the positive features of band 4.
- Band 2: Uses few acceptable phonological features (possibly because sample is insufficient). Overall problems with delivery impair attempts at connected speech. Individual words and phonemes are mainly mispronounced and little meaning is conveyed. Often unintelligible.
- Band 1: Can produce occasional individual words and phonemes that are recognisable, but no overall meaning is conveyed. Unintelligible.
- Band 0: Does not attend / no English speech.

================================================================================
QUY TẮC TÍNH ĐIỂM & NHẬN XÉT BẮT BUỘC:
================================================================================
1. CÔNG THỨC TÍNH ĐIỂM IELTS CHÍNH THỨC:
   - Chấm 4 điểm thành phần là SỐ NGUYÊN (0 đến 9) vào "criterion_scores":
     * fluency_coherence (0–9)
     * lexical_resource (0–9)
     * grammatical_range_accuracy (0–9)
     * pronunciation (0–9)
   - "overall_band" = trung bình cộng 4 tiêu chí trên, làm tròn tới bước 0.5 gần nhất theo chuẩn IELTS chính thức:
     * phần thập phân .25 làm tròn LÊN .5 (VD: 6.25 -> 6.5)
     * phần thập phân .75 làm tròn LÊN band nguyên kế tiếp (VD: 6.75 -> 7.0)
   - "estimated_band" = "Band " + overall_band với 1 chữ số thập phân (VD: "Band 5.5", "Band 6.0", "Band 6.5", "Band 7.0").
2. QUY TẮC CHỈ LỖI PHÁT ÂM, NGỮ PHÁP & DẪN CHỨNG:
   - BỎ QUA HOÀN TOÀN lỗi thiếu hoặc phát âm thiếu đuôi chia động từ "-s", "-es", "-ed" (vẫn lưu ý nhẹ nhàng final sound cố hữu của từ gốc như nice, house, place, price, stress, relax...).
   - Tính theo DẠNG LỖI — cùng 1 từ/lỗi lặp lại chỉ liệt kê 1 lần, không trừ điểm cộng dồn.
   - CHẤM DỰA TRÊN BẰNG CHỨNG CỤ THỂ: Ở cả 4 mục trong "criteria", PHẢI trích dẫn/chỉ rõ dẫn chứng cụ thể từ chính bài nói của học viên (ví dụ: cụm câu phức học viên dùng được, lỗi cấu trúc/Vietlish cụ thể, chỗ mở rộng ý tốt hoặc còn chung chung) để học viên thấy rõ lý do đạt band đó.
3. PHONG CÁCH NHẬN XÉT XÂY DỰNG (CONSTRUCTIVE COACHING BẰNG TIẾNG VIỆT):
   - Ở cả 4 mục trong "criteria", mỗi mục viết 2–3 câu rõ ràng bằng tiếng Việt: (1) Đối chiếu trực tiếp với đặc điểm trong IELTS Band Descriptor kèm dẫn chứng từ bài nói + (2) Chỉ rõ cần bổ sung đặc điểm nào của band cao hơn kế tiếp để nâng điểm.
   - "next_level_tip": 1–2 câu lời khuyên hành động thực tế nhất để tăng thêm 0.5–1.0 band IELTS.
   - "language_corrections": Tối đa 6 mục THỰC SỰ GIÁ TRỊ. "category" thuộc 1 trong 4 nhãn: "Ngữ pháp", "Vietlish", "Từ vựng tự nhiên", hoặc "Nâng cấp diễn đạt".
     * QUY TẮC 1 — PHÂN BIỆT RÕ LỖI SAI THẬT VÀ CÂU NÓI ĐÚNG:
       + Rà soát kỹ từng câu trong VERBATIM TRANSCRIPT: nếu có lỗi sai rõ ràng về cấu trúc câu (thiếu chủ ngữ/động từ, sai động từ khuyết thiếu như "can makes", sai giới từ như "affect to", sai bị động như "get flood", sai mạo từ/danh từ số nhiều, lặp/rối câu...) hoặc lỗi dùng từ/Vietlish (chọn nhầm từ sai nghĩa/không tự nhiên) thì PHẢI liệt kê đầy đủ vào nhóm "Ngữ pháp" / "Vietlish" / "Từ vựng tự nhiên".
       + NẾU HỌC VIÊN NÓI ĐÚNG NGỮ PHÁP VÀ TỰ NHIÊN (ví dụ: "I want it to have large windows and plenty of natural light because I love a bright and comfortable living space"): TUYỆT ĐỐI KHÔNG BẮT LỖI, KHÔNG SỬA GƯỢNG ÉP những câu đã đúng và tự nhiên. Nếu cả bài sạch lỗi và diễn đạt đã tự nhiên, hãy mạnh dạn trả về "language_corrections": []!
     * QUY TẮC 2 — PHONG CÁCH VĂN NÓI ĐỜI THƯỜNG & BÁM SÁT TỪ VỰNG CỦA KHÓA HỌC KHI GỢI Ý "Nâng cấp diễn đạt":
       + CHỈ thêm mục "Nâng cấp diễn đạt" (tối đa 1–2 mục) khi câu của học viên thực sự quá đơn giản/lặp từ VÀ có cách nói tự nhiên hơn, gần gũi, dễ nói hơn **ưu tiên lấy trực tiếp từ từ vựng, cụm từ và cấu trúc trong BÀI MẪU CỦA KHÓA HỌC** ở trên (hoặc đúng phong cách giao tiếp đời thường Band 5.5–6.5 của trang web như: "I'd also love to...", "as long as", "plenty of natural light", "bright and welcoming", "feel at ease", "recharge my batteries", "a nice place to relax"...).
       + TUYỆT ĐỐI CẤM gợi ý kiểu văn viết học thuật, từ hoa mỹ, sáo rỗng hoặc khó phát âm trong Speaking Part 1 — CẤM tuyệt đối những cụm kiểu: "Ideally, it would feature...", "thrive in a bright and airy environment", "enhance my well-being", "foster", "facilitate", "a myriad of", "delve into", "indispensable", "exquisite", hay lời giải thích kiểu "mang tính học thuật hơn"! Part 1 là trò chuyện đời thường tự nhiên, KHÔNG phải văn viết học thuật.
     * "original" BẮT BUỘC COPY CHÍNH XÁC NGUYÊN VĂN TỪNG KÝ TỰ (2–10 từ, giữ đúng chính tả/lỗi sai gốc) từ VERBATIM TRANSCRIPT. Trong "explanation_vi", nếu là mục "Nâng cấp diễn đạt" thì PHẢI ghi rõ câu gốc của học viên đã đúng, đây chỉ là gợi ý cách diễn đạt tự nhiên hơn theo kho từ vựng của khóa học.
   - "idea_expansions": Tối đa 2 gợi ý mở rộng ý/chi tiết tự nhiên, ngắn gọn, dễ nói (ưu tiên dùng từ vựng/cấu trúc gần gũi từ bài mẫu của khóa học nếu hợp ý); nếu bài đã đủ ý tốt thì trả [].
   - "suggested_band" & "natural_spoken_version": Đặt "suggested_band" nhỉnh hơn overall_band khoảng 0.5–1.0 band (phổ biến là "Band 5.5", "Band 6.0", "Band 6.5" hoặc "Band 7.0", KHÔNG tự đẩy lên văn viết C2 khó đọc), rồi viết lại phiên bản hoàn chỉnh tự nhiên, dễ nói, giữ nguyên ý tưởng của học viên và ưu tiên lồng ghép các cụm từ/cấu trúc tự nhiên từ bài mẫu của khóa học (nếu có).
4. NẾU FILE GHI ÂM IM LẶNG HOẶC KHÔNG CÓ TIẾNG ANH:
   - Đặt "recognized_transcript": "", tất cả "criterion_scores" = 0, "overall_band": 0, "estimated_band": "Band 0.0", nhắc học viên kiểm tra micro và ghi âm lại.

TRẢ VỀ DUY NHẤT MỘT JSON HỢP LỆ (không bọc markdown ngoài JSON) theo đúng cấu trúc sau:
{
  "criterion_scores": {
    "fluency_coherence": 6,
    "lexical_resource": 6,
    "grammatical_range_accuracy": 6,
    "pronunciation": 6
  },
  "overall_band": 6.0,
  "estimated_band": "Band 6.0",
  "level_assessment": "Tóm tắt ngắn gọn 1 cụm về năng lực hiện tại (VD: Giao tiếp mạch lạc, vốn từ đủ dùng cho chủ đề quen thuộc)",
  "suggested_band": "Band 7.0",
  "overall_comment": "2-3 câu nhận xét tổng quan mang tính khích lệ và xây dựng bằng tiếng Việt: khen rõ điểm mạnh theo IELTS Band Descriptor trước, rồi nêu trọng tâm cần cải thiện để lên band tiếp theo.",
  "next_level_tip": "1-2 câu gợi ý cụ thể nhất giúp học viên tăng 0.5–1.0 band IELTS.",
  "criteria": {
    "fluency_coherence": "Nhận xét đối chiếu trực tiếp IELTS Band Descriptor về độ trôi chảy, ngập ngừng, lặp từ, tự sửa, từ nối và phát triển ý.",
    "lexical_resource": "Nhận xét đối chiếu trực tiếp IELTS Band Descriptor về độ rộng từ vựng, collocation, idiomatic items, khả năng paraphrase và lỗi Vietlish (nếu có).",
    "grammatical_range_accuracy": "Nhận xét đối chiếu trực tiếp IELTS Band Descriptor về độ đa dạng câu đơn/câu phức, tần suất câu đúng ngữ pháp (error-free sentences) và mức độ ảnh hưởng giao tiếp.",
    "pronunciation": "Nhận xét đối chiếu trực tiếp IELTS Band Descriptor về độ dễ hiểu, âm đơn lẻ, phân cụm (chunking), nhịp điệu (rhythm), trọng âm và ngữ điệu."
  },
  "pronunciation_fixes": [
    {
      "word": "từ phát âm chưa chuẩn",
      "ipa": "/phiên âm US IPA/",
      "issue_vi": "Mô tả nhẹ nhàng, dễ hiểu lỗi phát âm/trọng âm và mẹo đọc chuẩn"
    }
  ],
  "language_corrections": [
    {
      "id": 1,
      "original": "cụm từ gốc trong bài nói",
      "corrected": "cách diễn đạt chuẩn xác, tự nhiên hơn",
      "category": "Ngữ pháp | Vietlish | Từ vựng tự nhiên | Nâng cấp diễn đạt",
      "explanation_vi": "Giải thích ngắn gọn lý do và hiệu quả của cách diễn đạt mới"
    }
  ],
  "idea_expansions": [
    {
      "where_vi": "Phần có thể đào sâu thêm",
      "issue_vi": "Gợi ý mở rộng thêm chi tiết hoặc ví dụ để phát triển mạch ý tốt hơn",
      "suggested_en": "1-2 câu tiếng Anh mẫu tự nhiên",
      "meaning_vi": "Nghĩa tiếng Việt tương ứng"
    }
  ],
  "natural_spoken_version": "Phiên bản bài nói hoàn chỉnh, tự nhiên, giữ nguyên ý tưởng của học viên ở đúng mức suggested_band"
}`;
}

function roundIeltsOverallBand(score: number): number {
  if (!Number.isFinite(score)) return 0;
  const clamped = Math.max(0, Math.min(9, score));
  // Official IELTS rounding: .25 rounds up to .5, .75 rounds up to next whole band
  return Math.round(clamped * 2) / 2;
}

function parseIeltsCriterionBand(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const n = Number(val);
  if (!Number.isFinite(n)) return null;
  const clamped = Math.max(0, Math.min(9, n));
  return Math.round(clamped);
}

function formatIeltsBandLabel(score: number): string {
  const r = roundIeltsOverallBand(score);
  return `Band ${r.toFixed(1)}`;
}

function computeSuggestedIeltsBand(overallBand: number | null, rawSuggested: string): string {
  const m = String(rawSuggested || "").match(/([0-9](?:\.[05])?)/);
  if (m) {
    const parsed = roundIeltsOverallBand(Number(m[1]));
    if (parsed >= 4.0 && parsed <= 9.0) return `Band ${parsed.toFixed(1)}`;
  }
  if (overallBand !== null) {
    const bumped = Math.min(9.0, Math.max(5.0, roundIeltsOverallBand(overallBand + (overallBand >= 8.0 ? 0.5 : 1.0))));
    return `Band ${bumped.toFixed(1)}`;
  }
  return "Band 6.5";
}

function normalizeIeltsBandFromText(rawBand: string, rawAssess: string): string {
  const combined = `${rawBand || ""} ${rawAssess || ""}`;
  const m = combined.match(/band\s*([0-9](?:[.,][05])?)/i) || combined.match(/\b([0-9](?:[.,][05])?)\b/);
  if (m) {
    const num = Number(m[1].replace(",", "."));
    if (Number.isFinite(num) && num >= 0 && num <= 9) {
      return formatIeltsBandLabel(num);
    }
  }
  return "Band 5.0";
}

const PLURAL_DETERMINERS = new Set([
  "many", "two", "three", "four", "five", "some", "several", "few", "both",
  "these", "those", "all", "other", "different", "various", "lots", "lot"
]);

function isIgnoredVerbInflectionPronFix(word: string, issueVi: string): boolean {
  const wLower = String(word || "").trim().toLowerCase().replace(/[^a-z']/g, "");
  const issueLower = String(issueVi || "").toLowerCase();
  const mentionsVerbInflection =
    /(?:đuôi|âm cuối|phát âm thiếu|nuốt âm|quên)\s*(?:chữ\s*)?["']?-?(?:ed|es|s)["']?/.test(issueLower) &&
    /(?:chia động từ|động từ|quá khứ|ngôi thứ 3|chủ ngữ số ít|đuôi\s*["']?-?ed["']?|âm\s*["']?-?ed["']?)/.test(issueLower);
  if (mentionsVerbInflection) return true;
  if (
    wLower.endsWith("ed") &&
    /(?:đuôi\s*["']?-?ed["']?|thiếu\s*["']?-?ed["']?|âm\s*\/?[tdɪd]+\/?\s*cuối|chia\s*quá\s*khứ)/.test(issueLower)
  ) {
    return true;
  }
  return false;
}

function isIgnoredVerbInflectionFix(original: string, corrected: string, category: string, explanation: string): boolean {
  const expLower = String(explanation || "").toLowerCase();
  if (
    (expLower.includes("chia động từ") || expLower.includes("ngôi thứ 3") || expLower.includes("chủ ngữ số ít")) &&
    /(?:thêm|thiếu|quên|đuôi)\s*["']?-?(?:s|es|ed)["']?/.test(expLower)
  ) {
    return true;
  }
  if (!String(category || "").toLowerCase().includes("ngữ pháp")) return false;

  const cleanTokens = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9'\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean);

  const origWords = cleanTokens(original);
  const corrWords = cleanTokens(corrected);
  if (origWords.length === 0 || origWords.length !== corrWords.length) return false;

  let diffIdx = -1;
  for (let i = 0; i < origWords.length; i++) {
    if (origWords[i] !== corrWords[i]) {
      if (diffIdx !== -1) return false;
      diffIdx = i;
    }
  }
  if (diffIdx === -1) return false;

  const wOrig = origWords[diffIdx];
  const wCorr = corrWords[diffIdx];
  const isAddingVerbS =
    wCorr === wOrig + "s" ||
    wCorr === wOrig + "es" ||
    (wOrig.endsWith("y") && wCorr === wOrig.slice(0, -1) + "ies");
  const isAddingVerbEd =
    wCorr === wOrig + "ed" ||
    wCorr === wOrig + "d" ||
    (wOrig.endsWith("y") && wCorr === wOrig.slice(0, -1) + "ied");

  if (isAddingVerbEd && /(?:phát âm|đuôi\s*["']?-?ed["']?|chia động từ)/.test(expLower)) {
    return true;
  }

  if (!isAddingVerbS) return false;

  const prevWord = diffIdx > 0 ? origWords[diffIdx - 1] : "";
  if (PLURAL_DETERMINERS.has(prevWord)) return false;

  const singularSubjects = new Set([
    "he", "she", "it", "this", "that", "which", "who", "everyone", "everybody",
    "someone", "somebody", "nobody", "nothing", "everything", "weather", "mother",
    "father", "mom", "dad", "friend", "brother", "sister", "teacher", "music", "travel", "travelling"
  ]);
  return singularSubjects.has(prevWord);
}

function extractRawJsonObject(rawText: string): Record<string, unknown> {
  const trimmed = String(rawText || "").trim();
  const unfenced = trimmed
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const tryParse = (str: string): unknown => {
    try {
      return JSON.parse(str);
    } catch (_e) {
      return JSON.parse(str.replace(/,\s*([}\]])/g, "$1"));
    }
  };

  let parsed: unknown;
  try {
    parsed = tryParse(unfenced);
  } catch (_e) {
    const firstBrace = unfenced.indexOf("{");
    const lastBrace = unfenced.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      parsed = tryParse(unfenced.slice(firstBrace, lastBrace + 1));
    } else {
      throw _e;
    }
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Phản hồi AI không phải JSON object hợp lệ");
  }
  return parsed as Record<string, unknown>;
}

function normalizePronFixesList(rawList: unknown, limit = 6): Array<{ word: string; ipa: string; issue_vi: string }> {
  if (!Array.isArray(rawList)) return [];
  const seen = new Set<string>();
  const out: Array<{ word: string; ipa: string; issue_vi: string }> = [];
  for (const rawItem of rawList) {
    const p = (rawItem && typeof rawItem === "object" ? rawItem : {}) as Record<string, unknown>;
    const word = String(p.word || "").trim();
    const ipa = String(p.ipa || "").trim();
    const issue_vi = String(p.issue_vi || "").trim();
    if (!word || !issue_vi) continue;
    if (isIgnoredVerbInflectionPronFix(word, issue_vi)) continue;
    const normKey = word.toLowerCase().replace(/[^a-z0-9']/g, "");
    if (!normKey || seen.has(normKey)) continue;
    seen.add(normKey);
    out.push({ word, ipa, issue_vi });
    if (out.length >= limit) break;
  }
  return out;
}

function parseStage1AudioJson(rawText: string): Stage1AudioAnalysis {
  const obj = extractRawJsonObject(rawText);
  if (typeof obj.recognized_transcript !== "string") {
    throw new Error("Bước 1 thiếu trường recognized_transcript hợp lệ");
  }
  const transcript = obj.recognized_transcript.trim();
  const hasSpeech =
    typeof obj.has_english_speech === "boolean" ? obj.has_english_speech && transcript.length > 0 : transcript.length > 0;
  return {
    recognized_transcript: hasSpeech ? transcript : "",
    has_english_speech: hasSpeech,
    intelligibility: String(obj.intelligibility || "").trim(),
    hesitation_level: String(obj.hesitation_level || "").trim(),
    pronunciation_notes_vi: String(obj.pronunciation_notes_vi || "").trim(),
    fluency_notes_vi: String(obj.fluency_notes_vi || "").trim(),
    pronunciation_band_estimate: parseIeltsCriterionBand(obj.pronunciation_band_estimate),
    fluency_band_estimate: parseIeltsCriterionBand(obj.fluency_band_estimate),
    pronunciation_fixes: normalizePronFixesList(obj.pronunciation_fixes, 6)
  };
}

function extractGeminiCandidateText(geminiJson: Record<string, unknown>): string {
  const candidates = Array.isArray(geminiJson?.candidates) ? geminiJson.candidates : [];
  const firstCand = (candidates[0] && typeof candidates[0] === "object" ? candidates[0] : {}) as Record<string, unknown>;
  const finishReason = String(firstCand?.finishReason || "");
  const content = (firstCand?.content && typeof firstCand.content === "object" ? firstCand.content : {}) as Record<string, unknown>;
  const candParts = Array.isArray(content?.parts) ? content.parts : [];
  const nonThoughtText = candParts
    .filter((p: Record<string, unknown>) => !p?.thought && typeof p?.text === "string")
    .map((p: Record<string, unknown>) => String(p.text))
    .join("");
  const rawCandidate = nonThoughtText || String((candParts[0] as Record<string, unknown> | undefined)?.text || "");
  if (!String(rawCandidate).trim()) {
    throw new Error(`Phản hồi rỗng từ Gemini${finishReason ? ` (finishReason: ${finishReason})` : ""}`);
  }
  return rawCandidate;
}

const DEFAULT_GEMINI_MODEL = "gemini-3-flash-preview";
const KEY_DISABLED_COOLDOWN_MS = 30 * 60 * 1000;
const KEY_MODEL_404_COOLDOWN_MS = 30 * 60 * 1000;
const KEY_MODEL_429_RPM_COOLDOWN_MS = 65 * 1000;
const KEY_MODEL_429_RPD_COOLDOWN_MS = 5 * 60 * 1000;
const MODEL_503_COOLDOWN_MS = 15 * 1000;

// In-memory health & round-robin state (persisted across requests within the same Deno isolate)
const keyDisabledUntil = new Map<string, number>();
const keyModelCooldownUntil = new Map<string, number>();
const modelOverloadUntil = new Map<string, number>();
let rrKeyCursor = 0;

function parseApiKeyList(raw: string): string[] {
  return String(raw || "")
    .split(/[\s,;|\r\n]+/)
    .map(k => k.trim())
    .filter(k => k.length >= 20);
}

function loadGeminiApiKeys(): string[] {
  const keys: string[] = [];
  const append = (raw?: string) => {
    for (const k of parseApiKeyList(raw || "")) {
      if (!keys.includes(k)) keys.push(k);
    }
  };
  // Prioritize GEMINI_API_KEYS pool, then GEMINI_API_KEY, then numbered GEMINI_API_KEY_1..20
  append(Deno.env.get("GEMINI_API_KEYS"));
  append(Deno.env.get("GEMINI_API_KEY"));
  for (let i = 1; i <= 20; i++) {
    append(Deno.env.get(`GEMINI_API_KEY_${i}`));
  }
  return keys;
}

function getKeyModelCooldownKey(apiKey: string, modelName: string): string {
  return `${apiKey}::${modelName}`;
}

function buildGeminiGenerationConfig(
  modelName: string,
  opts: { temperature: number; maxOutputTokens: number; thinkingBudget: number; includeThinkingConfig?: boolean }
): Record<string, unknown> {
  const cfg: Record<string, unknown> = {
    temperature: opts.temperature,
    maxOutputTokens: opts.maxOutputTokens,
    responseMimeType: "application/json"
  };
  if (opts.includeThinkingConfig !== false) {
    const lower = String(modelName || "").toLowerCase();
    const isGemini3OrLatest =
      lower.includes("gemini-3") ||
      lower.includes("gemini-4") ||
      lower.includes("flash-latest") ||
      lower.includes("flash-lite-latest");
    const isGemini25 = lower.includes("2.5");
    if (isGemini3OrLatest) {
      const supportsMinimalLevel =
        lower.includes("flash-lite") || lower === "gemini-3-flash-preview";
      cfg.thinkingConfig = {
        thinkingLevel:
          opts.thinkingBudget <= 0 && supportsMinimalLevel
            ? "minimal"
            : opts.thinkingBudget >= 2048
              ? "medium"
              : "low"
      };
    } else if (isGemini25) {
      const isPro = lower.includes("-pro");
      cfg.thinkingConfig = {
        thinkingBudget: isPro ? Math.max(128, opts.thinkingBudget) : Math.max(0, opts.thinkingBudget)
      };
    }
  }
  return cfg;
}

function parseModelJson(rawText: string): Record<string, unknown> {
  const obj = extractRawJsonObject(rawText);
  const critObj =
    obj.criteria && typeof obj.criteria === "object" && !Array.isArray(obj.criteria)
      ? (obj.criteria as Record<string, unknown>)
      : null;
  const critScoresObj =
    obj.criterion_scores && typeof obj.criterion_scores === "object" && !Array.isArray(obj.criterion_scores)
      ? (obj.criterion_scores as Record<string, unknown>)
      : null;
  const hasRealContent =
    (typeof obj.overall_comment === "string" && obj.overall_comment.trim().length > 0) ||
    (typeof obj.estimated_band === "string" && obj.estimated_band.trim().length > 0) ||
    (typeof obj.natural_spoken_version === "string" && obj.natural_spoken_version.trim().length > 0) ||
    Boolean(critObj && Object.values(critObj).some(v => typeof v === "string" && v.trim().length > 0)) ||
    Boolean(critScoresObj && Object.values(critScoresObj).some(v => typeof v === "number" && Number.isFinite(v)));
  if (!hasRealContent) {
    throw new Error("Phản hồi AI thiếu nội dung chấm bài hợp lệ");
  }
  return obj;
}

interface AttemptRow {
  id: string;
  user_id: string;
  topic_id: string;
  topic_title?: string;
  question_id: string;
  prompt_text?: string;
  target_level?: string;
  take_number?: number;
  duration_sec?: number;
  transcript?: string;
  audio_path?: string;
  is_submitted?: boolean;
  submitted_at?: string;
  ai_status?: string;
  ai_release_at?: string;
  created_at?: string;
}

interface ReviewRow {
  id: string;
  attempt_id: string;
  user_id?: string;
  question_id?: string;
  grade_count?: number;
  retry_count?: number;
  release_at?: string;
  status?: string;
  review_json?: Record<string, unknown> | null;
  updated_at?: string;
}

async function claimGradingLock(
  admin: SupabaseClient,
  att: AttemptRow,
  existingReview: ReviewRow | null,
  forceTeacher: boolean
): Promise<boolean> {
  const staleSec = Math.floor(STALE_GRADING_MS / 1000);
  try {
    const { data: rpcData, error: rpcErr } = await admin.rpc("claim_speaking_attempt_lock", {
      p_attempt_id: att.id,
      p_stale_seconds: staleSec,
      p_force: Boolean(forceTeacher)
    });
    if (!rpcErr && typeof rpcData === "boolean") {
      return rpcData;
    }
    const errMsg = String(rpcErr?.message || "");
    const errCode = String(rpcErr?.code || "");
    const isMissingRpc =
      errCode === "PGRST202" ||
      errCode === "42883" ||
      /claim_speaking_attempt_lock|schema cache|does not exist/i.test(errMsg);
    if (!isMissingRpc && rpcErr) {
      return false;
    }
  } catch (_e) {
    // Fallback to conditional PostgREST update below
  }

  if (forceTeacher) {
    await admin.from("speaking_attempts").update({ ai_status: "grading" }).eq("id", att.id);
    return true;
  }

  if (att.ai_status !== "grading") {
    const { data: claimedRows, error: claimErr } = await admin
      .from("speaking_attempts")
      .update({ ai_status: "grading" })
      .eq("id", att.id)
      .neq("ai_status", "grading")
      .select("id");
    if (claimErr) return false;
    return Array.isArray(claimedRows) && claimedRows.length > 0;
  }

  if (isGradingLockActive(att, existingReview, Date.now())) {
    return false;
  }

  // Reclaim stale lock atomically via updated_at CAS on existingReview if available
  if (existingReview && existingReview.id && existingReview.updated_at) {
    const { data: reclaimed } = await admin
      .from("speaking_ai_reviews")
      .update({ status: "grading", updated_at: new Date().toISOString() })
      .eq("id", existingReview.id)
      .eq("updated_at", existingReview.updated_at)
      .select("id");
    if (!Array.isArray(reclaimed) || reclaimed.length === 0) {
      return false;
    }
  }
  await admin.from("speaking_attempts").update({ ai_status: "grading" }).eq("id", att.id);
  return true;
}

async function isAttemptSuperseded(admin: SupabaseClient, att: AttemptRow): Promise<boolean> {
  try {
    const { data: latestSub } = await admin
      .from("speaking_attempts")
      .select("id, submitted_at, created_at")
      .eq("user_id", att.user_id)
      .eq("question_id", att.question_id)
      .eq("is_submitted", true)
      .order("submitted_at", { ascending: false, nullsFirst: false })
      .limit(1)
      .maybeSingle();

    if (!latestSub || latestSub.id === att.id) return false;
    const latestMs = new Date(latestSub.submitted_at || latestSub.created_at || 0).getTime();
    const attMs = new Date(att.submitted_at || att.created_at || 0).getTime();
    return latestMs >= attMs;
  } catch (_e) {
    return false;
  }
}

function isGradingLockActive(att: AttemptRow, rev: ReviewRow | null, nowMs: number): boolean {
  const isAttGrading = att.ai_status === "grading";
  const isRevGrading = Boolean(rev && rev.attempt_id === att.id && rev.status === "grading");
  if (!isAttGrading && !isRevGrading) return false;
  const refIso = (rev && rev.attempt_id === att.id && rev.updated_at) || att.submitted_at || att.created_at;
  if (!refIso) return false;
  const refMs = new Date(refIso).getTime();
  return !isNaN(refMs) && nowMs - refMs < STALE_GRADING_MS;
}

async function gradeSingleAttempt(
  admin: SupabaseClient,
  geminiApiKeys: string[],
  geminiModel: string,
  att: AttemptRow,
  existingReview: ReviewRow | null,
  options: {
    isTeacherOrCron: boolean;
    forceTeacher?: boolean;
    releaseNow: boolean;
    timeBudgetMs?: number;
    transcribeModel?: string;
    gradeModel?: string;
    overridePromptText?: string;
    overrideTopicTitle?: string;
    overrideTargetLevel?: string;
    overrideReferenceSample?: ReferenceSample | null;
  }
) {
  const reviewId = existingReview?.id || `${att.user_id}__${att.question_id}`;
  const nowMs = Date.now();
  const hasExistingReadyReview = Boolean(
    existingReview && existingReview.attempt_id === att.id && existingReview.status === "ready"
  );

  // Deduplication: if this exact attempt is already graded, return cached review unless teacher forced re-grade
  if (hasExistingReadyReview && !options.forceTeacher) {
    const cachedReleaseAt = existingReview?.release_at || att.ai_release_at || new Date(nowMs).toISOString();
    const isAlreadyRel = new Date(cachedReleaseAt).getTime() <= nowMs;
    return {
      ok: true,
      status: 200,
      ai_status: isAlreadyRel ? "ready" : "scheduled",
      release_at: cachedReleaseAt,
      transcript_source: String((existingReview?.review_json as Record<string, unknown>)?.transcript_source || "audio"),
      recognized_transcript: String(
        (existingReview?.review_json as Record<string, unknown>)?.recognized_transcript ?? att.transcript ?? ""
      ).trim(),
      review_json: existingReview?.review_json || undefined
    };
  }

  const prevCount = existingReview?.grade_count || 0;
  const prevRetry = existingReview?.retry_count || 0;

  if (!options.isTeacherOrCron && prevCount >= MAX_STUDENT_GRADES_PER_QUESTION) {
    return {
      ok: false,
      status: 429,
      error: `Bạn đã dùng hết ${MAX_STUDENT_GRADES_PER_QUESTION} lượt chấm bài cho câu hỏi này.`
    };
  }

  // Fast-path concurrency guard before atomic lock claim
  if (!options.forceTeacher && isGradingLockActive(att, existingReview, nowMs)) {
    return {
      ok: true,
      status: 200,
      ai_status: "grading",
      release_at: existingReview?.release_at || att.ai_release_at || new Date(nowMs + RELEASE_DELAY_HOURS * 3600 * 1000).toISOString(),
      recognized_transcript: String(att.transcript || "").trim()
    };
  }

  // Claim atomic row lock BEFORE downloading audio or calling Gemini
  const lockAcquired = await claimGradingLock(admin, att, existingReview, Boolean(options.forceTeacher));
  if (!lockAcquired) {
    return {
      ok: true,
      status: 200,
      ai_status: "grading",
      release_at: existingReview?.release_at || att.ai_release_at || new Date(nowMs + RELEASE_DELAY_HOURS * 3600 * 1000).toISOString(),
      recognized_transcript: String(att.transcript || "").trim()
    };
  }

  const browserTranscript = String(att.transcript || "").trim();
  const wordCount = browserTranscript.split(/\s+/).filter(Boolean).length;
  const targetLevel =
    String(options.overrideTargetLevel || att.target_level || "B1").toUpperCase() === "B2"
      ? "B2"
      : "B1";
  const topicTitle = String(options.overrideTopicTitle || att.topic_title || att.topic_id || "Speaking Part 1").trim();
  const promptText = String(options.overridePromptText || att.prompt_text || att.question_id || "").trim();

  const lockNowMs = Date.now();
  const lockNowIso = new Date(lockNowMs).toISOString();
  const submittedMs = new Date(att.submitted_at || att.created_at || lockNowMs).getTime();
  const baseSubmitMs = isNaN(submittedMs) ? lockNowMs : submittedMs;

  let releaseAtIso = new Date(baseSubmitMs + RELEASE_DELAY_HOURS * 60 * 60 * 1000).toISOString();
  if (options.isTeacherOrCron && options.releaseNow) {
    releaseAtIso = lockNowIso;
  } else if (existingReview && existingReview.attempt_id === att.id && existingReview.release_at) {
    releaseAtIso = existingReview.release_at;
  } else if (att.ai_release_at) {
    releaseAtIso = att.ai_release_at;
  }

  const restoreAttemptOnPreservedReady = async () => {
    const existingRelIso = existingReview?.release_at || releaseAtIso;
    const isAlreadyRel = new Date(existingRelIso).getTime() <= Date.now();
    await admin
      .from("speaking_attempts")
      .update({ ai_status: isAlreadyRel ? "ready" : "scheduled", ai_release_at: existingRelIso })
      .eq("id", att.id);
  };

  try {
    await admin
      .from("speaking_attempts")
      .update({
        ai_status: "grading",
        ai_release_at: releaseAtIso,
        target_level: targetLevel,
        topic_title: topicTitle,
        prompt_text: promptText
      })
      .eq("id", att.id);

    if (!hasExistingReadyReview) {
      await admin.from("speaking_ai_reviews").upsert(
        {
          id: reviewId,
          attempt_id: att.id,
          user_id: att.user_id,
          topic_id: att.topic_id || "",
          topic_title: topicTitle,
          question_id: att.question_id,
          prompt_text: promptText,
          target_level: targetLevel,
          status: "grading",
          release_at: releaseAtIso,
          error_message: "",
          grade_count: prevCount,
          retry_count: prevRetry,
          updated_at: new Date().toISOString()
        },
        { onConflict: "id" }
      );
    }

    // Kiểm tra checkpoint Bước 1 (audio đã được nghe & chép lời sẵn từ lần chạy trước cùng attempt_id)
    const rawCachedStage1 =
      !options.forceTeacher &&
      existingReview &&
      existingReview.attempt_id === att.id &&
      existingReview.review_json &&
      typeof existingReview.review_json === "object"
        ? ((existingReview.review_json as Record<string, unknown>).stage1_cache as Record<string, unknown> | undefined)
        : undefined;

    let stage1Result: Stage1AudioAnalysis | null =
      rawCachedStage1 &&
      rawCachedStage1.attempt_id === att.id &&
      typeof rawCachedStage1.recognized_transcript === "string"
        ? {
            attempt_id: att.id,
            recognized_transcript: String(rawCachedStage1.recognized_transcript || "").trim(),
            has_english_speech: Boolean(rawCachedStage1.has_english_speech),
            intelligibility: String(rawCachedStage1.intelligibility || "").trim(),
            hesitation_level: String(rawCachedStage1.hesitation_level || "").trim(),
            pronunciation_notes_vi: String(rawCachedStage1.pronunciation_notes_vi || "").trim(),
            fluency_notes_vi: String(rawCachedStage1.fluency_notes_vi || "").trim(),
            pronunciation_band_estimate: parseIeltsCriterionBand(rawCachedStage1.pronunciation_band_estimate),
            fluency_band_estimate: parseIeltsCriterionBand(rawCachedStage1.fluency_band_estimate),
            pronunciation_fixes: normalizePronFixesList(rawCachedStage1.pronunciation_fixes, 6)
          }
        : null;

    let audioBase64 = "";
    let audioMimeType = "audio/webm";
    let audioTooLarge = false;
    let audioDownloadErrorMsg = "";

    if (!stage1Result && att.audio_path) {
      for (let dlTry = 0; dlTry < 2; dlTry++) {
        try {
          const { data: audioBlob, error: dlErr } = await promiseWithTimeout(
            admin.storage.from(AUDIO_BUCKET).download(att.audio_path),
            STORAGE_DOWNLOAD_TIMEOUT_MS,
            "Storage download"
          );
          if (!dlErr && audioBlob && audioBlob.size > 0) {
            if (audioBlob.size > MAX_INLINE_AUDIO_BYTES) {
              audioTooLarge = true;
              break;
            }
            const rawAb = await audioBlob.arrayBuffer();
            if (rawAb.byteLength > MAX_INLINE_AUDIO_BYTES) {
              audioTooLarge = true;
              break;
            }
            const rawMime = resolveCleanAudioMimeType(att.audio_path, audioBlob.type);
            const cleaned = trimCorruptedAudioPrefix(rawAb, rawMime);
            if (cleaned.buffer.byteLength > MAX_INLINE_AUDIO_BYTES) {
              audioTooLarge = true;
              break;
            }
            audioBase64 = arrayBufferToBase64(cleaned.buffer);
            audioMimeType = cleaned.mimeType;
            break;
          }
          if (dlErr) {
            audioDownloadErrorMsg = dlErr.message || "Storage download error";
          }
        } catch (dlCatchErr) {
          audioDownloadErrorMsg = dlCatchErr instanceof Error ? dlCatchErr.message : "Storage download timeout";
          if (dlTry === 0) {
            await new Promise(r => setTimeout(r, 600));
          }
        }
      }
    }

    let usedAudio = Boolean(stage1Result || audioBase64);
    let audioFallbackReason = "";
    if (!usedAudio) {
      if (audioTooLarge) {
        audioFallbackReason = "File ghi âm quá lớn (> 14 MB) nên tạm chấm theo transcript trình duyệt.";
      } else if (att.audio_path) {
        audioFallbackReason = audioDownloadErrorMsg
          ? `Không tải được file ghi âm (${audioDownloadErrorMsg.slice(0, 80)}) nên tạm chấm theo transcript trình duyệt.`
          : "File ghi âm rỗng hoặc không đọc được nên tạm chấm theo transcript trình duyệt.";
      } else {
        audioFallbackReason = "Bài nộp không có tệp ghi âm nên tạm chấm theo transcript trình duyệt.";
      }
    }

    if (!stage1Result && !audioBase64 && audioTooLarge && wordCount < 3) {
      if (hasExistingReadyReview) {
        await restoreAttemptOnPreservedReady();
      } else {
        await admin
          .from("speaking_attempts")
          .update({ ai_status: "no_audio" })
          .eq("id", att.id);
      }
      return {
        ok: false,
        status: 400,
        error: "File ghi âm quá lớn (> 14 MB) và không có transcript văn bản để chấm thay thế."
      };
    }

    if (!stage1Result && !audioBase64 && wordCount < 2) {
      const noAudioMsg =
        "Bản nộp không có tệp âm thanh và không có transcript văn bản để chấm (thường do học viên chưa cấp quyền micro hoặc dùng trình duyệt trong Zalo/Facebook). Học viên cần ghi âm lại và nộp lại.";
      const nowIsoNoAudio = new Date().toISOString();
      if (hasExistingReadyReview) {
        await restoreAttemptOnPreservedReady();
      } else if (!options.forceTeacher && (await isAttemptSuperseded(admin, att))) {
        await admin.from("speaking_attempts").update({ ai_status: "no_audio" }).eq("id", att.id);
      } else {
        await admin.from("speaking_ai_reviews").upsert(
          {
            id: reviewId,
            attempt_id: att.id,
            user_id: att.user_id,
            topic_id: att.topic_id || "",
            topic_title: topicTitle,
            question_id: att.question_id,
            prompt_text: promptText,
            target_level: targetLevel,
            status: "no_audio",
            release_at: att.ai_release_at || nowIsoNoAudio,
            error_message: noAudioMsg,
            grade_count: existingReview?.grade_count || 0,
            retry_count: MAX_AUTO_RETRIES,
            updated_at: nowIsoNoAudio
          },
          { onConflict: "id" }
        );
        await admin
          .from("speaking_attempts")
          .update({ ai_status: "no_audio" })
          .eq("id", att.id);
      }

      return {
        ok: false,
        status: 400,
        error: noAudioMsg
      };
    }

    const RETIRED_MODELS = new Set(["gemini-2.0-flash", "gemini-2.0-flash-lite", "gemini-2.0-flash-exp"]);
    const HIGH_TIER_TIMEOUT_CAP_MS = 25 * 1000;
    const isHighTierSlowCapModel = (modelName: string): boolean => {
      const low = String(modelName || "").toLowerCase();
      return (
        low.startsWith("gemini-4-") ||
        low === "gemini-3.5-flash" ||
        low === "gemini-3.6-flash" ||
        low === "gemini-3.7-flash" ||
        low === "gemini-3.8-flash"
      );
    };

    const normalizeModelList = (list: string[]): string[] =>
      Array.from(new Set(list)).filter(m => Boolean(m) && !RETIRED_MODELS.has(m));

    // Bước 1 (nghe audio): ưu tiên các model nhanh, ổn định, hỗ trợ audio mượt
    const transcribeModels = normalizeModelList([
      options.transcribeModel || "",
      geminiModel,
      "gemini-3-flash-preview",
      "gemini-3.5-flash-lite",
      "gemini-3.1-flash-lite",
      "gemini-flash-lite-latest",
      "gemini-2.5-flash",
      "gemini-2.5-flash-lite"
    ]);

    // Bước 2 (chấm điểm & sửa lỗi theo IELTS Band Descriptors): ưu tiên model cao hơn,
    // tự động rơi ngay xuống gemini-3-flash-preview / flash-lite nếu gặp 503 quá tải hoặc 429
    const gradeModels = normalizeModelList([
      options.gradeModel || "",
      "gemini-4-hydrogen",
      "gemini-3.5-flash",
      geminiModel,
      "gemini-3-flash-preview",
      "gemini-3.5-flash-lite",
      "gemini-3.1-flash-lite",
      "gemini-flash-lite-latest",
      "gemini-2.5-flash",
      "gemini-2.5-flash-lite"
    ]);

    const extractGeminiErrorMessage = (rawText: string): string => {
      const trimmed = String(rawText || "").trim();
      if (!trimmed) return "";
      try {
        const parsed = JSON.parse(trimmed);
        const msg = parsed?.error?.message || parsed?.message;
        if (msg) return String(msg).replace(/\s+/g, " ").trim();
      } catch (_e) {
        // keep raw text fallback
      }
      return trimmed.replace(/\s+/g, " ").trim();
    };

    const attemptDeadlineMs = Date.now() + (options.timeBudgetMs || 115_000);

    const callGeminiStage = async (cfg: {
      models: string[];
      parts: Array<Record<string, unknown>>;
      temperature: number;
      maxOutputTokens: number;
      thinkingBudget: number;
      perReqTimeoutMs: number;
    }) => {
      let okRes: Response | null = null;
      let usedModel = "";
      const errors: Array<{ model: string; keyIdx: number; status: number; detail: string }> = [];
      const keyCount = geminiApiKeys.length;
      const startKeyOffset = keyCount > 0 ? rrKeyCursor++ % keyCount : 0;

      const buildRotatedKeyIndices = (modelName: string, allowCooledFallback: boolean): number[] => {
        const now = Date.now();
        const ready: number[] = [];
        const cooled: Array<{ idx: number; until: number }> = [];
        const disabled: Array<{ idx: number; until: number }> = [];
        for (let step = 0; step < keyCount; step++) {
          const idx = (startKeyOffset + step) % keyCount;
          const apiKey = geminiApiKeys[idx];
          const disUntil = keyDisabledUntil.get(apiKey) || 0;
          if (disUntil > now) {
            if (allowCooledFallback) disabled.push({ idx, until: disUntil });
            continue;
          }
          const kmUntil = keyModelCooldownUntil.get(getKeyModelCooldownKey(apiKey, modelName)) || 0;
          if (kmUntil > now) {
            // Never retry cached 404 model-unavailable pairs during fallback
            if (allowCooledFallback && kmUntil - now <= KEY_MODEL_429_RPD_COOLDOWN_MS) {
              cooled.push({ idx, until: kmUntil });
            }
            continue;
          }
          ready.push(idx);
        }
        if (ready.length > 0) return ready;
        if (allowCooledFallback && cooled.length > 0) {
          cooled.sort((a, b) => a.until - b.until);
          return [cooled[0].idx];
        }
        if (allowCooledFallback && disabled.length > 0) {
          disabled.sort((a, b) => a.until - b.until);
          return [disabled[0].idx];
        }
        return [];
      };

      const runPass = async (allowCooledFallback: boolean) => {
        let stopAllModels = false;
        for (let mIdx = 0; mIdx < cfg.models.length; mIdx++) {
          const modelName = cfg.models[mIdx];
          if (stopAllModels || okRes) break;
          const remainingBeforeModel = attemptDeadlineMs - Date.now();
          if (remainingBeforeModel < 8000) break;

          if (!allowCooledFallback) {
            const ovUntil = modelOverloadUntil.get(modelName) || 0;
            if (ovUntil > Date.now()) continue;
          }

          const keyIndices = buildRotatedKeyIndices(modelName, allowCooledFallback);
          if (keyIndices.length === 0) continue;
          const hasFallbackModels = mIdx < cfg.models.length - 1;
          const modelTimeoutCap =
            hasFallbackModels && isHighTierSlowCapModel(modelName)
              ? Math.min(cfg.perReqTimeoutMs, HIGH_TIER_TIMEOUT_CAP_MS)
              : cfg.perReqTimeoutMs;
          let consecutive404Count = 0;

          for (const keyIdx of keyIndices) {
            if (stopAllModels || okRes) break;
            const remainingBeforeKey = attemptDeadlineMs - Date.now();
            if (remainingBeforeKey < 8000) break;

            const apiKey = geminiApiKeys[keyIdx];
            const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(apiKey)}`;
            let reqStatus = 500;
            let reqErrText = "";
            let includeThinkingConfig = true;
            let moveToNextModel = false;

            for (let attempt = 0; attempt < 2; attempt++) {
              const remainingMs = attemptDeadlineMs - Date.now();
              if (remainingMs < 8000) break;
              const reqTimeoutMs = Math.min(modelTimeoutCap, remainingMs);
              try {
                const res = await fetchWithTimeout(
                  endpoint,
                  {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      contents: [{ role: "user", parts: cfg.parts }],
                      generationConfig: buildGeminiGenerationConfig(modelName, {
                        temperature: cfg.temperature,
                        maxOutputTokens: cfg.maxOutputTokens,
                        thinkingBudget: cfg.thinkingBudget,
                        includeThinkingConfig
                      })
                    })
                  },
                  reqTimeoutMs
                );
                if (res.ok) {
                  okRes = res;
                  usedModel = modelName;
                  break;
                }
                reqStatus = res.status;
                reqErrText = await res.text().catch(() => "");
                const cleanErrMsg = extractGeminiErrorMessage(reqErrText);

                // Nếu model từ chối thinkingConfig (HTTP 400 kể cả message chung "invalid argument"), thử lại ngay không kèm thinkingConfig
                if (res.status === 400 && includeThinkingConfig && !/api[_\s-]?key/i.test(cleanErrMsg)) {
                  includeThinkingConfig = false;
                  continue;
                }

                // 401/403 hoặc API key lỗi -> vô hiệu hóa tạm key này và chuyển ngay sang key kế tiếp
                if (
                  res.status === 401 ||
                  res.status === 403 ||
                  (res.status === 400 && /api[_\s-]?key/i.test(cleanErrMsg))
                ) {
                  keyDisabledUntil.set(apiKey, Date.now() + KEY_DISABLED_COOLDOWN_MS);
                  break;
                }

                // 404 -> model không mở cho project/key này -> cache 30 phút và thử key/model khác
                // Nếu đã gặp 404 trên 2 key liên tiếp và còn model dự phòng, chuyển nhanh sang model kế tiếp để tránh lãng phí thời gian trên cold start nhiều key
                if (res.status === 404) {
                  keyModelCooldownUntil.set(
                    getKeyModelCooldownKey(apiKey, modelName),
                    Date.now() + KEY_MODEL_404_COOLDOWN_MS
                  );
                  consecutive404Count++;
                  if (hasFallbackModels && consecutive404Count >= 2) {
                    modelOverloadUntil.set(modelName, Date.now() + KEY_MODEL_404_COOLDOWN_MS);
                    moveToNextModel = true;
                  }
                  break;
                }

                // 429 -> key+model này chạm quota -> đặt cooldown và xoay ngay sang key kế tiếp!
                if (res.status === 429) {
                  const isDailyQuota = /perday|daily|limit:\s*0|plan and billing|exceeded your current quota/i.test(
                    cleanErrMsg
                  );
                  keyModelCooldownUntil.set(
                    getKeyModelCooldownKey(apiKey, modelName),
                    Date.now() + (isDailyQuota ? KEY_MODEL_429_RPD_COOLDOWN_MS : KEY_MODEL_429_RPM_COOLDOWN_MS)
                  );
                  break;
                }

                // 503 (high demand) thường quá tải toàn model -> chuyển thẳng sang model dự phòng nhanh hơn
                if (res.status === 503) {
                  modelOverloadUntil.set(modelName, Date.now() + MODEL_503_COOLDOWN_MS);
                  moveToNextModel = true;
                  break;
                }

                // 400 thật (file audio hỏng / payload không hợp lệ) sẽ giống nhau ở mọi key/model
                if (res.status === 400) {
                  stopAllModels = true;
                  break;
                }

                // 500/502/504 -> nếu chỉ có 1 key thì thử lại 1 lần, nếu có nhiều key thì chuyển nhanh sang key khác
                if (
                  (res.status === 500 || res.status === 502 || res.status === 504) &&
                  keyCount === 1 &&
                  attempt === 0 &&
                  attemptDeadlineMs - Date.now() >= 18000
                ) {
                  await new Promise(r => setTimeout(r, 700 + Math.floor(Math.random() * 600)));
                  continue;
                }
                break;
              } catch (fetchErr) {
                const isAbort = fetchErr instanceof Error && fetchErr.name === "AbortError";
                reqStatus = isAbort ? 504 : 503;
                reqErrText = isAbort
                  ? `Gemini timeout (${Math.round(reqTimeoutMs / 1000)}s)`
                  : fetchErr instanceof Error
                    ? fetchErr.message
                    : "Network error";
                if (isAbort) {
                  // Model phản hồi quá chậm -> chuyển sang model nhanh hơn
                  moveToNextModel = true;
                  break;
                }
                if (keyCount === 1 && attempt === 0 && attemptDeadlineMs - Date.now() >= 20000) {
                  await new Promise(r => setTimeout(r, 700 + Math.floor(Math.random() * 600)));
                  continue;
                }
                break;
              }
            }

            if (okRes) break;
            errors.push({
              model: modelName,
              keyIdx: keyIdx + 1,
              status: reqStatus,
              detail: extractGeminiErrorMessage(reqErrText)
            });
            if (moveToNextModel) break;
          }
        }
      };

      await runPass(false);
      // Nếu toàn bộ các cặp (key, model) đều đang nằm trong cooldown 429/503 từ request trước, thử thêm 1 lượt nhẹ
      if (!okRes && errors.length === 0 && attemptDeadlineMs - Date.now() >= 10000) {
        await runPass(true);
      }

      return { okRes, usedModel, errors };
    };

    const failWithRetryOrPreserve = async (
      stageLabel: string,
      lastStatus: number,
      conciseDetail: string,
      isPermanentBadAudio = false
    ) => {
      const reasonLabel =
        lastStatus === 504
          ? `AI xử lý quá thời gian chờ ở ${stageLabel}`
          : lastStatus === 429
            ? `AI tạm chạm giới hạn lượt gọi ở ${stageLabel}`
            : `AI tạm gặp lỗi ở ${stageLabel}`;

      if (hasExistingReadyReview) {
        await restoreAttemptOnPreservedReady();
        return {
          ok: false,
          status: 502,
          rateLimited: lastStatus === 429,
          error: `${reasonLabel} (${lastStatus}) — đã giữ nguyên bài sửa cũ.`
        };
      }

      if (!options.forceTeacher && (await isAttemptSuperseded(admin, att))) {
        await admin.from("speaking_attempts").update({ ai_status: "" }).eq("id", att.id);
        return {
          ok: false,
          status: 409,
          error: "Đã có bản nộp mới hơn cho câu hỏi này."
        };
      }

      const rawNextRetry = prevRetry + 1;
      const nextRetry = isPermanentBadAudio && rawNextRetry >= 2 ? MAX_AUTO_RETRIES : rawNextRetry;
      const errNowIso = new Date().toISOString();
      const errPayload: Record<string, unknown> = {
        id: reviewId,
        attempt_id: att.id,
        user_id: att.user_id,
        topic_id: att.topic_id || "",
        topic_title: topicTitle,
        question_id: att.question_id,
        prompt_text: promptText,
        target_level: targetLevel,
        status: "error",
        release_at: releaseAtIso,
        error_message: `Gemini ${stageLabel} lỗi (${lastStatus}): ${conciseDetail.slice(0, 210)}`,
        grade_count: prevCount,
        retry_count: nextRetry,
        updated_at: errNowIso
      };
      // Nếu Bước 1 đã nghe xong, giữ nguyên stage1_cache để lần tự chấm lại sau nhảy thẳng vào Bước 2!
      if (stage1Result) {
        errPayload.review_json = {
          stage1_cache: { ...stage1Result, attempt_id: att.id }
        };
      }

      await admin.from("speaking_ai_reviews").upsert(errPayload, { onConflict: "id" });
      await admin
        .from("speaking_attempts")
        .update({ ai_status: "pending_retry", ai_release_at: releaseAtIso })
        .eq("id", att.id);

      return {
        ok: false,
        status: 502,
        rateLimited: lastStatus === 429,
        error: `${reasonLabel} (${lastStatus}) — đã xếp hàng đợi tự chấm lại (lần ${nextRetry}/${MAX_AUTO_RETRIES}).`
      };
    };

    // ========================================================================
    // BƯỚC 1: CHỈ NGHE AUDIO & CHÉP NGUYÊN VĂN + GHI NHẬN PHÁT ÂM / TRÔI CHẢY
    // (temperature = 0.0, thinkingBudget = 0 -> cực nhanh & chính xác cho bài dài)
    // ========================================================================
    let stage1ModelUsed = "";
    if (!stage1Result && audioBase64) {
      const stage1Prompt = buildAudioTranscribePrompt({
        topicTitle,
        promptText,
        durationSec: Number(att.duration_sec) || 0
      });
      const stage1Parts: Array<Record<string, unknown>> = [
        { inlineData: { mimeType: audioMimeType, data: audioBase64 } },
        { text: stage1Prompt }
      ];

      const s1Call = await callGeminiStage({
        models: transcribeModels,
        parts: stage1Parts,
        temperature: 0.0,
        maxOutputTokens: 4096,
        thinkingBudget: 0,
        perReqTimeoutMs: GEMINI_TRANSCRIBE_TIMEOUT_MS
      });

      if (!s1Call.okRes) {
        const hitAudioBadRequest =
          wordCount >= 3 && s1Call.errors.some(e => e.status === 400 && !/api[_\s-]?key/i.test(e.detail));
        if (hitAudioBadRequest) {
          usedAudio = false;
          audioFallbackReason = "File ghi âm bị lỗi cấu trúc/định dạng nên AI chấm tạm theo transcript trình duyệt.";
        } else {
          const pErr =
            s1Call.errors.find(e => e.status !== 404 && e.status !== 403) ||
            s1Call.errors.find(e => e.status !== 404) ||
            s1Call.errors[0] || { model: geminiModel, keyIdx: 1, status: 500, detail: "" };
          const tried = s1Call.errors
            .slice(-6)
            .map(e => `${e.model}#k${e.keyIdx}:${e.status}`)
            .join(", ");
          const detail = pErr.detail ? `${pErr.detail.slice(0, 120)} [${geminiApiKeys.length} keys: ${tried}]` : tried;
          return await failWithRetryOrPreserve("Bước 1 (nghe audio)", pErr.status, detail, pErr.status === 400 && wordCount < 3);
        }
      } else {
        stage1ModelUsed = s1Call.usedModel;
        try {
          const s1Json = (await s1Call.okRes.json()) as Record<string, unknown>;
          const s1RawText = extractGeminiCandidateText(s1Json);
          stage1Result = {
            ...parseStage1AudioJson(s1RawText),
            attempt_id: att.id
          };
          usedAudio = true;

          // Lưu checkpoint ngay sau Bước 1: cập nhật transcript chuẩn & cache phân tích âm thanh
          try {
            await admin
              .from("speaking_attempts")
              .update({ transcript: stage1Result.recognized_transcript })
              .eq("id", att.id);
            if (!hasExistingReadyReview) {
              await admin.from("speaking_ai_reviews").upsert(
                {
                  id: reviewId,
                  attempt_id: att.id,
                  user_id: att.user_id,
                  topic_id: att.topic_id || "",
                  topic_title: topicTitle,
                  question_id: att.question_id,
                  prompt_text: promptText,
                  target_level: targetLevel,
                  status: "grading",
                  release_at: releaseAtIso,
                  review_json: { stage1_cache: { ...stage1Result, attempt_id: att.id } },
                  error_message: "",
                  grade_count: prevCount,
                  retry_count: prevRetry,
                  updated_at: new Date().toISOString()
                },
                { onConflict: "id" }
              );
            }
          } catch (_ckptErr) {}
        } catch (s1ParseErr) {
          const parseMsg = s1ParseErr instanceof Error ? s1ParseErr.message : "JSON Bước 1 không hợp lệ";
          return await failWithRetryOrPreserve("Bước 1 (đọc transcript)", 502, parseMsg);
        }
      }
    }

    // ========================================================================
    // BƯỚC 2: CHẤM & SỬA BÀI THEO IELTS SPEAKING BAND DESCRIPTORS (4 TIÊU CHÍ)
    // ========================================================================
    const lockedTranscript =
      usedAudio && stage1Result ? stage1Result.recognized_transcript : browserTranscript;

    const referenceSample = await resolveCourseReferenceSample(
      att.question_id || "",
      att.topic_id || "",
      options.overrideReferenceSample || null
    );

    const stage2Prompt = buildSpeakingGradingPrompt({
      topicId: att.topic_id || "",
      questionId: att.question_id || "",
      topicTitle,
      promptText,
      spokenTranscript: lockedTranscript,
      durationSec: Number(att.duration_sec) || 0,
      targetLevel,
      hasAudio: Boolean(usedAudio && stage1Result),
      audioAnalysis: usedAudio ? stage1Result : null,
      referenceSample
    });

    const s2Call = await callGeminiStage({
      models: gradeModels,
      parts: [{ text: stage2Prompt }],
      temperature: 0.15,
      maxOutputTokens: 8192,
      thinkingBudget: 2048,
      perReqTimeoutMs: GEMINI_GRADE_TIMEOUT_MS
    });

    if (!s2Call.okRes) {
      const pErr =
        s2Call.errors.find(e => e.status !== 404 && e.status !== 403) ||
        s2Call.errors.find(e => e.status !== 404) ||
        s2Call.errors[0] || { model: geminiModel, keyIdx: 1, status: 500, detail: "" };
      const tried = s2Call.errors
        .slice(-6)
        .map(e => `${e.model}#k${e.keyIdx}:${e.status}`)
        .join(", ");
      const detail = pErr.detail ? `${pErr.detail.slice(0, 120)} [${geminiApiKeys.length} keys: ${tried}]` : tried;
      return await failWithRetryOrPreserve("Bước 2 (chấm điểm)", pErr.status, detail);
    }

    let parsedReview: Record<string, unknown> | null = null;
    try {
      const geminiJson = (await s2Call.okRes.json()) as Record<string, unknown>;
      const rawCandidate = extractGeminiCandidateText(geminiJson);
      parsedReview = parseModelJson(rawCandidate);
    } catch (parseErr) {
      const parseMsg = parseErr instanceof Error ? parseErr.message : "JSON Bước 2 không hợp lệ";
      return await failWithRetryOrPreserve("Bước 2 (đọc kết quả)", 502, parseMsg);
    }

    // Khóa chặt recognized_transcript đúng theo Bước 1 (Bước 2 không bao giờ được sửa/bịa transcript)
    const recognizedTranscript = lockedTranscript;
    const spokenWords = recognizedTranscript
      .replace(/\[inaudible\]/gi, " ")
      .trim()
      .split(/\s+/)
      .filter(w => /[a-zA-Z]/.test(w));
    const spokenWordCount = spokenWords.length;
    const hasSpokenEnglish = Boolean(
      spokenWordCount >= 2 && (!usedAudio || !stage1Result || stage1Result.has_english_speech)
    );

    const rawCritScores = (
      parsedReview?.criterion_scores &&
      typeof parsedReview.criterion_scores === "object" &&
      !Array.isArray(parsedReview.criterion_scores)
        ? parsedReview.criterion_scores
        : {}
    ) as Record<string, unknown>;

    let criterionScores = {
      fluency_coherence: parseIeltsCriterionBand(
        rawCritScores.fluency_coherence ?? rawCritScores.fluency
      ),
      lexical_resource: parseIeltsCriterionBand(
        rawCritScores.lexical_resource ?? rawCritScores.vocabulary
      ),
      grammatical_range_accuracy: parseIeltsCriterionBand(
        rawCritScores.grammatical_range_accuracy ?? rawCritScores.grammar
      ),
      pronunciation: parseIeltsCriterionBand(rawCritScores.pronunciation)
    };

    // Bảo vệ tính khách quan: đồng bộ nhẹ tiêu chí Pronunciation / Fluency với ghi nhận nghe trực tiếp ở Bước 1 (±1 IELTS Band)
    if (hasSpokenEnglish && usedAudio && stage1Result) {
      const s1Pron = stage1Result.pronunciation_band_estimate;
      const s1Flu = stage1Result.fluency_band_estimate;
      if (s1Pron !== null) {
        if (criterionScores.pronunciation !== null) {
          criterionScores.pronunciation = Math.max(
            0,
            Math.min(9, Math.max(s1Pron - 1, Math.min(s1Pron + 1, criterionScores.pronunciation)))
          );
        } else {
          criterionScores.pronunciation = s1Pron;
        }
      }
      if (s1Flu !== null) {
        if (criterionScores.fluency_coherence !== null) {
          criterionScores.fluency_coherence = Math.max(
            0,
            Math.min(9, Math.max(s1Flu - 1, Math.min(s1Flu + 1, criterionScores.fluency_coherence)))
          );
        } else {
          criterionScores.fluency_coherence = s1Flu;
        }
      }
    }

    // Bảo vệ tính khách quan khi bài nói im lặng / quá ngắn không đủ dữ liệu
    if (!hasSpokenEnglish) {
      criterionScores = {
        fluency_coherence: 0,
        lexical_resource: 0,
        grammatical_range_accuracy: 0,
        pronunciation: 0
      };
    } else if (spokenWordCount < 12) {
      // Câu trả lời Part 1 quá ngắn (< 12 từ) không đủ dữ liệu để vượt quá Band 4 ở Fluency and coherence
      if (criterionScores.fluency_coherence !== null) {
        criterionScores.fluency_coherence = Math.min(4, criterionScores.fluency_coherence);
      }
    }

    const critScoreValues = [
      criterionScores.fluency_coherence,
      criterionScores.lexical_resource,
      criterionScores.grammatical_range_accuracy,
      criterionScores.pronunciation
    ];
    const hasAllFourCriterionScores = critScoreValues.every((v): v is number => v !== null);
    const validCritValues = critScoreValues.filter((v): v is number => v !== null);

    const rawOverallBand = Number(parsedReview?.overall_band ?? parsedReview?.internal_score);
    const hasValidScore =
      Number.isFinite(rawOverallBand) &&
      (parsedReview?.overall_band !== undefined || parsedReview?.internal_score !== undefined) &&
      parsedReview?.overall_band !== "" &&
      parsedReview?.overall_band !== null;

    const overallBand = !hasSpokenEnglish
      ? 0
      : hasAllFourCriterionScores
        ? roundIeltsOverallBand(critScoreValues.reduce((sum, v) => sum + v, 0) / 4)
        : validCritValues.length > 0
          ? roundIeltsOverallBand(validCritValues.reduce((sum, v) => sum + v, 0) / validCritValues.length)
          : hasValidScore
            ? roundIeltsOverallBand(rawOverallBand)
            : null;

    const cleanBandLabel = !hasSpokenEnglish
      ? "Band 0.0"
      : overallBand !== null
        ? formatIeltsBandLabel(overallBand)
        : normalizeIeltsBandFromText(
            String(parsedReview?.estimated_band || ""),
            String(parsedReview?.level_assessment || "")
          );

    // Ưu tiên lỗi phát âm nghe trực tiếp từ Bước 1 (audio) + bổ sung từ Bước 2 nếu còn chỗ (tối đa 6 từ)
    const rawCombinedPron = [
      ...(usedAudio && stage1Result ? stage1Result.pronunciation_fixes : []),
      ...(Array.isArray(parsedReview?.pronunciation_fixes) ? parsedReview.pronunciation_fixes : [])
    ];
    const dedupedPronFixes = normalizePronFixesList(rawCombinedPron, 6);

    // Deduplicate language corrections by (category + normalized original)
    const normalizeLangCategory = (rawCat: string): string => {
      const low = String(rawCat || "").toLowerCase();
      if (low.includes("vietlish") || low.includes("việt")) return "Vietlish";
      if (low.includes("nâng cấp") || low.includes("upgrade")) return "Nâng cấp diễn đạt";
      if (low.includes("ngữ pháp") || low.includes("grammar")) return "Ngữ pháp";
      return "Từ vựng tự nhiên";
    };

    const seenLangKeys = new Set<string>();
    const dedupedLangCorrections = Array.isArray(parsedReview?.language_corrections)
      ? parsedReview.language_corrections
          .map((rawItem: unknown) => {
            const c = (rawItem && typeof rawItem === "object" ? rawItem : {}) as Record<string, unknown>;
            return {
              original: String(c.original || "").trim(),
              corrected: String(c.corrected || "").trim(),
              category: normalizeLangCategory(String(c.category || "Từ vựng tự nhiên")),
              explanation_vi: String(c.explanation_vi || "").trim()
            };
          })
          .filter((c: { original: string; corrected: string; category: string; explanation_vi: string }) => {
            if (!c.original || !c.corrected) return false;
            if (c.original.toLowerCase() === c.corrected.toLowerCase()) return false;
            if (isIgnoredVerbInflectionFix(c.original, c.corrected, c.category, c.explanation_vi)) return false;
            const normKey = `${c.category.toLowerCase()}__${c.original.toLowerCase().replace(/[^a-z0-9\s']/g, "").trim()}`;
            if (seenLangKeys.has(normKey)) return false;
            seenLangKeys.add(normKey);
            return true;
          })
          .map((c: { original: string; corrected: string; category: string; explanation_vi: string }, idx: number) => ({
            id: idx + 1,
            ...c
          }))
      : [];

    const rawCriteria = (
      parsedReview?.criteria && typeof parsedReview.criteria === "object" && !Array.isArray(parsedReview.criteria)
        ? parsedReview.criteria
        : {}
    ) as Record<string, unknown>;

    const cleanSuggestedBand = computeSuggestedIeltsBand(
      overallBand,
      String(parsedReview?.suggested_band || parsedReview?.suggested_level || "")
    );

    const normalizedReview = {
      scoring_system: "ielts_speaking_v1",
      recognized_transcript: recognizedTranscript,
      grading_pipeline: "two_stage_ielts_v2",
      transcribe_model: stage1ModelUsed || (stage1Result ? "cached_stage1" : ""),
      grade_model: s2Call.usedModel || "",
      transcript_source: usedAudio ? "audio" : "browser_fallback",
      audio_fallback_reason: usedAudio ? "" : audioFallbackReason,
      correction_only: false,
      criterion_scores: criterionScores,
      overall_band: overallBand,
      internal_score: overallBand,
      level_assessment: String(parsedReview?.level_assessment || "").trim(),
      estimated_band: cleanBandLabel,
      suggested_band: cleanSuggestedBand,
      suggested_level: cleanSuggestedBand,
      overall_comment: String(parsedReview?.overall_comment || "").trim(),
      next_level_tip: String(parsedReview?.next_level_tip || "").trim(),
      criteria: {
        fluency_coherence: String(rawCriteria.fluency_coherence || rawCriteria.fluency || "").trim(),
        lexical_resource: String(rawCriteria.lexical_resource || rawCriteria.vocabulary || "").trim(),
        grammatical_range_accuracy: String(rawCriteria.grammatical_range_accuracy || rawCriteria.grammar || "").trim(),
        pronunciation: String(rawCriteria.pronunciation || rawCriteria.pronunciation_intonation || "").trim()
      },
      pronunciation_fixes: dedupedPronFixes,
      language_corrections: dedupedLangCorrections,
      idea_expansions: Array.isArray(parsedReview?.idea_expansions)
        ? parsedReview.idea_expansions
            .map((rawItem: unknown) => {
              const it = (rawItem && typeof rawItem === "object" ? rawItem : {}) as Record<string, unknown>;
              return {
                where_vi: String(it.where_vi || "").trim(),
                issue_vi: String(it.issue_vi || "").trim(),
                suggested_en: String(it.suggested_en || "").trim(),
                meaning_vi: String(it.meaning_vi || "").trim()
              };
            })
            .filter((it: { suggested_en: string; issue_vi: string }) => Boolean(it.suggested_en || it.issue_vi))
        : [],
      natural_spoken_version: String(parsedReview?.natural_spoken_version || "").trim()
    };

    if (!options.forceTeacher && (await isAttemptSuperseded(admin, att))) {
      await admin.from("speaking_attempts").update({ ai_status: "" }).eq("id", att.id);
      return {
        ok: false,
        status: 409,
        error: "Đã có bản nộp mới hơn cho câu hỏi này."
      };
    }

    const nextCount = options.isTeacherOrCron ? Math.max(1, prevCount) : prevCount + 1;
    const isAlreadyReleased = new Date(releaseAtIso).getTime() <= Date.now();
    const readyNowIso = new Date().toISOString();

    const { error: upsertRevErr } = await admin.from("speaking_ai_reviews").upsert(
      {
        id: reviewId,
        attempt_id: att.id,
        user_id: att.user_id,
        topic_id: att.topic_id || "",
        topic_title: topicTitle,
        question_id: att.question_id,
        prompt_text: promptText,
        target_level: targetLevel,
        status: "ready",
        release_at: releaseAtIso,
        review_json: normalizedReview,
        error_message: "",
        grade_count: nextCount,
        retry_count: 0,
        student_seen_at: null,
        updated_at: readyNowIso
      },
      { onConflict: "id" }
    );

    if (upsertRevErr) {
      return {
        ok: false,
        status: 500,
        error: `Lỗi lưu bài sửa vào speaking_ai_reviews: ${upsertRevErr.message}`
      };
    }

    const attemptUpdatePayload: Record<string, unknown> = {
      ai_status: isAlreadyReleased ? "ready" : "scheduled",
      ai_release_at: releaseAtIso
    };
    if (usedAudio && stage1Result) {
      attemptUpdatePayload.transcript = recognizedTranscript;
    } else if (recognizedTranscript && recognizedTranscript.length > browserTranscript.length) {
      attemptUpdatePayload.transcript = recognizedTranscript;
    }

    const { error: updAttErr } = await admin
      .from("speaking_attempts")
      .update(attemptUpdatePayload)
      .eq("id", att.id);

    if (updAttErr) {
      return {
        ok: false,
        status: 500,
        error: `Lỗi cập nhật trạng thái speaking_attempts: ${updAttErr.message}`
      };
    }

    return {
      ok: true,
      status: 200,
      ai_status: isAlreadyReleased ? "ready" : "scheduled",
      release_at: releaseAtIso,
      transcript_source: usedAudio ? "audio" : "browser_fallback",
      audio_fallback_reason: usedAudio ? "" : audioFallbackReason,
      recognized_transcript: recognizedTranscript,
      review_json: normalizedReview
    };
  } catch (unexpectedErr) {
    const errMsg = unexpectedErr instanceof Error ? unexpectedErr.message : "Lỗi ngoài ý muốn khi chấm bài";
    try {
      if (hasExistingReadyReview) {
        await restoreAttemptOnPreservedReady();
      } else if (!options.forceTeacher && (await isAttemptSuperseded(admin, att))) {
        await admin.from("speaking_attempts").update({ ai_status: "" }).eq("id", att.id);
      } else {
        const catchNowIso = new Date().toISOString();
        await admin.from("speaking_ai_reviews").upsert(
          {
            id: reviewId,
            attempt_id: att.id,
            user_id: att.user_id,
            topic_id: att.topic_id || "",
            topic_title: topicTitle,
            question_id: att.question_id,
            prompt_text: promptText,
            target_level: targetLevel,
            status: "error",
            release_at: releaseAtIso,
            error_message: `Lỗi hệ thống: ${errMsg.slice(0, 180)}`,
            grade_count: prevCount,
            retry_count: prevRetry + 1,
            updated_at: catchNowIso
          },
          { onConflict: "id" }
        );
        await admin
          .from("speaking_attempts")
          .update({ ai_status: "pending_retry", ai_release_at: releaseAtIso })
          .eq("id", att.id);
      }
    } catch (_releaseErr) {}
    return {
      ok: false,
      status: 500,
      error: errMsg
    };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const geminiApiKeys = loadGeminiApiKeys();
    const geminiModel = Deno.env.get("GEMINI_MODEL") || DEFAULT_GEMINI_MODEL;
    const geminiTranscribeModel = Deno.env.get("GEMINI_TRANSCRIBE_MODEL") || "";
    const geminiGradeModel = Deno.env.get("GEMINI_GRADE_MODEL") || "";
    const cronSecretEnv = Deno.env.get("CRON_SECRET") || "";

    if (!supabaseUrl || !supabaseServiceRoleKey) {
      return jsonResponse({ ok: false, error: "Thiếu cấu hình Supabase trên Edge Function." }, 500);
    }
    if (geminiApiKeys.length === 0) {
      return jsonResponse(
        { ok: false, error: "Chưa cấu hình GEMINI_API_KEYS / GEMINI_API_KEY trong Supabase Edge Functions Secrets." },
        500
      );
    }

    const admin = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });

    const body = await req.json().catch(() => ({}));
    const mode = String(body?.mode || "single").trim();

    const incomingCronSecret = req.headers.get("x-cron-secret") || "";
    const isCronCall = Boolean(cronSecretEnv && incomingCronSecret && incomingCronSecret === cronSecretEnv);

    let callerId = "";
    let callerEmail = "";
    let isTeacher = false;

    if (!isCronCall) {
      const authHeader = req.headers.get("Authorization") || "";
      if (!authHeader.startsWith("Bearer ")) {
        return jsonResponse({ ok: false, error: "Chưa đăng nhập." }, 401);
      }
      const jwt = authHeader.replace(/^Bearer\s+/i, "").trim();
      const { data: authData, error: authErr } = await admin.auth.getUser(jwt);
      if (authErr || !authData?.user) {
        return jsonResponse({ ok: false, error: "Phiên đăng nhập không hợp lệ: " + (authErr?.message || "") }, 401);
      }
      callerId = authData.user.id;
      callerEmail = String(authData.user.email || "").trim().toLowerCase();
      const { data: teacherRow } = await admin
        .from("teachers")
        .select("email")
        .ilike("email", callerEmail)
        .maybeSingle();
      isTeacher = Boolean(teacherRow) || callerEmail === "mtung0208@gmail.com";
    }

    // ========================================================================
    // MODE 1: HÀNG ĐỢI TỰ ĐỘNG CHẤM LẠI (pg_cron mỗi 2 phút hoặc Giáo viên bấm)
    // ========================================================================
    if (mode === "process_queue") {
      if (!isCronCall && !isTeacher) {
        return jsonResponse({ ok: false, error: "Chỉ hệ thống hoặc Giáo viên được chạy hàng đợi chấm bài." }, 403);
      }

      const queueStartMs = Date.now();
      const batchSize = Math.max(1, Math.min(20, Number(body?.batch_size) || 10));

      const retryReviewsQuery = admin
        .from("speaking_ai_reviews")
        .select("id, attempt_id, user_id, question_id, status, retry_count, grade_count, release_at, review_json, updated_at")
        .in("status", ["pending", "error", "grading"])
        .order("updated_at", { ascending: true })
        .limit(150);

      const [{ data: pendingAttemptsRaw, error: attErr }, { data: retryReviewsRaw }] = await Promise.all([
        admin
          .from("speaking_attempts")
          .select("*")
          .eq("is_submitted", true)
          .or("ai_status.is.null,ai_status.eq.,ai_status.eq.pending,ai_status.eq.pending_retry,ai_status.eq.grading,ai_status.eq.error")
          .order("submitted_at", { ascending: true })
          .limit(500),
        isTeacher ? retryReviewsQuery : retryReviewsQuery.lt("retry_count", MAX_AUTO_RETRIES)
      ]);

      if (attErr) {
        return jsonResponse({ ok: false, error: "Lỗi đọc danh sách bài nói chờ chấm: " + attErr.message }, 500);
      }

      const attemptPool: AttemptRow[] = Array.isArray(pendingAttemptsRaw) ? [...pendingAttemptsRaw] : [];
      const seenAttemptIds = new Set(attemptPool.map(a => a.id));

      // Bắt thêm các review pending/error bị lệch trạng thái với speaking_attempts
      const missingAttemptIds = (retryReviewsRaw || [])
        .map((r: ReviewRow) => r.attempt_id)
        .filter((id): id is string => Boolean(id) && !seenAttemptIds.has(id));

      if (missingAttemptIds.length > 0) {
        for (let i = 0; i < missingAttemptIds.length; i += 100) {
          const { data: extraAttempts } = await admin
            .from("speaking_attempts")
            .select("*")
            .in("id", missingAttemptIds.slice(i, i + 100))
            .eq("is_submitted", true);
          (extraAttempts || []).forEach((att: AttemptRow) => {
            if (!seenAttemptIds.has(att.id)) {
              seenAttemptIds.add(att.id);
              attemptPool.push(att);
            }
          });
        }
      }

      // Mỗi (user_id, question_id) chỉ lấy bản nộp mới nhất
      const latestByKey: Record<string, AttemptRow> = {};
      attemptPool.forEach((att: AttemptRow) => {
        const key = `${att.user_id}__${att.question_id}`;
        const prev = latestByKey[key];
        if (!prev) {
          latestByKey[key] = att;
          return;
        }
        const tPrev = new Date(prev.submitted_at || prev.created_at || 0).getTime();
        const tCurr = new Date(att.submitted_at || att.created_at || 0).getTime();
        if (tCurr >= tPrev) {
          latestByKey[key] = att;
        }
      });

      const reviewByKey: Record<string, ReviewRow> = {};
      (retryReviewsRaw || []).forEach((r: ReviewRow) => {
        if (!r) return;
        const k = r.user_id && r.question_id ? `${r.user_id}__${r.question_id}` : r.id;
        if (k) reviewByKey[k] = r;
      });

      const missingUsers = Array.from(
        new Set(
          Object.entries(latestByKey)
            .filter(([k]) => !reviewByKey[k])
            .map(([, att]) => att.user_id)
            .filter(Boolean)
        )
      );
      for (let i = 0; i < missingUsers.length; i += 50) {
        const chunkUsers = missingUsers.slice(i, i + 50);
        const { data: matchedRevs } = await admin
          .from("speaking_ai_reviews")
          .select("id, attempt_id, user_id, question_id, status, retry_count, grade_count, release_at, review_json, updated_at")
          .in("user_id", chunkUsers);
        (matchedRevs || []).forEach((r: ReviewRow) => {
          if (!r) return;
          const k = r.user_id && r.question_id ? `${r.user_id}__${r.question_id}` : r.id;
          if (k) reviewByKey[k] = r;
        });
      }

      const nowMs = Date.now();
      const emptyNoAudioAttempts: AttemptRow[] = [];
      const pendingList = Object.values(latestByKey)
        .filter((att: AttemptRow) => {
          const key = `${att.user_id}__${att.question_id}`;
          const rev = reviewByKey[key] || null;
          if (rev && rev.attempt_id === att.id && (rev.status === "ready" || rev.status === "no_audio")) return false;
          if (att.ai_status === "no_audio") return false;
          if (isGradingLockActive(att, rev, nowMs)) return false;
          if (!isTeacher && rev && rev.attempt_id === att.id && (rev.retry_count || 0) >= MAX_AUTO_RETRIES) return false;
          const wc = String(att.transcript || "").trim().split(/\s+/).filter(Boolean).length;
          if (!att.audio_path && wc < 2) {
            emptyNoAudioAttempts.push(att);
            return false;
          }
          // CHỈ áp dụng cooldown khi bài đã từng lỗi (status === "error" & retry_count > 0), không chặn bài mới nộp!
          if (
            !isTeacher &&
            rev &&
            rev.attempt_id === att.id &&
            rev.status === "error" &&
            (rev.retry_count || 0) > 0 &&
            rev.updated_at
          ) {
            const lastTryMs = new Date(rev.updated_at).getTime();
            const cooldownMs = getRetryCooldownMs(rev.retry_count || 0);
            if (!isNaN(lastTryMs) && nowMs - lastTryMs < cooldownMs) return false;
          }
          return true;
        })
        .sort((a, b) => {
          const keyA = `${a.user_id}__${a.question_id}`;
          const keyB = `${b.user_id}__${b.question_id}`;
          const revA = reviewByKey[keyA];
          const revB = reviewByKey[keyB];
          const isErrA = Boolean(revA && revA.attempt_id === a.id && revA.status === "error" && (revA.retry_count || 0) > 0);
          const isErrB = Boolean(revB && revB.attempt_id === b.id && revB.status === "error" && (revB.retry_count || 0) > 0);
          if (isErrA !== isErrB) return isErrA ? 1 : -1;
          if (isErrA && isErrB) {
            const retryDiff = (revA?.retry_count || 0) - (revB?.retry_count || 0);
            if (retryDiff !== 0) return retryDiff;
            const ua = new Date(revA?.updated_at || 0).getTime();
            const ub = new Date(revB?.updated_at || 0).getTime();
            if (ua !== ub) return ua - ub;
          }
          const ta = new Date(a.submitted_at || a.created_at || 0).getTime();
          const tb = new Date(b.submitted_at || b.created_at || 0).getTime();
          return ta - tb;
        });

      // Đánh dấu ngay các bài nộp rỗng (thiếu audio + transcript) là no_audio để không bao giờ kẹt hàng đợi
      if (emptyNoAudioAttempts.length > 0) {
        const nowIsoSkip = new Date().toISOString();
        const noAudioMsg =
          "Bản nộp không có tệp âm thanh và không có transcript văn bản để chấm. Học viên cần kiểm tra micro và ghi âm nộp lại.";
        for (const emptyAtt of emptyNoAudioAttempts.slice(0, 20)) {
          const emptyKey = `${emptyAtt.user_id}__${emptyAtt.question_id}`;
          const emptyRevId = reviewByKey[emptyKey]?.id || emptyKey;
          await admin.from("speaking_ai_reviews").upsert(
            {
              id: emptyRevId,
              attempt_id: emptyAtt.id,
              user_id: emptyAtt.user_id,
              topic_id: emptyAtt.topic_id || "",
              topic_title: String(emptyAtt.topic_title || emptyAtt.topic_id || "Speaking Part 1").trim(),
              question_id: emptyAtt.question_id,
              prompt_text: String(emptyAtt.prompt_text || emptyAtt.question_id || "").trim(),
              target_level: String(emptyAtt.target_level || "B1").toUpperCase() === "B2" ? "B2" : "B1",
              status: "no_audio",
              release_at: emptyAtt.ai_release_at || nowIsoSkip,
              error_message: noAudioMsg,
              grade_count: reviewByKey[emptyKey]?.grade_count || 0,
              retry_count: MAX_AUTO_RETRIES,
              updated_at: nowIsoSkip
            },
            { onConflict: "id" }
          );
          await admin.from("speaking_attempts").update({ ai_status: "no_audio" }).eq("id", emptyAtt.id);
        }
      }

      const slice = pendingList.slice(0, batchSize);
      const results: Array<{ id: string; ok: boolean; error?: string }> = [];
      let nextIdx = 0;
      let sharedRateLimited = false;
      const maxWorkers = geminiApiKeys.length <= 1 ? 2 : Math.min(6, Math.max(3, geminiApiKeys.length));
      const workerCount = Math.min(maxWorkers, slice.length);

      const runWorker = async (workerIdx: number) => {
        while (nextIdx < slice.length) {
          if (Date.now() - queueStartMs >= QUEUE_TIME_BUDGET_MS - 15_000) break;
          if (sharedRateLimited && workerIdx > 0) break;
          const myIdx = nextIdx++;
          const att = slice[myIdx];
          const key = `${att.user_id}__${att.question_id}`;
          const res = await gradeSingleAttempt(
            admin,
            geminiApiKeys,
            geminiModel,
            att,
            reviewByKey[key] || null,
            {
              isTeacherOrCron: true,
              releaseNow: false,
              timeBudgetMs: 65_000,
              transcribeModel: geminiTranscribeModel,
              gradeModel: geminiGradeModel
            }
          );
          results.push({ id: att.id, ok: res.ok, error: res.ok ? undefined : res.error });
          if ((res as { rateLimited?: boolean }).rateLimited) {
            sharedRateLimited = true;
            if (workerIdx > 0) break;
            await new Promise(r => setTimeout(r, 1500));
          } else if (nextIdx < slice.length) {
            await new Promise(r => setTimeout(r, sharedRateLimited ? 900 : 300));
          }
        }
      };

      await Promise.all(Array.from({ length: workerCount }, (_v, idx) => runWorker(idx)));

      return jsonResponse({
        ok: true,
        mode: "process_queue",
        api_keys_count: geminiApiKeys.length,
        pending_total: pendingList.length,
        processed: results.length,
        succeeded: results.filter(r => r.ok).length,
        failed: results.filter(r => !r.ok).length,
        results
      });
    }

    // ========================================================================
    // MODE 2: CHẤM 1 BẢN GHI ÂM CỤ THỂ (Học viên vừa nộp hoặc Giáo viên bấm chấm)
    // ========================================================================
    const attemptId = String(body?.attempt_id || "").trim();
    const releaseNow = Boolean(body?.release_now);
    const forceTeacher = Boolean(body?.force_teacher) && isTeacher;

    if (!attemptId) {
      return jsonResponse({ ok: false, error: "Thiếu attempt_id." }, 400);
    }

    const { data: att, error: attErr } = await admin
      .from("speaking_attempts")
      .select("*")
      .eq("id", attemptId)
      .maybeSingle();

    if (attErr) {
      return jsonResponse(
        { ok: false, error: `Lỗi đọc speaking_attempts (${attErr.code || "DB"}): ${attErr.message}` },
        500
      );
    }
    if (!att) {
      return jsonResponse({ ok: false, error: `Không tìm thấy bản ghi âm trên hệ thống (id: ${attemptId}).` }, 404);
    }
    if (att.user_id !== callerId && !isTeacher) {
      return jsonResponse({ ok: false, error: "Bạn không có quyền chấm bản ghi âm này." }, 403);
    }

    const { data: existingReview } = await admin
      .from("speaking_ai_reviews")
      .select("id, attempt_id, user_id, question_id, grade_count, retry_count, release_at, status, review_json, updated_at")
      .eq("user_id", att.user_id)
      .eq("question_id", att.question_id)
      .maybeSingle();

    const gradeRes = await gradeSingleAttempt(admin, geminiApiKeys, geminiModel, att, existingReview || null, {
      isTeacherOrCron: isTeacher,
      forceTeacher,
      releaseNow,
      timeBudgetMs: 115_000,
      transcribeModel: geminiTranscribeModel,
      gradeModel: geminiGradeModel,
      overridePromptText: body?.prompt_text ? String(body.prompt_text) : undefined,
      overrideTopicTitle: body?.topic_title ? String(body.topic_title) : undefined,
      overrideTargetLevel: body?.target_level ? String(body.target_level) : undefined,
      overrideReferenceSample: normalizeReferenceSample(body?.reference_sample)
    });

    if (!gradeRes.ok) {
      return jsonResponse({ ok: false, error: gradeRes.error }, gradeRes.status || 500);
    }

    return jsonResponse({
      ok: true,
      status: gradeRes.ai_status,
      release_at: gradeRes.release_at,
      transcript_source: (gradeRes as { transcript_source?: string }).transcript_source || "audio",
      audio_fallback_reason: (gradeRes as { audio_fallback_reason?: string }).audio_fallback_reason || "",
      recognized_transcript: gradeRes.recognized_transcript,
      review_json: isTeacher ? gradeRes.review_json : undefined
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Lỗi không xác định khi chấm bài nói.";
    return jsonResponse({ ok: false, error: msg }, 500);
  }
});
