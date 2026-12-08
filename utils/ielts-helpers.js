// ============================================================================
// SHARED PURE UTILITIES — IELTS LISTENING & SPEAKING PART 1
// Formatting, class-name parsing, IELTS band helpers, and course sample lookup.
// ============================================================================

(function () {
  "use strict";

  const CLASS_LIST = ["IELTS Basic"];
  const LEGACY_CLASS_MAP = {
    onb204: "IELTS Basic",
    cb221: "IELTS Basic"
  };

  const EXERCISES_CATALOG = [
    { id: "ex-01", num: "01", sectionGroup: "section1", track: "53.MP3", ieltsPart: "IELTS Part 1", questionType: "Note Completion", title: "Ex 01 - Health problems (53.MP3)", shortTitle: "Health problems" },
    { id: "ex-02", num: "02", sectionGroup: "section1", track: "54.MP3", ieltsPart: "IELTS Part 1", questionType: "Note Completion", title: "Ex 02 - In a camera shop (54.MP3)", shortTitle: "In a camera shop" },
    { id: "ex-03", num: "03", sectionGroup: "section1", track: "55.MP3", ieltsPart: "IELTS Part 1", questionType: "Table / Matching", title: "Ex 03 - In the restaurant (55.MP3)", shortTitle: "In the restaurant" },
    { id: "ex-04", num: "04", sectionGroup: "section1", track: "56.MP3", ieltsPart: "IELTS Part 1", questionType: "Form Completion", title: "Ex 04 - At the reception desk in a hotel (56.MP3)", shortTitle: "At the reception desk" },
    { id: "ex-05", num: "05", sectionGroup: "section1", track: "57.MP3", ieltsPart: "IELTS Part 2", questionType: "Sentence Completion", title: "Ex 05 - Christmas (57.MP3)", shortTitle: "Christmas" },
    { id: "ex-06", num: "06", sectionGroup: "section1", track: "58.MP3", ieltsPart: "IELTS Part 1/3", questionType: "Summary Completion", title: "Ex 06 - Trip to Stonehenge (58.MP3)", shortTitle: "Trip to Stonehenge" },
    { id: "ex-07", num: "07", sectionGroup: "section1", track: "59.MP3", ieltsPart: "IELTS Part 3", questionType: "Summary Completion", title: "Ex 07 - Marriage (59.MP3)", shortTitle: "Marriage" },
    { id: "ex-08", num: "08", sectionGroup: "section1", track: "60.MP3", ieltsPart: "IELTS Part 2", questionType: "Map Labelling", title: "Ex 08 - University campus (60.MP3)", shortTitle: "University campus" },
    { id: "ex-09", num: "09", sectionGroup: "section2", track: "61.MP3", ieltsPart: "IELTS Part 3/4", questionType: "Summary Completion", title: "Ex 09 - Music in New Orleans (61.MP3)", shortTitle: "Music in New Orleans" },
    { id: "ex-10", num: "10", sectionGroup: "section2", track: "62.MP3", ieltsPart: "IELTS Part 1", questionType: "Table Completion", title: "Ex 10 - Talking to a landlady (62.MP3)", shortTitle: "Talking to a landlady" },
    { id: "ex-11", num: "11", sectionGroup: "section2", track: "63.MP3", ieltsPart: "IELTS Part 2/4", questionType: "Pick from a List & Summary", title: "Ex 11 - The news (63.MP3)", shortTitle: "The news" },
    { id: "ex-12", num: "12", sectionGroup: "section2", track: "64.MP3", ieltsPart: "IELTS Part 2", questionType: "Multiple Choice & Note Completion", title: "Ex 12 - Some interesting places to go (64.MP3)", shortTitle: "Some interesting places" },
    { id: "ex-13", num: "13", sectionGroup: "section2", track: "65.MP3", ieltsPart: "IELTS Part 2", questionType: "Note & Table Completion", title: "Ex 13 - Trip to Belfast (65.MP3)", shortTitle: "Trip to Belfast" },
    { id: "ex-14", num: "14", sectionGroup: "section2", track: "66.MP3", ieltsPart: "IELTS Part 2/4", questionType: "Note, Table & Sentence Completion", title: "Ex 14 - TV and radio (66.MP3)", shortTitle: "TV and radio" },
    { id: "ex-15", num: "15", sectionGroup: "section2", track: "67.MP3", ieltsPart: "IELTS Part 2/4", questionType: "Table Completion & True/False", title: "Ex 15 - Sports (67.MP3)", shortTitle: "Sports" }
  ];

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function stripHtmlToPlain(raw) {
    return String(raw || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function formatDuration(sec) {
    const total = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  }

  function formatDateTime(isoOrText) {
    if (!isoOrText) return "";
    const d = new Date(isoOrText);
    if (isNaN(d.getTime())) return String(isoOrText);
    const pad = n => (n < 10 ? "0" + n : "" + n);
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function formatRemainingTime(isoReleaseAt) {
    if (!isoReleaseAt) return "";
    const targetMs = new Date(isoReleaseAt).getTime();
    if (isNaN(targetMs)) return "";
    const diffMs = targetMs - Date.now();
    if (diffMs <= 0) return "";
    const totalMins = Math.ceil(diffMs / 60000);
    const hours = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    if (hours > 0 && mins > 0) return `${hours} giờ ${mins} phút`;
    if (hours > 0) return `${hours} giờ`;
    return `${Math.max(1, mins)} phút`;
  }

  function normalizeClassName(rawClass) {
    const trimmed = String(rawClass || "").trim();
    if (!trimmed) return "";
    const lowered = trimmed.toLowerCase();
    const found = CLASS_LIST.find(c => c.toLowerCase() === lowered);
    if (found) return found;
    if (LEGACY_CLASS_MAP[lowered]) return LEGACY_CLASS_MAP[lowered];
    return "";
  }

  function parseFullNameAndClass(rawFullName) {
    const raw = String(rawFullName || "").trim();
    const match = raw.match(/^\[([^\]]+)\]\s*(.*)$/);
    if (match) {
      const candidateClass = normalizeClassName(match[1]);
      if (candidateClass) {
        return { className: candidateClass, fullName: match[2].trim() };
      }
    }
    return { className: "", fullName: raw };
  }

  function formatStoredFullName(fullName, className) {
    const cleanName = String(fullName || "").trim();
    const upperClass = normalizeClassName(className);
    return upperClass ? `[${upperClass}] ${cleanName}` : cleanName;
  }

  function getInitials(name) {
    const parts = String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length === 0) return "HV";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function renderGoogleIconSvg(size) {
    const s = size || 18;
    return `
      <svg width="${s}" height="${s}" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
      </svg>
    `;
  }

  function estimateIeltsBand(correct, total) {
    if (!total || total <= 0) return "—";
    const pct = (correct / total) * 100;
    if (pct >= 95) return "Band 9.0";
    if (pct >= 88) return "Band 8.5";
    if (pct >= 80) return "Band 8.0";
    if (pct >= 72) return "Band 7.5";
    if (pct >= 65) return "Band 7.0";
    if (pct >= 58) return "Band 6.5";
    if (pct >= 50) return "Band 6.0";
    if (pct >= 42) return "Band 5.5";
    if (pct >= 34) return "Band 5.0";
    if (pct >= 25) return "Band 4.5";
    return "Band 4.0";
  }

  function getBandColorClass(pct) {
    if (pct >= 80) return "band-high";
    if (pct >= 60) return "band-mid";
    return "band-low";
  }

  function roundIeltsBand(score) {
    const n = Number(score);
    if (!Number.isFinite(n)) return null;
    const clamped = Math.max(0, Math.min(9, n));
    return Math.round(clamped * 2) / 2;
  }

  function formatIeltsBand(score) {
    const r = roundIeltsBand(score);
    if (r === null) return "";
    return `Band ${r.toFixed(1)}`;
  }

  function extractIeltsBandNumber(text) {
    const m = String(text || "").match(/band\s*([0-9](?:[.,][05])?)/i);
    if (!m) return null;
    const n = Number(m[1].replace(",", "."));
    return Number.isFinite(n) && n >= 0 && n <= 9 ? roundIeltsBand(n) : null;
  }

  function stripLegacyVstepScores(text) {
    return String(text || "")
      .replace(/[·\-–—]?\s*\(?\s*\d+([.,]\d+)?\s*\/\s*10\s*\)?/gi, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  function formatCleanBandLabel(rawBand, rawAssess, rawScore) {
    const fromRawBand = extractIeltsBandNumber(rawBand);
    if (fromRawBand !== null) return `Band ${fromRawBand.toFixed(1)}`;

    if (rawScore !== null && rawScore !== undefined && rawScore !== "") {
      const n = Number(rawScore);
      if (Number.isFinite(n) && n >= 0 && n <= 9) {
        return formatIeltsBand(n);
      }
    }

    const fromAssess = extractIeltsBandNumber(rawAssess);
    if (fromAssess !== null) return `Band ${fromAssess.toFixed(1)}`;

    const cleaned = stripLegacyVstepScores(rawBand);
    const combined = `${cleaned} ${rawAssess || ""}`.toLowerCase();
    if (/xấp xỉ\s*c1|gần\s*(đạt\s*)?(mức\s*)?c1/.test(combined)) return "Xấp xỉ C1";
    if (/đạt\s*(mức\s*)?c1|\bc1\b/.test(combined)) return "Đạt C1";
    if (/xấp xỉ\s*b2|gần\s*(đạt\s*)?(mức\s*)?b2|b1\+/.test(combined)) return "Xấp xỉ B2";
    if (/đạt\s*(mức\s*)?b2|\bb2\b/.test(combined)) return "Đạt B2";
    if (/chưa\s*đạt\s*(mức\s*)?b1|dưới\s*b1|\ba1\b|\ba2\b/.test(combined)) return "Chưa đạt B1";
    if (/xấp xỉ\s*b1|gần\s*(đạt\s*)?(mức\s*)?b1/.test(combined)) return "Xấp xỉ B1";
    if (/đạt\s*(mức\s*)?b1|\bb1\b/.test(combined)) return "Đạt B1";
    return cleaned || "";
  }

  function isCorrectionOnlyClass(_className) {
    return false;
  }

  function getBandToneClass(bandLabel) {
    const ieltsNum = extractIeltsBandNumber(bandLabel);
    if (ieltsNum !== null) {
      if (ieltsNum >= 7.5) return "band-achieved band-c1";
      if (ieltsNum >= 6.5) return "band-achieved band-b2";
      if (ieltsNum >= 5.5) return "band-achieved band-b1";
      if (ieltsNum >= 4.5) return "band-approx";
      return "band-below";
    }
    const lower = String(bandLabel || "").toLowerCase();
    if (lower.includes("chưa đạt")) return "band-below";
    if (lower.includes("xấp xỉ")) return "band-approx";
    if (lower.includes("c1")) return "band-achieved band-c1";
    if (lower.includes("b2")) return "band-achieved band-b2";
    return "band-achieved band-b1";
  }

  function getSpeakingReferenceSample(questionId, topicId) {
    const topics = Array.isArray(window.SPEAKING_TOPICS) ? window.SPEAKING_TOPICS : [];
    if (topics.length === 0 || (!questionId && !topicId)) return null;
    let matchedTopic = null;
    let matchedQuestion = null;

    for (let i = 0; i < topics.length; i++) {
      const t = topics[i];
      if (!t) continue;
      if (topicId && t.id === topicId) matchedTopic = t;
      const qs = Array.isArray(t.questions) ? t.questions : [];
      if (questionId) {
        for (let j = 0; j < qs.length; j++) {
          if (qs[j] && qs[j].id === questionId) {
            matchedTopic = t;
            matchedQuestion = qs[j];
            break;
          }
        }
      }
      if (matchedQuestion) break;
    }

    if (!matchedTopic) return null;
    const b1 = (matchedQuestion && matchedQuestion.levels && matchedQuestion.levels.b1) || {};
    const b2 = (matchedQuestion && matchedQuestion.levels && matchedQuestion.levels.b2) || {};
    const b1Model = stripHtmlToPlain(b1.modelAnswer);
    const b2Model = stripHtmlToPlain(b2.modelAnswer);
    const b1Vocab = Array.isArray(b1.vocab) ? b1.vocab.map(v => stripHtmlToPlain(v && v.word)).filter(Boolean) : [];
    const b2Vocab = Array.isArray(b2.vocab) ? b2.vocab.map(v => stripHtmlToPlain(v && v.word)).filter(Boolean) : [];
    const ownSet = new Set([...b1Vocab, ...b2Vocab].map(w => w.toLowerCase()));
    const topicVocab = [];
    const seenTopic = new Set();

    (matchedTopic.questions || []).forEach(q => {
      if (!q || !q.levels) return;
      [q.levels.b2, q.levels.b1].forEach(lv => {
        if (!lv || !Array.isArray(lv.vocab)) return;
        lv.vocab.forEach(v => {
          const w = stripHtmlToPlain(v && v.word);
          const low = w.toLowerCase();
          if (w && !ownSet.has(low) && !seenTopic.has(low)) {
            seenTopic.add(low);
            topicVocab.push(w);
          }
        });
      });
    });

    if (!b1Model && !b2Model && b1Vocab.length === 0 && b2Vocab.length === 0 && topicVocab.length === 0) {
      return null;
    }
    return {
      b1_model: b1Model,
      b2_model: b2Model,
      b1_vocab: b1Vocab.slice(0, 10),
      b2_vocab: b2Vocab.slice(0, 10),
      topic_vocab: topicVocab.slice(0, 12)
    };
  }

  window.IeltsHelpers = {
    CLASS_LIST,
    EXERCISES_CATALOG,
    escapeHtml,
    stripHtmlToPlain,
    formatDuration,
    formatDateTime,
    formatRemainingTime,
    normalizeClassName,
    parseFullNameAndClass,
    formatStoredFullName,
    getInitials,
    renderGoogleIconSvg,
    estimateIeltsBand,
    getBandColorClass,
    roundIeltsBand,
    formatIeltsBand,
    extractIeltsBandNumber,
    stripLegacyVstepScores,
    formatCleanBandLabel,
    isCorrectionOnlyClass,
    getBandToneClass,
    getSpeakingReferenceSample
  };
})();
