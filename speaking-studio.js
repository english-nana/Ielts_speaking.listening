// ============================================================================
// SPEAKING PART 1 — INTERACTIVE STUDIO MODULE (VERBATIM FROM VSTEP SPEAKING)
// Uses IELTS Listening's Supabase project & student accounts via window.ListeningCloud
// ============================================================================

(function () {
  const CLOUD = window.SpeakingCloud || window.ListeningCloud;
  const ALL_GROUPS = Array.isArray(window.SPEAKING_GROUPS) ? window.SPEAKING_GROUPS : [];
  const ALL_TOPICS = (window.SPEAKING_TOPICS || []).filter(t => !t.part || t.part === "part1");
  const escapeHtml = CLOUD ? CLOUD.escapeHtml : s => String(s || "");
  const formatDuration = CLOUD ? CLOUD.formatDuration : s => `${Math.floor((s || 0) / 60)}:${String((s || 0) % 60).padStart(2, "0")}`;
  const RELEASE_HOURS = (CLOUD && CLOUD.RELEASE_DELAY_HOURS) || 6;
  const MAX_REC_SEC = 45;

  function getGroupById(groupId) {
    return ALL_GROUPS.find(g => g.id === groupId) || null;
  }

  function getGroupForTopic(topic) {
    if (!topic) return ALL_GROUPS[0] || null;
    if (topic.groupId) {
      const found = getGroupById(topic.groupId);
      if (found) return found;
    }
    return ALL_GROUPS[0] || null;
  }

  // Build question lookup catalog (Part 1 only)
  const QUESTION_CATALOG = [];
  const QUESTION_META_BY_ID = {};
  ALL_TOPICS.forEach(t => {
    (t.questions || []).forEach((q, idx) => {
      const meta = {
        part: "part1",
        partLabel: "Part 1",
        topicId: t.id,
        topicNumber: t.number,
        topicTitle: t.title,
        topicTitleVi: t.titleVi,
        questionId: q.id,
        questionIndex: idx,
        questionNum: q.num || idx + 1,
        prompt: q.prompt
      };
      QUESTION_CATALOG.push(meta);
      QUESTION_META_BY_ID[q.id] = meta;
    });
  });

  // Runtime state
  let accountRef = null; // { id, name, className, email, savedVocab, questionsData }
  let isTeacherMode = false;
  let localPreviewMode = false;
  let hostCallbacks = {
    onStateChanged: () => {},
    onOpenStudioView: () => {},
    onOpenHubView: () => {},
    onOpenHomeView: () => {}
  };

  const state = {
    currentTopicId: ALL_TOPICS[0] ? ALL_TOPICS[0].id : "topic-home",
    currentQuestionIndex: 0,
    selectedLevel: "b1", // "b1" | "b2"
    reviewsByQuestionId: {},
    isPreparingMic: false,
    isRecording: false,
    isFinalizingRecording: false,
    recordingSeconds: 0,
    liveTranscript: "",
    isSubmitting: false,
    submitErrorMsg: "",
    vocabModalOpen: false,
    vocabSearchQuery: "",
    ideaBankModalGroupId: null,
    ideaBankHubTab: ALL_GROUPS.reduce((acc, g) => {
      acc[g.id] = "pieces";
      return acc;
    }, {}),
    ideaPiecesLang: "vi", // "vi" | "en"
    hubStatusFilter: "all",
    part1CollapsedGroups: {},
    sbPart1OpenGroupId: ALL_GROUPS[0] ? ALL_GROUPS[0].id : null,
    isStudioActive: false
  };

  let mediaRecorder = null;
  let activeMediaStream = null;
  let activeMicMonitorStop = null;
  let isStartingRecording = false;
  let recordingSessionSeq = 0;
  let activeSpeechSessionSeq = 0;
  let finalizedSessionSeq = 0;
  let recordingTimer = null;
  let speechRecognizer = null;
  let persistedTranscript = "";
  let sessionFinalText = "";
  let sessionInterimText = "";
  let latestCreatedTake = null;
  let notifPollTimer = null;
  let lastReviewsRefreshMs = 0;
  let reviewsRefreshInFlight = false;
  let lastActiveSyncMs = 0;
  let loadingUserId = "";
  let loadingUserPromise = null;
  const noteSaveTimers = {};
  const pendingDraftUploads = {};

  // ==========================================================================
  // HELPERS
  // ==========================================================================
  function getTopicIdForQuestion(qId) {
    const meta = QUESTION_META_BY_ID[qId];
    return meta ? meta.topicId : state.currentTopicId;
  }

  function ensureQuestionData(questionsData, qId) {
    if (!questionsData[qId]) {
      questionsData[qId] = {
        ideaNote: "",
        attempts: [],
        selectedTakeId: null,
        submittedTakeId: null,
        submittedAt: null,
        submittedAtIso: "",
        targetLevel: "B1",
        aiStatus: "",
        aiReleaseAt: ""
      };
    }
    return questionsData[qId];
  }

  function getQuestionData(qId) {
    if (!accountRef) return { ideaNote: "", attempts: [], selectedTakeId: null, submittedTakeId: null };
    if (!accountRef.questionsData) accountRef.questionsData = {};
    return ensureQuestionData(accountRef.questionsData, qId);
  }

  function getCurrentTopic() {
    return ALL_TOPICS.find(t => t.id === state.currentTopicId) || ALL_TOPICS[0];
  }

  function getCurrentQuestion() {
    const topic = getCurrentTopic();
    if (!topic || !topic.questions || !topic.questions.length) return null;
    return topic.questions[state.currentQuestionIndex] || topic.questions[0];
  }

  function clearAllNoteSaveTimers() {
    Object.keys(noteSaveTimers).forEach(k => {
      clearTimeout(noteSaveTimers[k]);
      delete noteSaveTimers[k];
    });
  }

  function revokeTakeBlobUrl(takeObj) {
    if (takeObj && takeObj._isLocalBlobUrl && takeObj.audioDataUrl) {
      try { URL.revokeObjectURL(takeObj.audioDataUrl); } catch (e) {}
      takeObj.audioDataUrl = null;
      takeObj._isLocalBlobUrl = false;
    }
  }

  function revokeAllLocalBlobUrls() {
    if (!accountRef || !accountRef.questionsData) return;
    Object.values(accountRef.questionsData).forEach(qd => {
      (qd.attempts || []).forEach(att => revokeTakeBlobUrl(att));
    });
  }

  function isAnyAudioPlaying() {
    const players = document.querySelectorAll("#speaking-studio audio");
    for (let i = 0; i < players.length; i++) {
      if (!players[i].paused && !players[i].ended) return true;
    }
    return false;
  }

  function touchLastActive(force) {
    const client = CLOUD && CLOUD.getClient ? CLOUD.getClient() : null;
    if (!client || !accountRef || localPreviewMode) return;
    const now = Date.now();
    if (!force && now - lastActiveSyncMs < 120000) return;
    lastActiveSyncMs = now;
    client
      .from("profiles")
      .update({ last_active_at: new Date(now).toISOString() })
      .eq("id", accountRef.id)
      .then(() => {})
      .catch(() => {});
  }

  function generateUniqueTakeId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return `take_${crypto.randomUUID()}`;
    }
    return `take_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  function updateTakeUploadBadgeInPlace(takeObj) {
    if (!takeObj) return;
    const el = document.querySelector(`[data-upload-badge="${takeObj.id}"]`);
    if (!el) return;
    if (takeObj.uploadStatus === "uploading") {
      el.innerHTML = `<span style="font-size:11px;font-weight:600;color:#92400E;background:#FFFBEB;border:1px solid #FDE68A;padding:2px 7px;border-radius:4px;">⏳ Đang lưu âm thanh...</span>`;
    } else if (takeObj.uploadStatus === "failed") {
      el.innerHTML = `<span style="font-size:11px;font-weight:600;color:#B91C1C;background:#FEF2F2;border:1px solid #FECACA;padding:2px 7px;border-radius:4px;">⚠️ Lưu âm thanh lỗi</span>`;
    } else {
      el.innerHTML = "";
    }
  }

  function updateTakeTranscriptInPlace(takeObj) {
    if (!takeObj) return;
    const el = document.querySelector(`[data-take-transcript="${takeObj.id}"]`);
    if (!el) return;
    if (takeObj.transcript) {
      el.classList.remove("placeholder");
      el.textContent = `“${takeObj.transcript}”`;
    }
  }

  function isCorrectionOnlyStudent() {
    return Boolean(
      accountRef &&
        CLOUD &&
        typeof CLOUD.isCorrectionOnlyClass === "function" &&
        CLOUD.isCorrectionOnlyClass(accountRef.className)
    );
  }

  let cachedEnVoice = null;
  function resolveEnglishVoice() {
    if (cachedEnVoice) return cachedEnVoice;
    if (!("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || !voices.length) return null;
    cachedEnVoice =
      voices.find(v => v.lang === "en-US" && /Google|Samantha|Alex|Natural/i.test(v.name)) ||
      voices.find(v => v.lang.startsWith("en-US")) ||
      voices.find(v => v.lang.startsWith("en")) ||
      null;
    return cachedEnVoice;
  }
  if ("speechSynthesis" in window && typeof window.speechSynthesis.addEventListener === "function") {
    window.speechSynthesis.addEventListener("voiceschanged", () => {
      cachedEnVoice = null;
      resolveEnglishVoice();
    });
  }

  function stopSpeakingTts() {
    if ("speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch (_e) {}
    }
  }

  function speakEnglishText(rawText) {
    if (!("speechSynthesis" in window) || !rawText) return;
    const clean = String(rawText).replace(/<[^>]*>?/gm, "").trim();
    if (!clean) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = "en-US";
    utter.rate = 0.92;
    const enVoice = resolveEnglishVoice();
    if (enVoice) utter.voice = enVoice;
    window.speechSynthesis.speak(utter);
  }

  // ==========================================================================
  // CLOUD DATA LOADING & SYNC (LISTENING SUPABASE PROJECT)
  // ==========================================================================
  async function ensureSignedUrlsForQuestion(qId) {
    if (!accountRef || !accountRef.questionsData || localPreviewMode || !CLOUD) return;
    const qData = accountRef.questionsData[qId];
    if (!qData || !Array.isArray(qData.attempts)) return;

    const paths = qData.attempts
      .filter(a => a.audioPath && !a.audioDataUrl)
      .map(a => a.audioPath);
    if (paths.length === 0) return;

    const urlMap = await CLOUD.getSignedAudioUrls(paths);
    let updated = false;
    qData.attempts.forEach(a => {
      if (a.audioPath && !a.audioDataUrl && urlMap[a.audioPath]) {
        a.audioDataUrl = urlMap[a.audioPath];
        updated = true;
      }
    });

    if (updated && state.isStudioActive && getCurrentQuestion() && getCurrentQuestion().id === qId) {
      qData.attempts.forEach(a => {
        if (!a.audioDataUrl) return;
        const audioEl = document.querySelector(`audio[data-take-id="${a.id}"]`);
        if (audioEl && !audioEl.getAttribute("src")) {
          audioEl.setAttribute("src", a.audioDataUrl);
          if (!audioEl._retryBound) {
            audioEl._retryBound = true;
            audioEl.addEventListener("error", async () => {
              if (!a.audioPath || audioEl.dataset.retried === "1") return;
              audioEl.dataset.retried = "1";
              if (CLOUD.invalidateSignedAudioUrl) CLOUD.invalidateSignedAudioUrl(a.audioPath);
              const freshMap = await CLOUD.getSignedAudioUrls([a.audioPath]);
              if (freshMap[a.audioPath]) {
                a.audioDataUrl = freshMap[a.audioPath];
                audioEl.setAttribute("src", freshMap[a.audioPath]);
                audioEl.load();
              }
            });
          }
        }
      });
    }
  }

  async function initForUser(userAccount, isTeacher, isLocalPreview) {
    if (!userAccount) return;
    const uid = userAccount.id;
    isTeacherMode = Boolean(isTeacher);
    localPreviewMode = Boolean(isLocalPreview);

    if (loadingUserId === uid && loadingUserPromise) {
      return loadingUserPromise;
    }

    // Initialize in-memory structure right away so UI renders cleanly
    if (!accountRef || accountRef.id !== uid) {
      revokeAllLocalBlobUrls();
      accountRef = {
        id: uid,
        name: userAccount.name || "",
        className: userAccount.className || "",
        email: userAccount.email || "",
        savedVocab: [],
        questionsData: {}
      };
      state.reviewsByQuestionId = {};
    } else {
      accountRef.name = userAccount.name || accountRef.name;
      accountRef.className = userAccount.className || accountRef.className;
      accountRef.email = userAccount.email || accountRef.email;
    }

    if (localPreviewMode || !CLOUD || !CLOUD.getClient()) {
      notifyHostAndRefreshViews();
      return;
    }

    const client = CLOUD.getClient();
    loadingUserId = uid;
    loadingUserPromise = (async () => {
      try {
        const [vocabRes, attemptsRes, notesRes, reviewsRes] = await Promise.all([
          CLOUD.fetchAllRows(() =>
            client
              .from("student_vocab")
              .select("*")
              .eq("user_id", uid)
              .order("created_at", { ascending: false })
              .order("id", { ascending: true })
          ).catch(() => ({ data: [], error: null })),
          CLOUD.fetchAllRows(() =>
            client
              .from("speaking_attempts")
              .select("*")
              .eq("user_id", uid)
              .order("created_at", { ascending: true })
              .order("id", { ascending: true })
          ).catch(() => ({ data: [], error: null })),
          client.from("question_notes").select("*").eq("user_id", uid).then(r => r, () => ({ data: [], error: null })),
          client.from("speaking_ai_reviews").select("*").eq("user_id", uid).then(r => r, () => ({ data: [], error: null }))
        ]);

        if (!accountRef || accountRef.id !== uid) return;

        const savedVocab = Array.isArray(vocabRes && vocabRes.data)
          ? vocabRes.data.map(row => ({
              word: row.word,
              ipa: row.ipa || "",
              pos: row.pos || "",
              meaning: row.meaning || "",
              example: row.example || "",
              topic: row.topic || ""
            }))
          : [];

        const questionsData = {};

        const noteRows = Array.isArray(notesRes && notesRes.data) ? notesRes.data : [];
        noteRows.forEach(n => {
          if (n && n.question_id && QUESTION_META_BY_ID[n.question_id]) {
            const qd = ensureQuestionData(questionsData, n.question_id);
            qd.ideaNote = n.idea_note || "";
          }
        });

        const attemptRows = Array.isArray(attemptsRes && attemptsRes.data) ? attemptsRes.data : [];
        const submittedCandidateByQ = {};
        attemptRows.forEach(row => {
          if (!row || !QUESTION_META_BY_ID[row.question_id]) return;
          const qd = ensureQuestionData(questionsData, row.question_id);
          qd.attempts.push({
            id: row.id,
            num: row.take_number || qd.attempts.length + 1,
            createdAt: CLOUD.formatDateTime(row.created_at),
            durationSec: row.duration_sec || 0,
            audioDataUrl: null,
            _isLocalBlobUrl: false,
            audioPath: row.audio_path || "",
            transcript: row.transcript || "",
            targetLevel: String(row.target_level || "B1").toUpperCase(),
            teacherFeedback: row.teacher_feedback || "",
            teacherScore: row.teacher_score || "",
            aiStatus: row.ai_status || "",
            aiReleaseAt: row.ai_release_at || ""
          });
          if (row.is_submitted || Boolean(row.submitted_at)) {
            const prevCand = submittedCandidateByQ[row.question_id];
            const currIsPrimary = Boolean(row.is_submitted);
            const prevIsPrimary = prevCand ? Boolean(prevCand.is_submitted) : false;
            const currTime = new Date(row.submitted_at || row.created_at || 0).getTime();
            const prevTime = prevCand ? new Date(prevCand.submitted_at || prevCand.created_at || 0).getTime() : -1;
            if (!prevCand || (currIsPrimary && !prevIsPrimary) || (currIsPrimary === prevIsPrimary && currTime >= prevTime)) {
              submittedCandidateByQ[row.question_id] = row;
            }
          }
        });

        Object.keys(submittedCandidateByQ).forEach(qId => {
          const row = submittedCandidateByQ[qId];
          const qd = questionsData[qId];
          if (!qd || !row) return;
          const subIso = row.submitted_at || row.created_at || "";
          qd.submittedTakeId = row.id;
          qd.submittedAt = CLOUD.formatDateTime(subIso);
          qd.submittedAtIso = subIso;
          qd.targetLevel = String(row.target_level || "B1").toUpperCase();
          qd.aiStatus = row.ai_status || "";
          qd.aiReleaseAt =
            row.ai_release_at ||
            (subIso ? new Date(new Date(subIso).getTime() + RELEASE_HOURS * 3600 * 1000).toISOString() : "");
          qd.selectedTakeId = row.id;
        });

        Object.values(questionsData).forEach(qd => {
          if (!qd.selectedTakeId && qd.attempts.length > 0) {
            qd.selectedTakeId = qd.attempts[qd.attempts.length - 1].id;
          }
        });

        const reviewsMap = {};
        const reviewRows = Array.isArray(reviewsRes && reviewsRes.data) ? reviewsRes.data : [];
        reviewRows.forEach(r => {
          if (r && r.question_id && QUESTION_META_BY_ID[r.question_id]) {
            reviewsMap[r.question_id] = r;
          }
        });

        accountRef.savedVocab = savedVocab;
        accountRef.questionsData = questionsData;
        state.reviewsByQuestionId = reviewsMap;
        lastReviewsRefreshMs = Date.now();

        startNotificationPolling();
        notifyHostAndRefreshViews();

        if (state.isStudioActive && getCurrentQuestion()) {
          ensureSignedUrlsForQuestion(getCurrentQuestion().id);
        }
      } catch (e) {
        notifyHostAndRefreshViews();
      }
    })();

    try {
      await loadingUserPromise;
    } finally {
      if (loadingUserId === uid) {
        loadingUserId = "";
        loadingUserPromise = null;
      }
    }
  }

  function resetForSignOut() {
    stopActiveRecordingIfAny();
    stopSpeakingTts();
    stopNotificationPolling();
    clearAllNoteSaveTimers();
    revokeAllLocalBlobUrls();
    if (CLOUD && CLOUD.clearSignedAudioUrlCache) CLOUD.clearSignedAudioUrlCache();
    accountRef = null;
    isTeacherMode = false;
    localPreviewMode = false;
    state.reviewsByQuestionId = {};
    state.vocabModalOpen = false;
    state.vocabSearchQuery = "";
    state.ideaBankModalGroupId = null;
    state.submitErrorMsg = "";
    state.isSubmitting = false;
    state.isStudioActive = false;
    renderSpeakingVocabModal();
  }

  function saveIdeaNoteImmediate(qId, noteVal) {
    if (noteSaveTimers[qId]) {
      clearTimeout(noteSaveTimers[qId]);
      delete noteSaveTimers[qId];
    }
    const client = CLOUD && CLOUD.getClient ? CLOUD.getClient() : null;
    if (!client || !accountRef || localPreviewMode) return;
    client
      .from("question_notes")
      .upsert(
        {
          user_id: accountRef.id,
          question_id: qId,
          idea_note: String(noteVal || ""),
          updated_at: new Date().toISOString()
        },
        { onConflict: "user_id,question_id" }
      )
      .then(() => {})
      .catch(() => {});
  }

  function scheduleSaveIdeaNote(qId, noteVal) {
    if (noteSaveTimers[qId]) clearTimeout(noteSaveTimers[qId]);
    noteSaveTimers[qId] = setTimeout(() => {
      delete noteSaveTimers[qId];
      saveIdeaNoteImmediate(qId, noteVal);
    }, 650);
  }

  function getReleasedReview(qId) {
    const rev = (state.reviewsByQuestionId && state.reviewsByQuestionId[qId]) || null;
    if (!rev || rev.status !== "ready" || !rev.review_json) return null;
    const qData = accountRef && accountRef.questionsData ? accountRef.questionsData[qId] : null;
    if (qData && qData.submittedTakeId && rev.attempt_id && rev.attempt_id !== qData.submittedTakeId) {
      return null;
    }
    const relMs = new Date(rev.release_at || 0).getTime();
    if (!isNaN(relMs) && relMs > Date.now() && !isTeacherMode) return null;
    return rev;
  }

  async function markReviewAsSeen(qId) {
    const rev = getReleasedReview(qId);
    if (!rev || rev.student_seen_at) return;
    const client = CLOUD && CLOUD.getClient ? CLOUD.getClient() : null;
    rev.student_seen_at = new Date().toISOString();
    if (hostCallbacks.onStateChanged) hostCallbacks.onStateChanged();
    if (!client || localPreviewMode) return;
    try {
      await client.rpc("mark_speaking_review_seen", { p_review_id: rev.id || qId });
    } catch (e) {}
  }

  function getAllSubmittedItems() {
    if (!accountRef || !accountRef.questionsData) return [];
    const items = [];
    Object.keys(accountRef.questionsData).forEach(qId => {
      const qData = accountRef.questionsData[qId];
      if (!qData || !qData.submittedTakeId) return;
      const qMeta = QUESTION_META_BY_ID[qId];
      if (!qMeta) return;
      const att = (qData.attempts || []).find(a => a.id === qData.submittedTakeId) || null;
      const releasedReview = getReleasedReview(qId);
      const subMs = new Date(qData.submittedAtIso || 0).getTime() || 0;
      const releaseMs = releasedReview
        ? new Date(releasedReview.release_at || 0).getTime() || subMs
        : subMs;
      items.push({
        qId,
        qMeta,
        qData,
        att,
        releasedReview,
        submittedAtFormatted: qData.submittedAt || (att && att.createdAt) || "",
        submittedAtMs: subMs,
        releaseMs,
        aiReleaseAt: qData.aiReleaseAt || (att && att.aiReleaseAt) || "",
        targetLevel: (releasedReview && releasedReview.target_level) || qData.targetLevel || (att && att.targetLevel) || "B1"
      });
    });
    items.sort((a, b) => (b.submittedAtMs || 0) - (a.submittedAtMs || 0));
    return items;
  }

  async function refreshStudentReviews(force) {
    const client = CLOUD && CLOUD.getClient ? CLOUD.getClient() : null;
    if (!client || !accountRef || localPreviewMode || reviewsRefreshInFlight || state.isRecording) return;
    if (!force && getAllSubmittedItems().length === 0) return;
    const now = Date.now();
    if (!force && now - lastReviewsRefreshMs < 30000) return;

    reviewsRefreshInFlight = true;
    try {
      const [revRes, subAttRes] = await Promise.all([
        client.from("speaking_ai_reviews").select("*").eq("user_id", accountRef.id),
        client
          .from("speaking_attempts")
          .select("id, question_id, transcript, teacher_feedback, teacher_score, ai_status, ai_release_at, target_level")
          .eq("user_id", accountRef.id)
          .eq("is_submitted", true)
      ]);
      lastReviewsRefreshMs = Date.now();

      let changed = false;

      if (Array.isArray(revRes.data)) {
        const nextMap = {};
        revRes.data.forEach(r => {
          if (r && r.question_id && QUESTION_META_BY_ID[r.question_id]) nextMap[r.question_id] = r;
        });
        const oldKeys = Object.keys(state.reviewsByQuestionId || {}).sort();
        const newKeys = Object.keys(nextMap).sort();
        if (JSON.stringify(newKeys) !== JSON.stringify(oldKeys)) {
          changed = true;
        } else {
          newKeys.forEach(k => {
            const oldR = state.reviewsByQuestionId[k];
            const newR = nextMap[k];
            if (
              !oldR ||
              oldR.attempt_id !== newR.attempt_id ||
              oldR.status !== newR.status ||
              oldR.updated_at !== newR.updated_at ||
              oldR.release_at !== newR.release_at ||
              oldR.student_seen_at !== newR.student_seen_at
            ) {
              changed = true;
            }
          });
        }
        state.reviewsByQuestionId = nextMap;
      }

      if (!subAttRes.error && Array.isArray(subAttRes.data) && accountRef.questionsData) {
        const activeSubByQ = {};
        subAttRes.data.forEach(row => {
          if (!row || !QUESTION_META_BY_ID[row.question_id]) return;
          activeSubByQ[row.question_id] = row;
          const qd = accountRef.questionsData[row.question_id];
          if (!qd) return;
          if (row.ai_release_at && qd.aiReleaseAt !== row.ai_release_at) {
            qd.aiReleaseAt = row.ai_release_at;
            changed = true;
          }
          if (row.ai_status && qd.aiStatus !== row.ai_status) {
            qd.aiStatus = row.ai_status;
            changed = true;
          }
          const attObj = (qd.attempts || []).find(a => a.id === row.id);
          if (attObj) {
            const serverTranscript = typeof row.transcript === "string" ? row.transcript.trim() : "";
            const isGradedStatus = row.ai_status === "scheduled" || row.ai_status === "ready";
            if (
              serverTranscript !== (attObj.transcript || "").trim() &&
              (isGradedStatus || serverTranscript.length > (attObj.transcript || "").trim().length)
            ) {
              attObj.transcript = serverTranscript;
              changed = true;
            }
            if (
              attObj.teacherFeedback !== (row.teacher_feedback || "") ||
              attObj.teacherScore !== (row.teacher_score || "")
            ) {
              attObj.teacherFeedback = row.teacher_feedback || "";
              attObj.teacherScore = row.teacher_score || "";
              changed = true;
            }
          }
        });

        if (!state.isSubmitting) {
          Object.keys(accountRef.questionsData).forEach(qId => {
            const qd = accountRef.questionsData[qId];
            if (!qd || !qd.submittedTakeId) return;
            const serverSub = activeSubByQ[qId];
            if (!serverSub) {
              const oldSubId = qd.submittedTakeId;
              const removedAtt = (qd.attempts || []).find(a => a.id === oldSubId);
              if (removedAtt && removedAtt.uploadStatus === "uploading") return;
              if (removedAtt) {
                revokeTakeBlobUrl(removedAtt);
                qd.attempts = (qd.attempts || []).filter(a => a.id !== oldSubId);
              }
              qd.submittedTakeId = null;
              qd.submittedAt = null;
              qd.submittedAtIso = "";
              qd.aiStatus = "";
              qd.aiReleaseAt = "";
              if (qd.selectedTakeId === oldSubId) {
                qd.selectedTakeId = qd.attempts.length > 0 ? qd.attempts[qd.attempts.length - 1].id : null;
              }
              delete state.reviewsByQuestionId[qId];
              changed = true;
            }
          });
        }
      }

      const activeTag = document.activeElement ? document.activeElement.tagName : "";
      const isTyping = activeTag === "INPUT" || activeTag === "TEXTAREA";
      if ((changed || force) && !isTyping && !state.isRecording && !state.isFinalizingRecording && !isAnyAudioPlaying()) {
        notifyHostAndRefreshViews();
      } else if (changed && hostCallbacks.onStateChanged) {
        hostCallbacks.onStateChanged();
      }
    } catch (e) {
    } finally {
      reviewsRefreshInFlight = false;
    }
  }

  function startNotificationPolling() {
    if (notifPollTimer) {
      clearTimeout(notifPollTimer);
      notifPollTimer = null;
    }
    const scheduleNext = () => {
      const hasWaiting = getAllSubmittedItems().some(it => !it.releasedReview);
      const baseMs = hasWaiting ? 60000 : 90000;
      const jitterRange = hasWaiting ? 20000 : 30000;
      const delayMs = baseMs + Math.floor(Math.random() * jitterRange);
      notifPollTimer = setTimeout(async () => {
        if (accountRef && document.visibilityState === "visible") {
          await refreshStudentReviews(false);
        }
        if (accountRef) scheduleNext();
      }, delayMs);
    };
    scheduleNext();
  }

  function stopNotificationPolling() {
    if (notifPollTimer) {
      clearTimeout(notifPollTimer);
      notifPollTimer = null;
    }
  }

  async function cloudAddVocab(item) {
    const client = CLOUD && CLOUD.getClient ? CLOUD.getClient() : null;
    if (!client || !accountRef || localPreviewMode) return;
    try {
      await client.from("student_vocab").upsert(
        {
          user_id: accountRef.id,
          word: item.word,
          ipa: item.ipa || "",
          pos: item.pos || "",
          meaning: item.meaning || "",
          example: item.example || "",
          topic: item.topic || ""
        },
        { onConflict: "user_id,word_lower" }
      );
    } catch (e) {}
  }

  async function cloudRemoveVocab(word) {
    const client = CLOUD && CLOUD.getClient ? CLOUD.getClient() : null;
    if (!client || !accountRef || localPreviewMode) return;
    try {
      await client
        .from("student_vocab")
        .delete()
        .eq("user_id", accountRef.id)
        .eq("word_lower", String(word || "").trim().toLowerCase());
    } catch (e) {}
  }

  async function cloudCreateAttempt(qId, takeObj, audioBlob) {
    const client = CLOUD && CLOUD.getClient ? CLOUD.getClient() : null;
    if (!client || !accountRef || localPreviewMode || !takeObj || takeObj._deleted) return;

    const ownerUserId = accountRef.id;
    const runTask = (async () => {
      let audioPath = takeObj.audioPath || "";
      if (!audioPath && audioBlob && audioBlob.size > 0) {
        takeObj.uploadStatus = "uploading";
        updateTakeUploadBadgeInPlace(takeObj);
        const upRes = await CLOUD.uploadRecording(ownerUserId, qId, takeObj.id, audioBlob);
        if (takeObj._deleted) {
          if (upRes && upRes.path) CLOUD.deleteRecording(upRes.path);
          return;
        }
        if (upRes.error) {
          takeObj.uploadStatus = "failed";
          updateTakeUploadBadgeInPlace(takeObj);
          if (!takeObj._submittingOrSubmitted && !state.isRecording && !isAnyAudioPlaying()) {
            state.submitErrorMsg = "Chưa tải được file âm thanh: " + (upRes.error.message || "Lỗi quyền Storage (hãy chạy supabase-setup.sql)");
            renderSpeakingStudio();
          }
          return;
        }
        if (upRes.path) {
          audioPath = upRes.path;
          takeObj.audioPath = audioPath;
          takeObj.uploadStatus = "uploaded";
          takeObj.rawBlob = null;
          updateTakeUploadBadgeInPlace(takeObj);
        }
      } else if (audioPath) {
        takeObj.uploadStatus = "uploaded";
        takeObj.rawBlob = null;
        updateTakeUploadBadgeInPlace(takeObj);
      }

      if (takeObj._deleted || takeObj._submittingOrSubmitted || !accountRef || accountRef.id !== ownerUserId) {
        return;
      }

      const { error } = await client.from("speaking_attempts").upsert(
        {
          id: takeObj.id,
          user_id: ownerUserId,
          topic_id: getTopicIdForQuestion(qId),
          question_id: qId,
          take_number: takeObj.num,
          duration_sec: takeObj.durationSec,
          transcript: takeObj.transcript || "",
          audio_path: audioPath,
          is_submitted: false
        },
        { onConflict: "id", ignoreDuplicates: true }
      );

      if (error) {
        if (!takeObj._submittingOrSubmitted && !takeObj._deleted && !state.isRecording && !isAnyAudioPlaying()) {
          state.submitErrorMsg = "Lỗi lưu bản ghi vào cơ sở dữ liệu: " + error.message;
          renderSpeakingStudio();
        }
        return;
      }

      touchLastActive(false);
    })();

    pendingDraftUploads[takeObj.id] = runTask;
    try {
      await runTask;
    } finally {
      if (pendingDraftUploads[takeObj.id] === runTask) {
        delete pendingDraftUploads[takeObj.id];
      }
    }
  }

  async function cloudDeleteAttempt(takeObj) {
    const client = CLOUD && CLOUD.getClient ? CLOUD.getClient() : null;
    if (!takeObj) return;
    takeObj._deleted = true;
    revokeTakeBlobUrl(takeObj);
    takeObj.rawBlob = null;
    if (!client || !accountRef || localPreviewMode) return;
    try {
      await client.from("speaking_attempts").delete().eq("id", takeObj.id).eq("user_id", accountRef.id);
      if (takeObj.audioPath) await CLOUD.deleteRecording(takeObj.audioPath);
    } catch (e) {}
  }

  async function cloudSubmitAttempt(qId, takeObj, metaInfo) {
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const defaultReleaseIso = new Date(nowMs + RELEASE_HOURS * 3600 * 1000).toISOString();
    const info = metaInfo || {};
    const targetLevel = String(info.targetLevel || "B1").toUpperCase() === "B2" ? "B2" : "B1";

    if (localPreviewMode) {
      return { ok: true, submittedAtIso: nowIso, releaseAtIso: defaultReleaseIso, targetLevel };
    }

    const client = CLOUD && CLOUD.getClient ? CLOUD.getClient() : null;
    if (!client || !accountRef || !takeObj) {
      return { ok: false, error: "Chưa kết nối tới hệ thống." };
    }

    takeObj._submittingOrSubmitted = true;

    if (pendingDraftUploads[takeObj.id]) {
      try { await pendingDraftUploads[takeObj.id]; } catch (e) {}
    }

    const topicTitle = info.topicTitle || "";
    const promptText = info.promptText || "";

    if (!takeObj.audioPath && takeObj.rawBlob && takeObj.rawBlob.size > 0) {
      const upRes = await CLOUD.uploadRecording(accountRef.id, qId, takeObj.id, takeObj.rawBlob);
      if (upRes.error) {
        takeObj._submittingOrSubmitted = false;
        return { ok: false, error: "Lỗi tải file âm thanh: " + (upRes.error.message || "Không xác định") };
      }
      if (upRes.path) {
        takeObj.audioPath = upRes.path;
        takeObj.uploadStatus = "uploaded";
        takeObj.rawBlob = null;
      }
    }

    const hasUploadedAudio = Boolean(takeObj.audioPath);
    const hasSpokenTranscript =
      String(takeObj.transcript || "").trim().split(/\s+/).filter(Boolean).length >= 2;
    if (!hasUploadedAudio && !hasSpokenTranscript) {
      takeObj._submittingOrSubmitted = false;
      return {
        ok: false,
        error:
          "Bản ghi này chưa có tệp âm thanh (có thể do trình duyệt chưa được cấp quyền Micro hoặc đang mở trong Zalo/Facebook). Hãy mở bằng Chrome/Safari, cấp quyền Micro rồi ghi âm bản mới để nộp nhé!"
      };
    }

    const basePayload = {
      id: takeObj.id,
      user_id: accountRef.id,
      topic_id: getTopicIdForQuestion(qId),
      question_id: qId,
      take_number: takeObj.num,
      duration_sec: takeObj.durationSec,
      transcript: takeObj.transcript || "",
      audio_path: takeObj.audioPath || "",
      is_submitted: true,
      submitted_at: nowIso
    };

    const fullPayload = {
      ...basePayload,
      target_level: targetLevel,
      topic_title: topicTitle,
      prompt_text: promptText
    };

    let { error: upsertErr } = await client
      .from("speaking_attempts")
      .upsert(fullPayload, { onConflict: "id" });

    if (upsertErr && /column|PGRST204/i.test(upsertErr.message || upsertErr.code || "")) {
      const fallbackRes = await client.from("speaking_attempts").upsert(basePayload, { onConflict: "id" });
      upsertErr = fallbackRes.error;
    }

    if (upsertErr) {
      takeObj._submittingOrSubmitted = false;
      return { ok: false, error: upsertErr.message };
    }

    try {
      await client
        .from("speaking_attempts")
        .update({ is_submitted: false, submitted_at: null })
        .eq("user_id", accountRef.id)
        .eq("question_id", qId)
        .neq("id", takeObj.id);
    } catch (_resetErr) {}

    touchLastActive(true);
    delete state.reviewsByQuestionId[qId];

    if (typeof CLOUD.invokeGradeSpeaking === "function") {
      const jitterMs = 400 + Math.floor(Math.random() * 2400);
      const ownerId = accountRef.id;
      const runGradeCall = canRetry => {
        if (!accountRef || accountRef.id !== ownerId || !accountRef.questionsData) return;
        const qdCheck = accountRef.questionsData[qId];
        if (qdCheck && qdCheck.submittedTakeId && qdCheck.submittedTakeId !== takeObj.id) return;

        CLOUD.invokeGradeSpeaking(takeObj.id, { promptText, topicTitle, targetLevel })
          .then(gradeRes => {
            if (!accountRef || accountRef.id !== ownerId || !accountRef.questionsData) return;
            const qd = accountRef.questionsData[qId];
            if (gradeRes && gradeRes.ok) {
              if (qd) {
                qd.aiStatus = gradeRes.status || "scheduled";
                if (gradeRes.release_at) qd.aiReleaseAt = gradeRes.release_at;
              }
              if (
                typeof gradeRes.recognized_transcript === "string" &&
                (gradeRes.transcript_source === "audio" ||
                  gradeRes.recognized_transcript.trim().length > (takeObj.transcript || "").trim().length) &&
                gradeRes.recognized_transcript.trim() !== (takeObj.transcript || "").trim()
              ) {
                takeObj.transcript = gradeRes.recognized_transcript.trim();
                updateTakeTranscriptInPlace(takeObj);
              }
              if (isTeacherMode) {
                refreshStudentReviews(true);
              } else {
                const activeTag = document.activeElement ? document.activeElement.tagName : "";
                const isTyping = activeTag === "INPUT" || activeTag === "TEXTAREA";
                if (!state.isRecording && !state.isFinalizingRecording && !isTyping && !isAnyAudioPlaying()) {
                  notifyHostAndRefreshViews();
                }
              }
              return;
            }
            const status = Number((gradeRes && gradeRes.httpStatus) || 0);
            const isTransient = status === 0 || status === 429 || status >= 500;
            if (canRetry && isTransient && qd && qd.submittedTakeId === takeObj.id && !state.reviewsByQuestionId[qId]) {
              const retryDelay = 8000 + Math.floor(Math.random() * 7000);
              setTimeout(() => runGradeCall(false), retryDelay);
            }
          })
          .catch(() => {});
      };
      setTimeout(() => runGradeCall(true), jitterMs);
    }

    return { ok: true, submittedAtIso: nowIso, releaseAtIso: defaultReleaseIso, targetLevel };
  }

  // ==========================================================================
  // AUDIO RECORDING & SPEECH RECOGNITION (VERBATIM FROM VSTEP SPEAKING)
  // ==========================================================================
  function composeCurrentTranscript() {
    return [persistedTranscript, sessionFinalText, sessionInterimText]
      .filter(Boolean)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function initSpeechRecognitionForSession(sessionSeq) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      speechRecognizer = null;
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = "en-US";
      rec.continuous = true;
      rec.interimResults = true;
      let recFatalError = false;
      let recRestartCount = 0;

      rec.onresult = event => {
        if (sessionSeq !== activeSpeechSessionSeq) return;
        let sFinal = "";
        let sInterim = "";
        for (let i = 0; i < event.results.length; i++) {
          const piece = String((event.results[i][0] && event.results[i][0].transcript) || "").trim();
          if (!piece) continue;
          if (event.results[i].isFinal) sFinal += (sFinal ? " " : "") + piece;
          else sInterim += (sInterim ? " " : "") + piece;
        }
        sessionFinalText = sFinal;
        sessionInterimText = sInterim;
        const fullText = composeCurrentTranscript();
        state.liveTranscript = fullText;

        const liveEl = document.getElementById("live-transcript-preview");
        if (liveEl) {
          liveEl.textContent = fullText || "Đang lắng nghe giọng nói tiếng Anh của bạn...";
          liveEl.classList.toggle("placeholder", !fullText);
        }

        if (
          !state.isRecording &&
          latestCreatedTake &&
          latestCreatedTake._sessionSeq === sessionSeq &&
          !latestCreatedTake._deleted &&
          !latestCreatedTake._submittingOrSubmitted &&
          fullText.length > (latestCreatedTake.transcript || "").length
        ) {
          latestCreatedTake.transcript = fullText;
          updateTakeTranscriptInPlace(latestCreatedTake);
          const client = CLOUD && CLOUD.getClient ? CLOUD.getClient() : null;
          if (client && accountRef && !localPreviewMode) {
            client
              .from("speaking_attempts")
              .update({ transcript: fullText })
              .eq("id", latestCreatedTake.id)
              .eq("user_id", accountRef.id)
              .then(() => {})
              .catch(() => {});
          }
        }
      };

      rec.onerror = event => {
        if (sessionSeq !== activeSpeechSessionSeq) return;
        const errCode = String((event && event.error) || "");
        if (errCode === "not-allowed" || errCode === "service-not-allowed" || errCode === "audio-capture") {
          recFatalError = true;
        }
      };

      rec.onend = () => {
        if (sessionSeq !== activeSpeechSessionSeq) return;
        const uncommitted = [sessionFinalText, sessionInterimText].filter(Boolean).join(" ").trim();
        if (uncommitted) {
          persistedTranscript = [persistedTranscript, uncommitted].filter(Boolean).join(" ").trim();
        }
        sessionFinalText = "";
        sessionInterimText = "";
        state.liveTranscript = persistedTranscript;

        if (
          !recFatalError &&
          sessionSeq === activeSpeechSessionSeq &&
          state.isRecording &&
          speechRecognizer === rec &&
          recRestartCount < 8
        ) {
          recRestartCount++;
          setTimeout(() => {
            if (!recFatalError && sessionSeq === activeSpeechSessionSeq && state.isRecording && speechRecognizer === rec) {
              try { rec.start(); } catch (e) {}
            }
          }, 250);
        }
      };

      speechRecognizer = rec;
      rec.start();
    } catch (e) {
      speechRecognizer = null;
    }
  }

  function pickSupportedAudioMimeType() {
    if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") return "";
    const candidates = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/mp4;codecs=mp4a.40.2",
      "audio/mp4",
      "audio/ogg;codecs=opus"
    ];
    for (let i = 0; i < candidates.length; i++) {
      try {
        if (MediaRecorder.isTypeSupported(candidates[i])) return candidates[i];
      } catch (e) {}
    }
    return "";
  }

  function formatMicErrorMessage(err) {
    const name = String((err && err.name) || "");
    if (name === "NotAllowedError" || name === "PermissionDeniedError") {
      return "Bạn chưa cấp quyền Micro cho trang web. Hãy bấm biểu tượng ổ khóa trên thanh địa chỉ → Cho phép Micro rồi tải lại trang và ghi âm lại nhé.";
    }
    if (name === "NotFoundError" || name === "DevicesNotFoundError") {
      return "Không tìm thấy Micro trên thiết bị của bạn. Hãy kiểm tra lại tai nghe/micro rồi thử lại.";
    }
    if (name === "NotReadableError" || name === "TrackStartError") {
      return "Micro đang bị ứng dụng khác chiếm dụng. Hãy đóng các ứng dụng gọi điện/ghi âm khác rồi thử lại.";
    }
    return "Không thể bật ghi âm Micro trên trình duyệt này (thường gặp khi mở link trực tiếp trong Zalo/Facebook). Hãy mở bằng Chrome hoặc Safari và cấp quyền Micro nhé.";
  }

  function detectValidAudioBlobMime(u8) {
    if (!u8 || u8.length < 12) return "";
    if (u8[0] === 0x1a && u8[1] === 0x45 && u8[2] === 0xdf && u8[3] === 0xa3) return "audio/webm";
    const box4 = String.fromCharCode(u8[4], u8[5], u8[6], u8[7]);
    if (["ftyp", "styp", "moof", "moov", "mdat", "wide", "free"].includes(box4)) return "audio/mp4";
    if (u8[0] === 0x4f && u8[1] === 0x67 && u8[2] === 0x67 && u8[3] === 0x53) return "audio/ogg";
    if (u8[0] === 0x52 && u8[1] === 0x49 && u8[2] === 0x46 && u8[3] === 0x46) return "audio/wav";
    if (u8[0] === 0x66 && u8[1] === 0x4c && u8[2] === 0x61 && u8[3] === 0x43) return "audio/flac";
    if ((u8[0] === 0x49 && u8[1] === 0x44 && u8[2] === 0x33) || (u8[0] === 0xff && (u8[1] & 0xe0) === 0xe0)) return "audio/mpeg";
    return "";
  }

  async function validateRecordedAudioBlob(blob) {
    if (!blob || blob.size < 400) {
      return {
        ok: false,
        reason: "Bản ghi âm quá nhỏ hoặc không thu được dữ liệu từ Micro. Hãy kiểm tra quyền Micro (hoặc mở bằng Chrome/Safari) và ghi âm lại nhé!"
      };
    }
    if (blob.size > 14 * 1024 * 1024) {
      return {
        ok: false,
        reason: "Tệp ghi âm vượt quá dung lượng cho phép (14 MB). Bạn hãy ghi âm ngắn gọn hơn và thử lại nhé!"
      };
    }

    let finalBlob = blob;
    try {
      const ab = await blob.arrayBuffer();
      const head = new Uint8Array(ab, 0, Math.min(16, ab.byteLength));
      const detectedMime = detectValidAudioBlobMime(head);
      if (!detectedMime) {
        return {
          ok: false,
          reason: "Tệp ghi âm vừa tạo bị lỗi cấu trúc trên trình duyệt này. Bạn hãy bấm ghi âm lại (khuyên dùng Chrome hoặc Safari bản mới nhất) nhé!"
        };
      }
      if (!blob.type || blob.type.split(";")[0].trim() !== detectedMime) {
        finalBlob = new Blob([ab], { type: detectedMime });
      }
    } catch (_e) {}

    const testUrl = URL.createObjectURL(finalBlob);
    const canPlay = await new Promise(resolve => {
      const probe = document.createElement("audio");
      let settled = false;
      const done = ok => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        probe.onloadedmetadata = null;
        probe.oncanplay = null;
        probe.onerror = null;
        try { probe.removeAttribute("src"); probe.load(); } catch (_e) {}
        resolve(ok);
      };
      const timer = setTimeout(() => done(true), 1600);
      probe.preload = "metadata";
      probe.onloadedmetadata = () => done(true);
      probe.oncanplay = () => done(true);
      probe.onerror = () => done(false);
      probe.src = testUrl;
    });

    if (!canPlay) {
      try { URL.revokeObjectURL(testUrl); } catch (_e) {}
      return {
        ok: false,
        reason: "Tệp ghi âm vừa tạo không thể phát lại trên trình duyệt. Hãy kiểm tra lại Micro/tai nghe và ghi âm lại nhé!"
      };
    }

    return { ok: true, blob: finalBlob, previewUrl: testUrl };
  }

  function startMicLevelMonitor(stream) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const tracker = { peak: 0, sampled: false, stop: () => {} };
    if (!AudioCtx || !stream) return tracker;
    try {
      const ctx = new AudioCtx();
      if (ctx.state === "suspended" && typeof ctx.resume === "function") ctx.resume().catch(() => {});
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      const iv = setInterval(() => {
        try {
          if (ctx.state !== "running") return;
          analyser.getByteTimeDomainData(data);
          tracker.sampled = true;
          for (let i = 0; i < data.length; i++) {
            const amp = Math.abs(data[i] - 128) / 128;
            if (amp > tracker.peak) tracker.peak = amp;
          }
        } catch (_e) {}
      }, 150);
      let closed = false;
      tracker.stop = () => {
        if (closed) return;
        closed = true;
        clearInterval(iv);
        try { source.disconnect(); } catch (_e) {}
        try { ctx.close().catch(() => {}); } catch (_e) {}
      };
    } catch (_e) {}
    return tracker;
  }

  function forceCleanupActiveRecordingResources() {
    recordingSessionSeq++;
    activeSpeechSessionSeq++;
    isStartingRecording = false;
    state.isPreparingMic = false;
    state.isRecording = false;
    state.isFinalizingRecording = false;
    if (recordingTimer) {
      clearInterval(recordingTimer);
      recordingTimer = null;
    }
    if (activeMicMonitorStop) {
      try { activeMicMonitorStop(); } catch (_e) {}
      activeMicMonitorStop = null;
    }
    if (speechRecognizer) {
      const rec = speechRecognizer;
      speechRecognizer = null;
      try { rec.stop(); } catch (_e) {}
    }
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      try {
        mediaRecorder.ondataavailable = null;
        mediaRecorder.onstop = null;
        mediaRecorder.stop();
      } catch (_e) {}
    }
    mediaRecorder = null;
    if (activeMediaStream) {
      try { activeMediaStream.getTracks().forEach(t => t.stop()); } catch (_e) {}
      activeMediaStream = null;
    }
  }

  function createMediaRecorderWithBitrate(stream, chosenMime) {
    const candidates = chosenMime
      ? [{ mimeType: chosenMime, audioBitsPerSecond: 32000 }, { mimeType: chosenMime }, {}]
      : [{ audioBitsPerSecond: 32000 }, {}];
    let lastErr = null;
    for (let i = 0; i < candidates.length; i++) {
      try {
        return Object.keys(candidates[i]).length > 0
          ? new MediaRecorder(stream, candidates[i])
          : new MediaRecorder(stream);
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error("MediaRecorder unsupported");
  }

  function startRecording(qId) {
    if (state.isRecording) {
      stopRecording(qId);
      return;
    }
    if (isStartingRecording || state.isFinalizingRecording) return;

    if (
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function" ||
      typeof MediaRecorder === "undefined"
    ) {
      state.submitErrorMsg =
        "Trình duyệt hiện tại không hỗ trợ ghi âm Micro (thường gặp khi mở link trong Zalo/Facebook). Hãy bấm mở bằng Chrome hoặc Safari để ghi âm nhé!";
      renderSpeakingStudio();
      return;
    }

    forceCleanupActiveRecordingResources();

    isStartingRecording = true;
    state.isPreparingMic = true;
    const mySessionSeq = ++recordingSessionSeq;
    const myUserId = accountRef ? accountRef.id : "";

    state.submitErrorMsg = "";
    state.liveTranscript = "";
    persistedTranscript = "";
    sessionFinalText = "";
    sessionInterimText = "";
    latestCreatedTake = null;
    renderSpeakingStudio();

    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then(stream => {
        isStartingRecording = false;
        state.isPreparingMic = false;
        if (mySessionSeq !== recordingSessionSeq || !accountRef || accountRef.id !== myUserId) {
          try { stream.getTracks().forEach(t => t.stop()); } catch (e) {}
          renderSpeakingStudio();
          return;
        }

        const localChunks = [];
        let recorder = null;
        let chosenMime = "";
        try {
          chosenMime = pickSupportedAudioMimeType();
          recorder = createMediaRecorderWithBitrate(stream, chosenMime);
        } catch (recErr) {
          stream.getTracks().forEach(t => t.stop());
          state.isRecording = false;
          state.submitErrorMsg = formatMicErrorMessage(recErr);
          renderSpeakingStudio();
          return;
        }

        const micMonitor = startMicLevelMonitor(stream);
        activeMicMonitorStop = micMonitor.stop;
        activeMediaStream = stream;
        mediaRecorder = recorder;
        state.isRecording = true;
        state.recordingSeconds = 0;

        if (recordingTimer) clearInterval(recordingTimer);
        recordingTimer = setInterval(() => {
          state.recordingSeconds++;
          const timerEl = document.getElementById("rec-timer-text");
          if (timerEl) {
            timerEl.textContent = `${formatDuration(state.recordingSeconds)} / ${formatDuration(MAX_REC_SEC)}`;
          }
          if (state.recordingSeconds >= MAX_REC_SEC) {
            stopRecording(qId);
          }
        }, 1000);

        recorder.ondataavailable = e => {
          if (e.data && e.data.size > 0) localChunks.push(e.data);
        };

        recorder.onstop = async () => {
          const capturedSec = state.recordingSeconds;
          try {
            micMonitor.stop();
            if (activeMicMonitorStop === micMonitor.stop) activeMicMonitorStop = null;
            stream.getTracks().forEach(t => t.stop());
            if (activeMediaStream === stream) activeMediaStream = null;
            if (mediaRecorder === recorder) mediaRecorder = null;
            if (!accountRef || accountRef.id !== myUserId) return;

            const firstTypedChunk = localChunks.find(c => c && c.type);
            const rawMime =
              (recorder && recorder.mimeType) ||
              (firstTypedChunk && firstTypedChunk.type) ||
              chosenMime ||
              "audio/webm";
            const cleanMime = rawMime.split(";")[0].trim() || "audio/webm";
            const rawBlob = new Blob(localChunks, { type: cleanMime });

            await new Promise(r => setTimeout(r, 350));
            if (!accountRef || accountRef.id !== myUserId) return;

            const recognizedSoFar = (composeCurrentTranscript() || state.liveTranscript || "").trim();
            const hasSpokenWords = recognizedSoFar.split(/\s+/).filter(Boolean).length >= 2;

            if (capturedSec >= 2 && micMonitor.sampled && micMonitor.peak < 0.008 && !hasSpokenWords) {
              state.isFinalizingRecording = false;
              state.submitErrorMsg =
                "Micro đang bị im lặng (không thu được tiếng nói). Hãy kiểm tra xem Micro có đang bị tắt tiếng / tai nghe Bluetooth có bị mất mic không rồi ghi âm lại nhé!";
              renderSpeakingStudio();
              return;
            }

            const check = await validateRecordedAudioBlob(rawBlob);
            if (!accountRef || accountRef.id !== myUserId) {
              if (check && check.previewUrl) {
                try { URL.revokeObjectURL(check.previewUrl); } catch (_e) {}
              }
              return;
            }
            if (!check.ok) {
              state.isFinalizingRecording = false;
              state.submitErrorMsg = check.reason;
              renderSpeakingStudio();
              return;
            }

            state.isFinalizingRecording = false;
            finalizeNewTake(qId, check.previewUrl, check.blob, capturedSec, mySessionSeq);
          } finally {
            state.isFinalizingRecording = false;
          }
        };

        recorder.start();

        const ua = navigator.userAgent || "";
        const isMobileAudioDevice =
          /Android|iPhone|iPad|iPod/i.test(ua) ||
          (navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1);
        if (!isMobileAudioDevice) {
          activeSpeechSessionSeq = mySessionSeq;
          initSpeechRecognitionForSession(mySessionSeq);
        }
        renderSpeakingStudio();
      })
      .catch(err => {
        isStartingRecording = false;
        state.isPreparingMic = false;
        if (recordingTimer) {
          clearInterval(recordingTimer);
          recordingTimer = null;
        }
        state.isRecording = false;
        state.isFinalizingRecording = false;
        mediaRecorder = null;
        state.submitErrorMsg = formatMicErrorMessage(err);
        renderSpeakingStudio();
      });
  }

  function stopRecording(qId) {
    const capturedSec = state.recordingSeconds;
    const activeSeq = recordingSessionSeq;
    recordingSessionSeq++;
    isStartingRecording = false;
    state.isPreparingMic = false;
    if (recordingTimer) {
      clearInterval(recordingTimer);
      recordingTimer = null;
    }
    state.isRecording = false;

    if (speechRecognizer) {
      const activeRec = speechRecognizer;
      speechRecognizer = null;
      try { activeRec.stop(); } catch (e) {}
    }

    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      try {
        state.isFinalizingRecording = true;
        renderSpeakingStudio();
        mediaRecorder.stop();
        return;
      } catch (e) {
        state.isFinalizingRecording = false;
      }
    }

    if (activeMicMonitorStop) {
      try { activeMicMonitorStop(); } catch (e) {}
      activeMicMonitorStop = null;
    }
    if (activeMediaStream) {
      try { activeMediaStream.getTracks().forEach(t => t.stop()); } catch (e) {}
      activeMediaStream = null;
    }

    const myUserId = accountRef ? accountRef.id : "";
    setTimeout(() => {
      if (!accountRef || accountRef.id !== myUserId) return;
      const recognizedText = (composeCurrentTranscript() || state.liveTranscript || "").trim();
      const wc = recognizedText.split(/\s+/).filter(Boolean).length;
      if (wc >= 2) {
        finalizeNewTake(qId, null, null, capturedSec, activeSeq);
      } else {
        renderSpeakingStudio();
      }
    }, 350);
  }

  function stopActiveRecordingIfAny() {
    if (state.isRecording && getCurrentQuestion()) {
      stopRecording(getCurrentQuestion().id);
    } else if (state.isPreparingMic) {
      forceCleanupActiveRecordingResources();
    }
  }

  function finalizeNewTake(qId, audioUrl, rawBlob, capturedSec, sessionSeq) {
    if (!accountRef) return;
    if (sessionSeq && sessionSeq === finalizedSessionSeq) return;
    if (sessionSeq) finalizedSessionSeq = sessionSeq;
    const dur = Math.max(1, Number(capturedSec != null ? capturedSec : state.recordingSeconds) || 1);
    const recognizedText = (composeCurrentTranscript() || state.liveTranscript || "").trim();
    const qData = getQuestionData(qId);
    const nextNum = Math.max(0, ...(qData.attempts || []).map(a => Number(a && a.num) || 0)) + 1;
    const takeId = generateUniqueTakeId();

    const newTake = {
      id: takeId,
      _sessionSeq: sessionSeq || 0,
      num: nextNum,
      createdAt: CLOUD ? CLOUD.formatDateTime(new Date().toISOString()) : "",
      durationSec: dur,
      audioDataUrl: audioUrl,
      _isLocalBlobUrl: Boolean(audioUrl),
      audioPath: "",
      rawBlob: rawBlob || null,
      transcript: recognizedText,
      targetLevel: state.selectedLevel.toUpperCase(),
      teacherFeedback: "",
      teacherScore: ""
    };

    latestCreatedTake = newTake;
    qData.attempts.push(newTake);
    qData.selectedTakeId = takeId;

    renderSpeakingStudio();
    cloudCreateAttempt(qId, newTake, rawBlob || null);
  }

  // ==========================================================================
  // RENDERING: SPEAKING PART 1 TOPICS HUB (UNIFIED WITH LISTENING NEO-BRUTALIST STYLE)
  // ==========================================================================
  function getTopicProgressState(topic) {
    let submittedCount = 0;
    let hasDraft = false;
    topic.questions.forEach(q => {
      const qd = accountRef && accountRef.questionsData && accountRef.questionsData[q.id];
      if (!qd) return;
      if (qd.submittedTakeId) {
        submittedCount++;
      } else if ((qd.attempts && qd.attempts.length > 0) || (qd.ideaNote && qd.ideaNote.trim())) {
        hasDraft = true;
      }
    });
    const total = topic.questions.length;
    if (submittedCount >= total && total > 0) return { key: "done", submittedCount, total };
    if (submittedCount > 0 || hasDraft) return { key: "in_progress", submittedCount, total };
    return { key: "todo", submittedCount: 0, total };
  }

  function renderIdeaBankPiecesHtml(group) {
    const pieces = group.pieces || [];
    const lang = state.ideaPiecesLang === "en" ? "en" : "vi";
    const hasEn = pieces.some(p => Boolean(p.en));

    return `
      ${
        hasEn
          ? `
            <div class="sp-pieces-lang-bar">
              <div class="sp-pieces-lang-switch" role="group" aria-label="Chuyển ngôn ngữ gợi ý ý chính">
                <button type="button" class="sp-pieces-lang-btn ${lang === "vi" ? "active" : ""}" data-sp-pieces-lang="vi">Tiếng Việt</button>
                <button type="button" class="sp-pieces-lang-btn ${lang === "en" ? "active" : ""}" data-sp-pieces-lang="en">Tiếng Anh</button>
              </div>
              <span class="sp-pieces-lang-hint">${
                lang === "en"
                  ? "Cách diễn đạt tiếng Anh dùng từ vựng & mẫu câu chung của nhóm."
                  : "Bấm Tiếng Anh để xem cách diễn đạt dùng từ vựng & mẫu câu chung của nhóm."
              }</span>
            </div>
          `
          : ""
      }
      <div class="sp-idea-pieces-grid" data-count="${pieces.length}">
        ${pieces
          .map(p => {
            const hasBullets =
              lang === "en"
                ? Array.isArray(p.bulletsEn) && p.bulletsEn.length > 0
                : Array.isArray(p.bulletsVi) && p.bulletsVi.length > 0;
            const bodyHtml = hasBullets
              ? `<ul class="sp-piece-bullets ${lang === "en" ? "is-en" : ""}">${(lang === "en" ? p.bulletsEn : p.bulletsVi)
                  .map(item => `<li>${item}</li>`)
                  .join("")}</ul>`
              : `<p class="sp-idea-piece-vi ${lang === "en" ? "is-en" : ""}">${
                  lang === "en" && p.en ? p.en : escapeHtml(p.vi)
                }</p>`;
            return `
              <div class="sp-idea-piece-card">
                <div class="sp-idea-piece-top">
                  <span class="sp-idea-piece-badge">${escapeHtml(p.badge)}</span>
                </div>
                <div class="sp-idea-piece-title">${escapeHtml(p.title)}</div>
                ${bodyHtml}
                <div class="sp-idea-piece-use">${escapeHtml(p.useFor)}</div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
  }

  function renderIdeaBankVocabHtml(group) {
    return `
      <div class="sp-idea-vocab-grid">
        ${(group.backboneVocab || [])
          .map(
            row => `
              <div class="sp-idea-vocab-item">
                <div class="sp-idea-vocab-head">
                  <button
                    type="button"
                    class="vocab-word-click-btn"
                    data-speak-word="${escapeHtml(row.word)}"
                    title="Bấm để nghe phát âm: ${escapeHtml(row.word)}"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
                    <span>${escapeHtml(row.word)}</span>
                  </button>
                  <span class="sp-idea-vocab-pos">${escapeHtml(row.pos)}</span>
                </div>
                <div class="sp-idea-vocab-ipa" data-speak-word="${escapeHtml(row.word)}">${escapeHtml(row.ipa)}</div>
                <div class="sp-idea-vocab-meaning">${escapeHtml(row.meaning)}</div>
                <div class="sp-idea-vocab-ex">${row.example}</div>
              </div>
            `
          )
          .join("")}
      </div>
    `;
  }

  function renderIdeaBankGrammarHtml(group) {
    return `
      <div class="sp-idea-grammar-grid">
        ${(group.grammarFrames || [])
          .map(
            f => `
            <div class="sp-idea-grammar-card">
              <div class="sp-idea-grammar-label">${escapeHtml(f.label)}</div>
              <div class="sp-idea-grammar-pattern">
                <span>“${escapeHtml(f.pattern)}”</span>
                <button
                  type="button"
                  class="sp-idea-listen-mini"
                  data-speak-word="${escapeHtml(f.pattern)}"
                  title="Nghe câu mẫu"
                >
                  <i class="fas fa-volume-up"></i> Nghe
                </button>
              </div>
              <div class="sp-idea-grammar-note">${escapeHtml(f.note)}</div>
            </div>
          `
          )
          .join("")}
      </div>
    `;
  }

  function renderGroupIdeaBankHubCard(group) {
    if (!group) return "";
    const activeTab = state.ideaBankHubTab[group.id] || "pieces";
    const piecesCount = (group.pieces || []).length;
    const vocabCount = (group.backboneVocab || []).length;
    const grammarCount = (group.grammarFrames || []).length;

    return `
      <div class="sp-idea-bank-card">
        <div class="sp-idea-bank-header">
          <div class="sp-idea-bank-title-wrap">
            <h3 class="sp-idea-bank-heading">Gợi ý chung cho cả nhóm</h3>
            <span class="sp-idea-bank-meta">${piecesCount} ý chính · ${vocabCount} từ vựng chung · ${grammarCount} mẫu câu</span>
          </div>
          <div class="sp-idea-bank-tabs" role="tablist">
            <button type="button" class="tej-filter-pill ${activeTab === "pieces" ? "active" : ""}" data-sp-ideabank-tab="${escapeHtml(group.id)}:pieces">
              <span>Ý chính</span>
              <span class="tej-pill-count">${piecesCount}</span>
            </button>
            <button type="button" class="tej-filter-pill ${activeTab === "vocab" ? "active" : ""}" data-sp-ideabank-tab="${escapeHtml(group.id)}:vocab">
              <span>Từ vựng chung</span>
              <span class="tej-pill-count">${vocabCount}</span>
            </button>
            <button type="button" class="tej-filter-pill ${activeTab === "grammar" ? "active" : ""}" data-sp-ideabank-tab="${escapeHtml(group.id)}:grammar">
              <span>Mẫu câu</span>
              <span class="tej-pill-count">${grammarCount}</span>
            </button>
          </div>
        </div>

        <div class="sp-idea-bank-body">
          ${
            activeTab === "vocab"
              ? renderIdeaBankVocabHtml(group)
              : activeTab === "grammar"
              ? renderIdeaBankGrammarHtml(group)
              : renderIdeaBankPiecesHtml(group)
          }
        </div>
      </div>
    `;
  }

  function renderSpeakingTopicCardHtml({ topic, prog }) {
    let statusHtml = `<span class="tej-status-pill is-todo">Chưa làm</span>`;
    let ctaHtml = `<span>LÀM BÀI</span> <i class="fas fa-arrow-right"></i>`;

    if (prog.key === "done") {
      statusHtml = `<span class="tej-status-pill is-done">✓ ĐÃ LÀM</span>`;
      ctaHtml = `<i class="fas fa-redo-alt" style="font-size:11px;"></i> <span>LÀM LẠI</span> <i class="fas fa-arrow-right"></i>`;
    } else if (prog.key === "in_progress") {
      const suffix = prog.submittedCount > 0 ? ` (${prog.submittedCount}/${prog.total})` : "";
      statusHtml = `<span class="tej-status-pill is-draft">ĐANG LÀM DỞ${suffix}</span>`;
      ctaHtml = `<i class="fas fa-redo-alt" style="font-size:11px;"></i> <span>LÀM TIẾP</span> <i class="fas fa-arrow-right"></i>`;
    }

    const totalQ = topic.questions.length;
    const previewLimit = 3;
    const previewQuestions = topic.questions.slice(0, previewLimit);
    const remainingCount = Math.max(0, totalQ - previewQuestions.length);

    return `
      <article class="tej-lesson-card" data-sp-open-topic="${escapeHtml(topic.id)}">
        <div class="tej-card-top">
          <span class="tej-card-icon-box tej-sp-num-box">${escapeHtml(topic.number)}</span>
          <span class="tej-card-type-pill">${
            topic.contentPending
              ? `Part 1 · ${totalQ} câu · Đang cập nhật bài mẫu`
              : `Part 1 · ${totalQ} câu`
          }</span>
        </div>

        <h3 class="tej-card-title">${escapeHtml(topic.title)}</h3>
        <p class="tej-card-desc">${escapeHtml(topic.titleVi)}</p>

        <ul class="tej-sp-q-preview">
          ${previewQuestions
            .map((q, idx) => {
              const qd = accountRef && accountRef.questionsData && accountRef.questionsData[q.id];
              const qDone = Boolean(qd && qd.submittedTakeId);
              return `
                <li
                  class="tej-sp-q-row ${qDone ? "is-done" : ""}"
                  data-sp-open-topic="${escapeHtml(topic.id)}"
                  data-sp-open-qidx="${idx}"
                >
                  <span class="tej-sp-q-idx">Q${idx + 1}</span>
                  <span class="tej-sp-q-text">${escapeHtml(q.prompt)}</span>
                  ${qDone ? `<span class="tej-sp-q-check">✓</span>` : ""}
                </li>
              `;
            })
            .join("")}
          ${
            remainingCount > 0
              ? `
                <li
                  class="tej-sp-q-row tej-sp-q-more"
                  data-sp-open-topic="${escapeHtml(topic.id)}"
                  data-sp-open-qidx="${previewLimit}"
                >
                  <span class="tej-sp-q-idx">+${remainingCount}</span>
                  <span class="tej-sp-q-text">câu hỏi khác (${prog.submittedCount}/${totalQ} đã nộp)</span>
                </li>
              `
              : ""
          }
        </ul>

        <div class="tej-card-footer">
          ${statusHtml}
          <span class="tej-card-cta">${ctaHtml}</span>
        </div>
      </article>
    `;
  }

  function renderSpeakingHub() {
    const mount = document.getElementById("speaking-hub-mount");
    if (!mount) return;
    const vocabCount = accountRef && accountRef.savedVocab ? accountRef.savedVocab.length : 0;

    const topicEntries = ALL_TOPICS.map(topic => ({
      topic,
      prog: getTopicProgressState(topic)
    }));

    const totalAll = topicEntries.length;
    const doneAll = topicEntries.filter(e => e.prog.key === "done").length;
    const draftAll = topicEntries.filter(e => e.prog.key === "in_progress").length;
    const todoAll = topicEntries.filter(e => e.prog.key === "todo").length;

    const filterKey = state.hubStatusFilter || "all";
    const visibleEntries =
      filterKey === "all" ? topicEntries : topicEntries.filter(e => e.prog.key === filterKey);
    const visibleQuestionsCount = visibleEntries.reduce((s, e) => s + e.topic.questions.length, 0);

    const entryByTopicId = {};
    visibleEntries.forEach(e => {
      entryByTopicId[e.topic.id] = e;
    });

    const visibleP1Groups = ALL_GROUPS.map(group => {
      const groupAllTopics = ALL_TOPICS.filter(t => (t.groupId || ALL_GROUPS[0].id) === group.id);
      const entries = groupAllTopics.map(t => entryByTopicId[t.id]).filter(Boolean);
      const doneInGroup = groupAllTopics.filter(t => getTopicProgressState(t).key === "done").length;
      const groupQCount = entries.reduce((s, e) => s + e.topic.questions.length, 0);
      return {
        group,
        entries,
        totalInGroup: groupAllTopics.length,
        doneInGroup,
        groupQCount
      };
    }).filter(g => g.entries.length > 0);

    const metaBits = [
      ALL_GROUPS.length > 0
        ? `${visibleEntries.length} chủ đề · ${visibleP1Groups.length} nhóm · ${visibleQuestionsCount} câu`
        : `${visibleEntries.length} chủ đề · ${visibleQuestionsCount} câu`
    ];
    if (doneAll > 0) metaBits.push(`đã làm ${doneAll}`);
    if (draftAll > 0) metaBits.push(`đang làm ${draftAll}`);

    mount.innerHTML = `
      <div class="tej-page-container">
        <header class="tej-hero-header">
          <button type="button" class="tej-back-link" data-open-view="home-dashboard">
            <i class="fas fa-arrow-left"></i> Tổng quan IELTS Basic
          </button>
          <div class="tej-eyebrow">LUYỆN THEO KỸ NĂNG · IELTS SPEAKING PART 1</div>
          <h1 class="tej-page-title">IELTS SPEAKING PART 1</h1>
          <p class="tej-page-subtitle">
            Phần thi IELTS Speaking Part 1 kéo dài khoảng 4–5 phút với các câu hỏi quen thuộc về bản thân, sở thích và đời sống hằng ngày. Bạn chỉ cần trả lời thẳng vào câu hỏi trong 2–4 câu rõ ý, tự nhiên kèm ghi âm nộp bài chấm AI.
          </p>
        </header>

        <div class="tej-filter-row">
          <div class="tej-filter-pills" role="group" aria-label="Lọc chủ đề Speaking theo trạng thái">
            <button type="button" class="tej-filter-pill ${filterKey === "all" ? "active" : ""}" data-sp-hub-filter="all">
              <span>Tất cả</span>
              <span class="tej-pill-count">${totalAll}</span>
            </button>
            <button type="button" class="tej-filter-pill ${filterKey === "todo" ? "active" : ""}" data-sp-hub-filter="todo">
              <span>Chưa làm</span>
              <span class="tej-pill-count">${todoAll}</span>
            </button>
            <button type="button" class="tej-filter-pill ${filterKey === "in_progress" ? "active" : ""}" data-sp-hub-filter="in_progress">
              <span>Đang làm</span>
              <span class="tej-pill-count">${draftAll}</span>
            </button>
            <button type="button" class="tej-filter-pill ${filterKey === "done" ? "active" : ""}" data-sp-hub-filter="done">
              <span>Đã làm</span>
              <span class="tej-pill-count">${doneAll}</span>
            </button>
          </div>

          <button type="button" class="tej-vocab-btn tej-sp-vocab-btn" data-sp-open-vocab="1">
            <i class="fas fa-bookmark"></i>
            <span>Kho từ vựng của tôi</span>
            <span class="tej-vocab-count tej-sp-vocab-count vocab-count-sync">${vocabCount}</span>
          </button>
        </div>

        <section>
          <div class="tej-section-head">
            <div class="tej-section-head-main">
              <div>
                <h2 class="tej-section-heading">PART 1: EVERYDAY TOPICS</h2>
                <p class="tej-section-desc">Không cần nói thật hoàn hảo ngay từ đầu — chỉ cần bình tĩnh, mở micro và tự tin diễn đạt suy nghĩ thật của mình bằng tiếng Anh là ổn rồi!</p>
              </div>
              <span class="tej-section-count">${metaBits.join(" · ")}</span>
            </div>
          </div>

          ${
            visibleEntries.length === 0
              ? `
                <div class="tej-empty-state">
                  Không có chủ đề nào khớp bộ lọc hiện tại. Hãy chọn <strong>Tất cả</strong> để xem toàn bộ ${totalAll} chủ đề.
                </div>
              `
              : ALL_GROUPS.length > 0 && visibleP1Groups.length > 0
                ? `
                  <div class="p1-theme-groups-stack">
                    ${visibleP1Groups
                      .map(({ group, entries, totalInGroup, doneInGroup, groupQCount }) => {
                        const isCollapsed = Boolean(state.part1CollapsedGroups[group.id]);
                        const cleanTitle = String(group.title || "")
                          .replace(/^NHÓM\s*\d+\s*[:·-]\s*/i, "")
                          .trim() || group.title;
                        const codeLabel = group.code || `Nhóm ${group.number || "01"}`;
                        return `
                          <div class="p1-theme-section ${isCollapsed ? "is-collapsed" : ""}">
                            <button
                              type="button"
                              class="p1-theme-header"
                              data-sp-toggle-p1-group="${escapeHtml(group.id)}"
                              aria-expanded="${isCollapsed ? "false" : "true"}"
                            >
                              <div class="p1-theme-header-left">
                                <span class="p1-theme-code">${escapeHtml(codeLabel)}</span>
                                <div class="p1-theme-titles">
                                  <h3 class="p1-theme-title">${escapeHtml(cleanTitle)}</h3>
                                  ${group.subtitle ? `<p class="p1-theme-desc">${escapeHtml(group.subtitle)}</p>` : ""}
                                </div>
                              </div>
                              <div class="p1-theme-header-right">
                                <span class="p1-theme-meta">${entries.length} chủ đề · ${groupQCount} câu${doneInGroup > 0 ? ` · ✓ ${doneInGroup}/${totalInGroup}` : ""}</span>
                                <span class="p1-theme-chevron"><i class="fas fa-chevron-down"></i></span>
                              </div>
                            </button>
                            ${
                              isCollapsed
                                ? ""
                                : `
                                  ${renderGroupIdeaBankHubCard(group)}
                                  <div class="tej-cards-grid p1-theme-grid">${entries.map(renderSpeakingTopicCardHtml).join("")}</div>
                                `
                            }
                          </div>
                        `;
                      })
                      .join("")}
                  </div>
                `
                : `
                  <div class="tej-cards-grid">
                    ${visibleEntries.map(renderSpeakingTopicCardHtml).join("")}
                  </div>
                `
          }
        </section>
      </div>
    `;

    mount.querySelectorAll("[data-sp-hub-filter]").forEach(btn => {
      btn.onclick = () => {
        state.hubStatusFilter = btn.getAttribute("data-sp-hub-filter") || "all";
        renderSpeakingHub();
      };
    });
  }

  // ==========================================================================
  // RENDERING: SIDEBAR SPEAKING PART 1 TOPICS LIST (COLLAPSIBLE SUB-GROUPS)
  // ==========================================================================
  function renderSpeakingSidebarItems() {
    const listEl = document.getElementById("sb-list-speaking");
    if (!listEl) return;

    const renderBtn = topic => {
      const doneInTopic = topic.questions.filter(q => {
        const qd = accountRef && accountRef.questionsData && accountRef.questionsData[q.id];
        return qd && qd.submittedTakeId;
      }).length;
      const isDoneAll = doneInTopic === topic.questions.length && topic.questions.length > 0;
      const isActive = state.isStudioActive && state.currentTopicId === topic.id;
      return `
        <button
          type="button"
          class="vs-sb-lesson-btn ${isDoneAll ? "submitted" : ""} ${isActive ? "active" : ""}"
          data-sp-open-topic="${escapeHtml(topic.id)}"
          title="Đề ${escapeHtml(topic.number)}: ${escapeHtml(topic.title)} — ${escapeHtml(topic.titleVi)}"
        >
          <span class="vs-sb-num">${escapeHtml(topic.number)}</span>
          <span class="vs-sb-topic-text">${escapeHtml(topic.title)}</span>
          ${
            isDoneAll
              ? `<span class="vs-sb-mini-prog">✓</span>`
              : doneInTopic > 0
                ? `<span class="vs-sb-mini-prog">${doneInTopic}/${topic.questions.length}</span>`
                : ""
          }
        </button>
      `;
    };

    if (ALL_GROUPS.length > 0) {
      listEl.innerHTML = ALL_GROUPS.map(g => {
        const gTopics = ALL_TOPICS.filter(t => (t.groupId || ALL_GROUPS[0].id) === g.id);
        if (gTopics.length === 0) return "";
        const hasActiveTopic = state.isStudioActive && gTopics.some(t => t.id === state.currentTopicId);
        const isGroupOpen = state.sbPart1OpenGroupId === g.id;
        const doneInGroup = gTopics.filter(t => getTopicProgressState(t).key === "done").length;
        const themeName = String(g.shortTitle || g.title || "")
          .replace(/^Nhóm\s*\d+\s*[:·-]\s*/i, "")
          .trim() || g.title;
        return `
          <div class="vs-sb-theme-group ${isGroupOpen ? "is-open" : ""}">
            <button
              type="button"
              class="vs-sb-theme-head ${hasActiveTopic ? "has-active" : ""}"
              data-sp-toggle-sb-group="${escapeHtml(g.id)}"
              title="${escapeHtml(g.title)}"
              aria-expanded="${isGroupOpen ? "true" : "false"}"
            >
              <i class="fas fa-caret-right vs-sb-theme-caret"></i>
              <span class="vs-sb-theme-name">${escapeHtml(themeName)}</span>
              <span class="vs-sb-theme-count">${doneInGroup > 0 ? `${doneInGroup}/${gTopics.length}` : gTopics.length}</span>
            </button>
            ${isGroupOpen ? `<div class="vs-sb-theme-items">${gTopics.map(renderBtn).join("")}</div>` : ""}
          </div>
        `;
      }).join("");
    } else {
      listEl.innerHTML =
        `<div class="vs-sb-subdivider">PART 1 · ${ALL_TOPICS.length} CHỦ ĐỀ</div>` + ALL_TOPICS.map(renderBtn).join("");
    }
  }

  // ==========================================================================
  // RENDERING: SUBMITTED TAKE AI REVIEW & TEACHER FEEDBACK
  // ==========================================================================
  function renderSubmittedTakeAiAndTeacherSection(qId, qData, att) {
    const blocks = [];

    if (att.teacherFeedback || att.teacherScore) {
      blocks.push(`
        <div style="margin-top:10px;padding:10px 13px;background:#F0FDF4;border:1.5px solid #86EFAC;border-radius:8px;font-size:13px;color:#14532D;">
          <div style="font-weight:800;margin-bottom:3px;">
            👨‍🏫 Nhận xét từ Giáo viên ${
              att.teacherScore
                ? `<span style="background:#16A34A;color:#FFF;padding:1px 7px;border-radius:4px;font-size:11.5px;margin-left:6px;">${escapeHtml(att.teacherScore)}</span>`
                : ""
            }
          </div>
          ${att.teacherFeedback ? `<div>${escapeHtml(att.teacherFeedback)}</div>` : ""}
        </div>
      `);
    }

    const releasedReview = getReleasedReview(qId);
    const targetLevel = (releasedReview && releasedReview.target_level) || qData.targetLevel || att.targetLevel || "B1";
    const correctionOnlyMode = isCorrectionOnlyStudent();

    if (releasedReview && CLOUD && typeof CLOUD.renderSpeakingReviewHtml === "function") {
      const relTime = CLOUD.formatDateTime(releasedReview.release_at);
      blocks.push(`
        <div class="speaking-ready-banner">
          <span style="font-weight:800;">
            ✅ ${correctionOnlyMode ? "Bài sửa Speaking chi tiết đã sẵn sàng" : "Bài chấm &amp; sửa Speaking chi tiết đã sẵn sàng"}${relTime ? ` (Trả lúc ${escapeHtml(relTime)})` : ""}
          </span>
          <span style="font-family:var(--font-mono);font-size:11.5px;font-weight:700;">
            Thời lượng ${formatDuration(att.durationSec)}
          </span>
        </div>
        ${CLOUD.renderSpeakingReviewHtml(att.transcript || "", releasedReview.review_json, {
          targetLevel,
          studentClass: accountRef ? accountRef.className : "",
          hideBandAndScore: correctionOnlyMode
        })}
      `);
    } else {
      const attHasAudio = Boolean(att && (att.audioPath || att.audioDataUrl));
      const attWordCount = String((att && att.transcript) || "").trim().split(/\s+/).filter(Boolean).length;
      const isMissingAudioSubmission =
        qData.aiStatus === "no_audio" ||
        (att && att.aiStatus === "no_audio") ||
        (!attHasAudio && attWordCount < 2);

      if (isMissingAudioSubmission) {
        blocks.push(`
          <div style="margin-top:10px;padding:10px 12px;border:1.5px solid #FCA5A5;background:#FEF2F2;color:#991B1B;border-radius:8px;font-size:12.5px;line-height:1.5;font-weight:600;">
            ⚠️ Bản nộp này chưa có tệp âm thanh (có thể do trình duyệt chưa được cấp quyền Micro lúc ghi âm) nên hệ thống chưa thể chấm bài. Bạn hãy mở bằng Chrome/Safari, cấp quyền Micro, ghi âm bản mới và bấm Nộp bài lại nhé!
          </div>
        `);
      } else {
        const subIso = qData.submittedAtIso || "";
        const releaseAt =
          qData.aiReleaseAt ||
          att.aiReleaseAt ||
          (subIso ? new Date(new Date(subIso).getTime() + RELEASE_HOURS * 3600 * 1000).toISOString() : "");
        const remainText = releaseAt && CLOUD ? CLOUD.formatRemainingTime(releaseAt) : "";
        const releaseFormatted = releaseAt && CLOUD ? CLOUD.formatDateTime(releaseAt) : "";

        if (releaseFormatted) {
          blocks.push(`
            <div class="writing-schedule-box">
              Đã nộp bài thành công. Dự kiến có kết quả bài sửa lúc ${escapeHtml(releaseFormatted)}${remainText ? ` (còn ${escapeHtml(remainText)})` : ""} và hệ thống sẽ báo qua chuông thông báo 🔔.
            </div>
          `);
        } else {
          blocks.push(`
            <div class="writing-schedule-box">
              Đã nộp bài thành công. Kết quả bài sửa đang được hoàn tất và sẽ báo qua chuông thông báo 🔔 ngay khi sẵn sàng.
            </div>
          `);
        }
      }
    }

    return blocks.join("");
  }

  // ==========================================================================
  // RENDERING: 50/50 SPLIT-SCREEN PRACTICE ROOM (VERBATIM PART 1)
  // ==========================================================================
  function renderSpeakingStudio() {
    const mount = document.getElementById("speaking-studio-mount");
    if (!mount) return;
    const topic = getCurrentTopic();
    const question = getCurrentQuestion();
    if (!topic || !question) return;

    const prevLeft = mount.querySelector(".left-pane");
    const prevRight = mount.querySelector(".right-pane");
    const savedLeftScroll = prevLeft ? prevLeft.scrollTop : 0;
    const savedRightScroll = prevRight ? prevRight.scrollTop : 0;

    const qId = question.id;
    const qIdx = state.currentQuestionIndex;
    const totalQ = topic.questions.length;
    const maxRecLabel = formatDuration(MAX_REC_SEC);
    const lvl = state.selectedLevel;
    const levelData = question.levels[lvl] || question.levels.b1;
    const activeGroup = getGroupForTopic(topic);

    const qData = getQuestionData(qId);
    const attempts = qData.attempts || [];
    const selectedTakeId =
      qData.selectedTakeId || (attempts.length > 0 ? attempts[attempts.length - 1].id : null);
    const submittedTakeId = qData.submittedTakeId || null;
    const selectedTakeObj = attempts.find(a => a.id === selectedTakeId) || null;
    const submittedTakeObj = attempts.find(a => a.id === submittedTakeId) || null;

    const submittedInTopicCount = topic.questions.filter(q => {
      const qd = accountRef && accountRef.questionsData && accountRef.questionsData[q.id];
      return qd && qd.submittedTakeId;
    }).length;

    mount.innerHTML = `
      <div class="speaking-studio-root">
        <div class="practice-workspace">
          <!-- LEFT PANE: QUESTION + IDEA NOTES + MULTI-TAKE RECORDER & SUBMIT -->
          <section class="left-pane" aria-label="Câu hỏi và ghi âm">
            <div class="left-pane-inner">
              <div class="question-step-tag">
                SPEAKING PART 1 · QUESTION ${qIdx + 1} OF ${totalQ}
              </div>

              <div class="question-topic-heading">${escapeHtml(topic.title)}</div>
              <p class="examiner-instruction">The examiner will ask you some questions about yourself and this topic. Answer each question in two or three sentences.</p>

              <div class="question-prompt-card">
                <p class="question-prompt-text">${escapeHtml(question.prompt)}</p>
              </div>

              <div class="idea-notes-card">
                <div class="idea-notes-header">
                  <label class="idea-notes-title" for="idea-note-input">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                    <span>Ghi chú ý tưởng / Từ khóa trước khi nói</span>
                  </label>
                </div>
                <textarea
                  id="idea-note-input"
                  class="idea-notes-textarea"
                  placeholder="Ghi nhanh các từ khóa hoặc ý tưởng của bạn trước khi bấm ghi âm..."
                >${escapeHtml(qData.ideaNote || "")}</textarea>
              </div>

              <div class="recorder-box-card">
                <div class="recorder-controls-row">
                  <button
                    type="button"
                    class="record-btn ${state.isRecording ? "recording" : ""}"
                    id="btn-record-toggle"
                    ${state.isPreparingMic || state.isFinalizingRecording ? "disabled" : ""}
                  >
                    ${
                      state.isPreparingMic
                        ? `<span>⏳ Đang bật Micro...</span>`
                        : state.isFinalizingRecording
                        ? `<span>⏳ Đang lưu bản ghi...</span>`
                        : state.isRecording
                        ? `
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>
                          <span>Dừng ghi âm</span>
                        `
                        : `
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>
                          <span>${attempts.length > 0 ? `Ghi âm thêm lần mới (Lần #${attempts.length + 1})` : "Bắt đầu ghi âm"}</span>
                        `
                    }
                  </button>

                  ${
                    state.isRecording
                      ? `
                        <div class="rec-timer-badge">
                          <span class="rec-blink-dot"></span>
                          <span id="rec-timer-text">${formatDuration(state.recordingSeconds)} / ${maxRecLabel}</span>
                        </div>
                      `
                      : ""
                  }
                </div>

                <p class="recorder-helper-note">
                  Nói tối đa ${maxRecLabel}; bấm Dừng khi trả lời xong. Bạn có thể ghi âm nhiều lần và chọn bản ưng ý nhất để bấm <strong>Nộp bài</strong>.
                </p>

                ${
                  !state.isRecording && attempts.length === 0 && state.submitErrorMsg
                    ? `<div style="margin-top:10px;padding:10px 12px;border:1.5px solid #FCA5A5;background:#FEF2F2;color:#B91C1C;border-radius:8px;font-size:12.5px;line-height:1.5;font-weight:600;">⚠️ ${escapeHtml(state.submitErrorMsg)}</div>`
                    : ""
                }

                ${
                  state.isRecording
                    ? `
                      <div class="takes-list-section">
                        <div class="transcript-result-box">
                          <div class="transcript-box-header">
                            <span class="transcript-box-label">Đang nhận diện giọng nói (Transcript)...</span>
                          </div>
                          <p id="live-transcript-preview" class="transcript-text-content ${state.liveTranscript ? "" : "placeholder"}">${escapeHtml(state.liveTranscript || "Đang lắng nghe giọng nói tiếng Anh của bạn...")}</p>
                        </div>
                      </div>
                    `
                    : ""
                }

                ${
                  !state.isRecording && attempts.length > 0
                    ? `
                      <div class="takes-list-section">
                        <div class="takes-list-heading">
                          <span>Danh sách bản ghi âm của bạn (${attempts.length} lần ghi)</span>
                          <span style="font-size:11.5px;color:#52525B;font-weight:500;">Tích chọn 1 bản để nộp bài</span>
                        </div>

                        ${attempts
                          .map((att, idx) => {
                            const isSelected = att.id === selectedTakeId;
                            const isSubmitted = att.id === submittedTakeId;
                            return `
                              <div
                                class="take-item-card ${isSelected ? "selected-take" : ""} ${isSubmitted ? "submitted-take" : ""}"
                                data-take-card="${escapeHtml(att.id)}"
                                ${isSubmitted ? 'id="submitted-take-anchor"' : ""}
                              >
                                <div class="take-item-top">
                                  <label class="take-select-label">
                                    <input
                                      type="radio"
                                      name="select_take_${escapeHtml(qId)}"
                                      value="${escapeHtml(att.id)}"
                                      ${isSelected ? "checked" : ""}
                                      data-select-take="${escapeHtml(att.id)}"
                                    />
                                    <span>Bản ghi âm #${idx + 1} (${formatDuration(att.durationSec)})</span>
                                    ${att.createdAt ? `<span class="take-meta-time">· ${escapeHtml(att.createdAt)}</span>` : ""}
                                  </label>

                                  <div style="display:flex;align-items:center;gap:6px;">
                                    <span data-upload-badge="${escapeHtml(att.id)}">${
                                      att.uploadStatus === "uploading"
                                        ? `<span style="font-size:11px;font-weight:600;color:#92400E;background:#FFFBEB;border:1px solid #FDE68A;padding:2px 7px;border-radius:4px;">⏳ Đang lưu âm thanh...</span>`
                                        : att.uploadStatus === "failed"
                                          ? `<span style="font-size:11px;font-weight:600;color:#B91C1C;background:#FEF2F2;border:1px solid #FECACA;padding:2px 7px;border-radius:4px;">⚠️ Lưu âm thanh lỗi</span>`
                                          : ""
                                    }</span>
                                    ${isSubmitted ? `<span class="submitted-badge">✓ Bản đã nộp</span>` : ""}
                                    <button
                                      type="button"
                                      class="take-delete-btn"
                                      data-delete-take="${escapeHtml(att.id)}"
                                      ${state.isSubmitting ? "disabled" : ""}
                                      title="Xóa bản ghi âm này"
                                    >Xóa</button>
                                  </div>
                                </div>

                                ${
                                  att.audioDataUrl
                                    ? `<audio controls preload="metadata" src="${escapeHtml(att.audioDataUrl)}" data-take-id="${escapeHtml(att.id)}" data-audio-path="${escapeHtml(att.audioPath || "")}" class="student-audio-player"></audio>`
                                    : !att.audioPath
                                      ? `<div style="font-size:12px;color:#B91C1C;background:#FEF2F2;border:1px solid #FECACA;padding:7px 10px;border-radius:6px;margin-bottom:8px;font-weight:600;">⚠️ Bản ghi này không có tệp âm thanh — hãy ghi âm lại sau khi bật quyền Micro.</div>`
                                      : `<audio controls preload="metadata" data-take-id="${escapeHtml(att.id)}" data-audio-path="${escapeHtml(att.audioPath || "")}" class="student-audio-player"></audio>`
                                }

                                <div class="transcript-result-box">
                                  <div class="transcript-box-header">
                                    <span class="transcript-box-label">Transcript câu trả lời (Bản #${idx + 1})</span>
                                  </div>
                                  ${
                                    att.transcript
                                      ? `<p class="transcript-text-content" data-take-transcript="${escapeHtml(att.id)}">“${escapeHtml(att.transcript)}”</p>`
                                      : att.audioDataUrl || att.audioPath
                                        ? `<p class="transcript-text-content placeholder" data-take-transcript="${escapeHtml(att.id)}">Trình duyệt chưa tạo transcript trực tiếp — bản ghi âm của bạn vẫn được lưu đầy đủ khi nộp bài.</p>`
                                        : `<p class="transcript-text-content placeholder" data-take-transcript="${escapeHtml(att.id)}">Chưa thu được âm thanh hoặc transcript từ Micro.</p>`
                                  }
                                </div>

                                ${isSubmitted ? renderSubmittedTakeAiAndTeacherSection(qId, qData, att) : ""}
                              </div>
                            `;
                          })
                          .join("")}

                        ${(() => {
                          const selectedTakeNum = selectedTakeObj ? attempts.indexOf(selectedTakeObj) + 1 : 1;
                          const submittedTakeNum = submittedTakeObj ? attempts.indexOf(submittedTakeObj) + 1 : 0;
                          const isCurrentTakeSubmitted = Boolean(submittedTakeId && submittedTakeId === selectedTakeId);
                          return `
                            <div class="submit-take-bar">
                              ${
                                state.submitErrorMsg
                                  ? `<div style="font-size:12.5px;color:#B91C1C;font-weight:600;margin-right:auto;">⚠️ ${escapeHtml(state.submitErrorMsg)}</div>`
                                  : ""
                              }
                              <button
                                type="button"
                                class="submit-take-btn ${isCurrentTakeSubmitted ? "is-submitted" : ""}"
                                id="btn-submit-selected-take"
                                ${isCurrentTakeSubmitted || state.isSubmitting ? "disabled" : ""}
                              >
                                ${
                                  state.isSubmitting
                                    ? `<span>⏳ Đang tải âm thanh &amp; nộp bài...</span>`
                                    : isCurrentTakeSubmitted
                                      ? `<span>✓ Đã nộp Bản ghi âm #${submittedTakeNum}</span>`
                                      : `
                                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                                        <span>Bấm để nộp bài (Bản ghi âm #${selectedTakeNum}) →</span>
                                      `
                                }
                              </button>
                            </div>
                          `;
                        })()}
                      </div>
                    `
                    : ""
                }
              </div>
            </div>
          </section>

          <!-- RIGHT PANE: GỢI Ý DÀN BÀI (5 SECTIONS + CLICK-TO-HEAR VOCAB WITH IPA) -->
          <aside class="right-pane" aria-label="Gợi ý dàn bài">
            <div class="right-pane-inner">
              ${(() => {
                const hasAnalysis = Boolean(
                  question.analysis &&
                    (question.analysis.questionType || question.analysis.tense || question.analysis.length)
                );
                const hasStrategy = Boolean(
                  levelData &&
                    ((Array.isArray(levelData.vietnameseStory) && levelData.vietnameseStory.length > 0) ||
                      (Array.isArray(levelData.strategy) && levelData.strategy.length > 0))
                );
                const hasModel = Boolean(levelData && String(levelData.modelAnswer || "").trim());
                const activePitfalls =
                  levelData && Array.isArray(levelData.pitfalls) && levelData.pitfalls.length > 0
                    ? levelData.pitfalls
                    : Array.isArray(question.pitfalls)
                      ? question.pitfalls
                      : [];
                const hasPitfalls = activePitfalls.length > 0;
                const hasVocab = Boolean(levelData && Array.isArray(levelData.vocab) && levelData.vocab.length > 0);
                const hasLessonContent = hasAnalysis || hasStrategy || hasModel || hasPitfalls || hasVocab;

                if (!hasLessonContent) {
                  return `
                    <div class="guide-top-bar">
                      <div class="guide-title">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>
                        <span>Gợi ý dàn bài</span>
                      </div>
                    </div>
                    <section class="guide-section" style="margin-top:8px;">
                      <div class="guide-section-header">
                        <h2 class="guide-section-title">Nội dung bài học đang được cập nhật</h2>
                      </div>
                      <p style="margin:0;font-size:14px;line-height:1.65;color:#52525B;">
                        Phần phân tích câu hỏi, gợi ý lập luận, bài nói mẫu (Band 4.5 &amp; Band 6.5), lỗi cần tránh và bảng từ vựng cho chủ đề <strong>${escapeHtml(topic.title)}</strong> đang được biên soạn và sẽ cập nhật sớm.
                      </p>
                      <p style="margin:10px 0 0;font-size:13.5px;line-height:1.6;color:#71717A;">
                        Trong lúc này, bạn vẫn có thể đọc câu hỏi ở khung bên trái, bấm <strong>Bắt đầu ghi âm</strong> để tự luyện phản xạ (2–4 câu theo mạch Trả lời → Lý do → Ví dụ) và nộp bài bình thường.
                      </p>
                    </section>
                  `;
                }

                return `
              <div class="guide-top-bar">
                <div class="guide-title">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>
                  <span>Gợi ý dàn bài</span>
                </div>

                <div class="guide-top-actions">
                  ${
                    activeGroup
                      ? `
                        <button
                          type="button"
                          class="sp-studio-idea-btn"
                          data-sp-open-ideabank-modal="${escapeHtml(activeGroup.id)}"
                          title="Xem gợi ý chung của nhóm"
                        >
                          <i class="fas fa-list-ul"></i>
                          <span>Gợi ý chung</span>
                        </button>
                      `
                      : ""
                  }
                  <div class="level-switch-group" role="group" aria-label="Chọn mẫu Band 4.5 hoặc Band 6.5">
                    <button type="button" class="level-switch-btn ${lvl === "b1" ? "active" : ""}" data-sp-level="b1">Band 4.5</button>
                    <button type="button" class="level-switch-btn ${lvl === "b2" ? "active" : ""}" data-sp-level="b2">Band 6.5</button>
                  </div>
                </div>
              </div>

              <section class="guide-section">
                <div class="guide-section-header">
                  <h2 class="guide-section-title">I. Phân tích câu hỏi</h2>
                </div>
                <ul class="guide-bullets">
                  <li><strong>Loại câu hỏi:</strong> ${escapeHtml(question.analysis.questionType)}</li>
                  <li><strong>Thì &amp; Cấu trúc câu:</strong> ${escapeHtml(question.analysis.tense)}</li>
                  <li><strong>Độ dài:</strong> ${escapeHtml(question.analysis.length)}</li>
                </ul>
              </section>

              <section class="guide-section">
                <div class="guide-section-header">
                  <h2 class="guide-section-title">II. Gợi ý lập luận</h2>
                  ${
                    Array.isArray(levelData.vietnameseStory) && levelData.vietnameseStory.length > 0
                      ? `<span style="font-size:11.5px;color:#71717A;">Câu chuyện của em là gì?</span>`
                      : ""
                  }
                </div>
                ${
                  Array.isArray(levelData.vietnameseStory) && levelData.vietnameseStory.length > 0
                    ? `
                      <p class="vi-story-paragraph">
                        ${levelData.vietnameseStory
                          .map(
                            seg =>
                              `${seg.tag ? `<span class="vi-story-tag">(${escapeHtml(seg.tag)})</span> ` : ""}${escapeHtml(seg.text)}`
                          )
                          .join(" ")}
                      </p>
                    `
                    : `
                      <ol class="guide-numbered sp-strategy-list">
                        ${(levelData.strategy || [])
                          .map(item => `
                            <li>
                              <div class="sp-strategy-main"><strong>${escapeHtml(item.label)}:</strong> ${escapeHtml(item.text)}</div>
                              ${
                                item.phrases
                                  ? `<div class="sp-strategy-phrases"><span class="sp-strategy-cue-tag">Gợi ý</span> ${escapeHtml(item.phrases)}</div>`
                                  : ""
                              }
                            </li>
                          `)
                          .join("")}
                      </ol>
                    `
                }
              </section>

              <section class="guide-section">
                <div class="guide-section-header">
                  <h2 class="guide-section-title">III. Câu trả lời mẫu</h2>
                  <button type="button" class="listen-sample-btn" id="btn-listen-sample">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
                    <span>Nghe câu trả lời mẫu</span>
                  </button>
                </div>
                <blockquote class="sample-answer-blockquote">
                  ${levelData.modelAnswer}
                </blockquote>
              </section>

              <section class="guide-section is-amber-tips">
                <div class="guide-section-header">
                  <h2 class="guide-section-title"><i class="fas fa-lightbulb" style="margin-right:6px;"></i>IV. Lỗi cần tránh</h2>
                </div>
                <ol class="guide-numbered">
                  ${activePitfalls
                    .map(p => {
                      const safe = escapeHtml(p);
                      const formatted = safe.replace(/^(Phát âm|Ngữ pháp):/i, "<strong>$1:</strong>");
                      return `<li>${formatted}</li>`;
                    })
                    .join("")}
                </ol>
              </section>

              <section class="guide-section">
                <div class="guide-section-header">
                  <h2 class="guide-section-title">V. Từ vựng nên dùng</h2>
                  <span style="font-size:11.5px;color:#71717A;">Bấm vào từ để nghe phát âm · Bấm +Lưu từ vào kho</span>
                </div>
                <div class="vocab-table-wrap">
                  <table class="vocab-table">
                    <thead>
                      <tr>
                        <th>Từ / cụm từ</th>
                        <th>Loại từ</th>
                        <th>Nghĩa</th>
                        <th>Ví dụ</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${(levelData.vocab || [])
                        .map(row => {
                          const isSaved = ((accountRef && accountRef.savedVocab) || []).some(
                            v => v.word.toLowerCase() === row.word.toLowerCase()
                          );
                          return `
                            <tr>
                              <td class="td-word">
                                <button
                                  type="button"
                                  class="vocab-word-click-btn"
                                  data-speak-word="${escapeHtml(row.word)}"
                                  title="Bấm để nghe phát âm: ${escapeHtml(row.word)}"
                                >
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
                                  <span>${escapeHtml(row.word)}</span>
                                </button>
                                ${
                                  row.ipa
                                    ? `<span class="vocab-ipa-line" data-speak-word="${escapeHtml(row.word)}" title="Bấm để nghe phát âm">${escapeHtml(row.ipa)}</span>`
                                    : ""
                                }
                                <button
                                  type="button"
                                  class="vocab-save-mini-btn ${isSaved ? "saved" : ""}"
                                  data-toggle-save-vocab="${escapeHtml(row.word)}"
                                  data-vocab-ipa="${escapeHtml(row.ipa || "")}"
                                  data-vocab-pos="${escapeHtml(row.pos || "")}"
                                  data-vocab-meaning="${escapeHtml(row.meaning || "")}"
                                  data-vocab-example="${escapeHtml((row.example || "").replace(/<[^>]*>?/gm, ""))}"
                                  data-vocab-topic="${escapeHtml(topic.title)}"
                                >
                                  <span>${isSaved ? "✓ Đã lưu vào kho" : "+ Lưu vào kho từ"}</span>
                                </button>
                              </td>
                              <td class="td-pos">${escapeHtml(row.pos)}</td>
                              <td class="td-meaning">${escapeHtml(row.meaning)}</td>
                              <td class="td-example">${row.example}</td>
                            </tr>
                          `;
                        })
                        .join("")}
                    </tbody>
                  </table>
                </div>
              </section>
                `;
              })()}
            </div>
          </aside>
        </div>

        <!-- SLIM 48PX BOTTOM QUESTION PROGRESS & STEPPER BAR -->
        <nav class="practice-bottom-nav" aria-label="Điều hướng câu hỏi Speaking Part 1">
          <div class="bottom-q-pills">
            <span class="bottom-part-text">Part 1</span>
            ${topic.questions
              .map((qItem, idx) => {
                const isActive = idx === qIdx;
                const qd = accountRef && accountRef.questionsData && accountRef.questionsData[qItem.id];
                const isSubmitted = Boolean(qd && qd.submittedTakeId);
                return `
                  <button
                    type="button"
                    class="q-pill-btn ${isActive ? "active" : ""} ${isSubmitted ? "done" : ""}"
                    data-sp-jump-q="${idx}"
                    title="Câu ${idx + 1}${isSubmitted ? " (Đã nộp bài)" : ""}"
                  >${idx + 1}</button>
                `;
              })
              .join("")}
            <span class="bottom-q-counter">Đã nộp ${submittedInTopicCount}/${totalQ}</span>
          </div>

          <div class="bottom-nav-actions">
            <button type="button" class="nav-step-btn" data-sp-open-vocab="1" title="Mở Kho từ vựng Speaking của tôi">
              <i class="fas fa-bookmark"></i>
              <span>Kho từ (<em class="vocab-count-sync" style="font-style:normal;">${(accountRef && accountRef.savedVocab ? accountRef.savedVocab.length : 0)}</em>)</span>
            </button>
            <button
              type="button"
              class="nav-step-btn"
              id="btn-prev-q"
              ${qIdx === 0 ? "disabled" : ""}
            >
              <i class="fas fa-arrow-left"></i>
              <span>Câu trước</span>
            </button>
            <button
              type="button"
              class="nav-step-btn primary"
              id="btn-next-q"
            >
              <span>${qIdx < totalQ - 1 ? "Câu tiếp" : "Về danh sách Part 1"}</span>
              <i class="fas fa-arrow-right"></i>
            </button>
          </div>
        </nav>
      </div>
    `;

    const nextLeft = mount.querySelector(".left-pane");
    const nextRight = mount.querySelector(".right-pane");
    if (nextLeft) nextLeft.scrollTop = savedLeftScroll;
    if (nextRight) nextRight.scrollTop = savedRightScroll;

    bindStudioEvents();
  }

  // ==========================================================================
  // RENDERING: PERSONAL SPEAKING VOCABULARY MODAL ("KHO TỪ VỰNG CỦA TÔI")
  // ==========================================================================
  function getFilteredVocabItems() {
    const allWords = (accountRef && accountRef.savedVocab) || [];
    const q = state.vocabSearchQuery.trim().toLowerCase();
    const filtered = q
      ? allWords.filter(
          v =>
            v.word.toLowerCase().includes(q) ||
            (v.meaning && v.meaning.toLowerCase().includes(q)) ||
            (v.topic && v.topic.toLowerCase().includes(q))
        )
      : allWords;
    return { allWords, filtered };
  }

  function renderVocabListInnerHtml(filtered) {
    if (filtered.length === 0) {
      return `<p style="font-size:14px;color:#71717A;padding:20px 0;">Chưa có từ vựng nào khớp. Hãy bấm nút <strong>+ Lưu vào kho từ</strong> ở bảng Từ vựng nên dùng khi học từng đề!</p>`;
    }
    return `
      <div class="vocab-table-wrap">
        <table class="vocab-table">
          <thead>
            <tr>
              <th>Từ / cụm từ (Bấm để nghe)</th>
              <th>Loại từ</th>
              <th>Nghĩa</th>
              <th>Ví dụ &amp; Chủ đề</th>
              <th style="width:50px;">Xóa</th>
            </tr>
          </thead>
          <tbody>
            ${filtered
              .map(item => `
                <tr>
                  <td class="td-word">
                    <button type="button" class="vocab-word-click-btn" data-speak-word="${escapeHtml(item.word)}">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
                      <span>${escapeHtml(item.word)}</span>
                    </button>
                    ${item.ipa ? `<span class="vocab-ipa-line" data-speak-word="${escapeHtml(item.word)}">${escapeHtml(item.ipa)}</span>` : ""}
                  </td>
                  <td class="td-pos">${escapeHtml(item.pos || "")}</td>
                  <td class="td-meaning"><strong>${escapeHtml(item.meaning || "")}</strong></td>
                  <td class="td-example">
                    <div>${escapeHtml(item.example || "")}</div>
                    ${item.topic ? `<span style="display:inline-block;margin-top:4px;font-size:11px;padding:1px 6px;background:#F4F4F5;border-radius:4px;color:#52525B;">Đề: ${escapeHtml(item.topic)}</span>` : ""}
                  </td>
                  <td>
                    <button type="button" class="take-delete-btn" data-remove-saved-vocab="${escapeHtml(item.word)}">Xóa</button>
                  </td>
                </tr>
              `)
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderSpeakingVocabModal() {
    const root = document.getElementById("speaking-modal-root");
    if (!root) return;
    if (!state.vocabModalOpen || !accountRef) {
      root.innerHTML = "";
      return;
    }

    const { allWords, filtered } = getFilteredVocabItems();
    root.innerHTML = `
      <div class="modal-backdrop" id="sp-vocab-modal-backdrop">
        <div class="modal-panel" id="sp-vocab-modal-panel">
          <div class="modal-header">
            <div>
              <h2 style="font-size:17px;font-weight:900;color:#18181B;">
                📚 Kho từ vựng Speaking của tôi (${allWords.length} từ)
              </h2>
              <p style="font-size:12.5px;color:#52525B;margin-top:2px;">
                Bấm vào bất kỳ từ vựng nào để nghe phát âm. Từ vựng được lưu riêng trong tài khoản của bạn qua từng chủ đề.
              </p>
            </div>
            <button type="button" class="close-modal-btn" id="sp-close-vocab-modal">✕</button>
          </div>

          <div class="modal-body">
            <form id="sp-add-custom-vocab-form" onsubmit="return false;" style="background:#FAFAFA;border:1.5px solid #E4E4E7;border-radius:8px;padding:12px 14px;margin-bottom:16px;">
              <div style="font-size:12px;font-weight:800;color:#18181B;text-transform:uppercase;margin-bottom:8px;">
                + Tự thêm từ vựng mới vào kho của bạn
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;">
                <input type="text" id="sp-custom-vocab-word" class="form-input" style="height:34px;font-size:13px;" placeholder="Từ / cụm từ (VD: itinerary)" required />
                <input type="text" id="sp-custom-vocab-ipa" class="form-input" style="height:34px;font-size:13px;" placeholder="IPA (VD: /aɪˈtɪnəreri/)" />
                <input type="text" id="sp-custom-vocab-pos" class="form-input" style="height:34px;font-size:13px;" placeholder="Loại từ (n., v., adj.)" />
                <input type="text" id="sp-custom-vocab-meaning" class="form-input" style="height:34px;font-size:13px;" placeholder="Nghĩa tiếng Việt *" required />
              </div>
              <div style="display:flex;gap:8px;margin-top:8px;">
                <input type="text" id="sp-custom-vocab-example" class="form-input" style="height:34px;font-size:13px;flex:1;" placeholder="Câu ví dụ (tùy chọn)..." />
                <button type="submit" class="top-pill-btn dark" style="height:34px;">+ Lưu từ mới</button>
              </div>
            </form>

            <div style="margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;">
              <input
                type="text"
                id="sp-vocab-search-input"
                class="form-input"
                style="height:36px;max-width:340px;font-size:13px;"
                placeholder="Tìm từ vựng theo tiếng Anh, nghĩa hoặc chủ đề..."
                value="${escapeHtml(state.vocabSearchQuery)}"
              />
              <span id="sp-vocab-search-count" style="font-size:12px;color:#71717A;font-weight:600;">Hiển thị ${filtered.length}/${allWords.length} từ</span>
            </div>

            <div id="sp-vocab-modal-list-wrap">
              ${renderVocabListInnerHtml(filtered)}
            </div>
          </div>
        </div>
      </div>
    `;

    bindModalEvents();
  }

  function renderSpeakingIdeaBankModal() {
    const root = document.getElementById("speaking-modal-root");
    if (!root) return;
    if (!state.ideaBankModalGroupId) {
      if (!state.vocabModalOpen) root.innerHTML = "";
      return;
    }

    const group = getGroupById(state.ideaBankModalGroupId) || ALL_GROUPS[0];
    if (!group) {
      root.innerHTML = "";
      return;
    }

    root.innerHTML = `
      <div class="modal-backdrop" id="sp-ideabank-modal-backdrop">
        <div class="modal-panel sp-ideabank-modal-panel" id="sp-ideabank-modal-panel">
          <div class="modal-header">
            <div>
              <h2 style="font-size:16px;font-weight:900;color:#18181B;">
                Gợi ý chung — ${escapeHtml(group.title)}
              </h2>
              ${group.subtitle ? `<p style="font-size:12.5px;color:#52525B;margin-top:2px;">${escapeHtml(group.subtitle)}</p>` : ""}
            </div>
            <button type="button" class="close-modal-btn" id="sp-close-ideabank-modal">✕</button>
          </div>

          <div class="modal-body sp-ideabank-modal-body">
            <section class="sp-modal-idea-section">
              <h3 class="sp-modal-idea-h3">1. Ý chính dùng chung (${(group.pieces || []).length})</h3>
              ${renderIdeaBankPiecesHtml(group)}
            </section>

            <section class="sp-modal-idea-section">
              <h3 class="sp-modal-idea-h3">2. Từ vựng chung (${(group.backboneVocab || []).length}) <span class="sp-modal-idea-hint">· Bấm vào từ để nghe phát âm</span></h3>
              ${renderIdeaBankVocabHtml(group)}
            </section>

            <section class="sp-modal-idea-section">
              <h3 class="sp-modal-idea-h3">3. Mẫu câu hay dùng (${(group.grammarFrames || []).length})</h3>
              ${renderIdeaBankGrammarHtml(group)}
            </section>
          </div>
        </div>
      </div>
    `;

    const backdrop = document.getElementById("sp-ideabank-modal-backdrop");
    const panel = document.getElementById("sp-ideabank-modal-panel");
    const closeBtn = document.getElementById("sp-close-ideabank-modal");
    const closeModal = () => {
      state.ideaBankModalGroupId = null;
      renderSpeakingIdeaBankModal();
    };
    if (backdrop) backdrop.onclick = closeModal;
    if (panel) panel.onclick = e => e.stopPropagation();
    if (closeBtn) closeBtn.onclick = closeModal;
  }

  // ==========================================================================
  // NAVIGATION & EVENT BINDINGS
  // ==========================================================================
  function notifyHostAndRefreshViews() {
    renderSpeakingHub();
    renderSpeakingSidebarItems();
    if (state.isStudioActive) renderSpeakingStudio();
    if (state.vocabModalOpen) renderSpeakingVocabModal();
    else if (state.ideaBankModalGroupId) renderSpeakingIdeaBankModal();
    if (hostCallbacks.onStateChanged) hostCallbacks.onStateChanged();
  }

  function openTopicAndQuestion(topicId, qIdx, scrollToSubmitted) {
    stopActiveRecordingIfAny();
    stopSpeakingTts();
    const targetTopic = ALL_TOPICS.find(t => t.id === topicId) || ALL_TOPICS[0];
    if (!targetTopic) return;

    state.currentTopicId = targetTopic.id;
    state.currentQuestionIndex = Math.max(0, Math.min(qIdx || 0, targetTopic.questions.length - 1));
    state.submitErrorMsg = "";
    state.isStudioActive = true;
    if (targetTopic.groupId) {
      state.sbPart1OpenGroupId = targetTopic.groupId;
    } else if (ALL_GROUPS[0]) {
      state.sbPart1OpenGroupId = ALL_GROUPS[0].id;
    }

    const qObj = getCurrentQuestion();
    if (qObj && accountRef && accountRef.questionsData && accountRef.questionsData[qObj.id]) {
      const savedLvl = String(accountRef.questionsData[qObj.id].targetLevel || "").toLowerCase();
      if (savedLvl === "b1" || savedLvl === "b2") state.selectedLevel = savedLvl;
    }

    if (qObj) markReviewAsSeen(qObj.id);
    if (hostCallbacks.onOpenStudioView) hostCallbacks.onOpenStudioView();
    renderSpeakingStudio();
    renderSpeakingSidebarItems();

    if (qObj) ensureSignedUrlsForQuestion(qObj.id);

    if (scrollToSubmitted) {
      setTimeout(() => {
        const anchor = document.getElementById("submitted-take-anchor");
        if (anchor) anchor.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 90);
    } else {
      const lp = document.querySelector("#speaking-studio .left-pane");
      const rp = document.querySelector("#speaking-studio .right-pane");
      if (lp) lp.scrollTop = 0;
      if (rp) rp.scrollTop = 0;
    }
  }

  function openQuestionById(qId, scrollToSubmitted) {
    const meta = QUESTION_META_BY_ID[qId];
    if (!meta) return;
    openTopicAndQuestion(meta.topicId, meta.questionIndex, scrollToSubmitted);
  }

  function switchQuestion(newIndex) {
    const topic = getCurrentTopic();
    if (!topic || newIndex < 0 || newIndex >= topic.questions.length) return;
    stopActiveRecordingIfAny();
    stopSpeakingTts();
    state.currentQuestionIndex = newIndex;
    state.submitErrorMsg = "";
    const nextQ = getCurrentQuestion();
    if (nextQ) markReviewAsSeen(nextQ.id);
    renderSpeakingStudio();
    if (hostCallbacks.onStateChanged) hostCallbacks.onStateChanged();
    if (nextQ) ensureSignedUrlsForQuestion(nextQ.id);
    const lp = document.querySelector("#speaking-studio .left-pane");
    const rp = document.querySelector("#speaking-studio .right-pane");
    if (lp) lp.scrollTop = 0;
    if (rp) rp.scrollTop = 0;
  }

  function bindStudioEvents() {
    const mount = document.getElementById("speaking-studio-mount");
    if (!mount) return;
    const topic = getCurrentTopic();
    const question = getCurrentQuestion();
    if (!topic || !question) return;
    const qId = question.id;

    // Idea notes auto-save
    const ideaInput = mount.querySelector("#idea-note-input");
    if (ideaInput) {
      ideaInput.oninput = e => {
        const qd = getQuestionData(qId);
        qd.ideaNote = e.target.value;
        scheduleSaveIdeaNote(qId, qd.ideaNote);
      };
      ideaInput.onblur = e => {
        const qd = getQuestionData(qId);
        qd.ideaNote = e.target.value;
        saveIdeaNoteImmediate(qId, qd.ideaNote);
      };
    }

    // Record / Stop toggle
    const btnRec = mount.querySelector("#btn-record-toggle");
    if (btnRec) {
      btnRec.onclick = () => startRecording(qId);
    }

    // Radio select take (in-place DOM update so audio playback is never interrupted)
    mount.querySelectorAll("[data-select-take]").forEach(inp => {
      inp.onchange = () => {
        const qd = getQuestionData(qId);
        const newTakeId = inp.getAttribute("data-select-take");
        qd.selectedTakeId = newTakeId;
        state.submitErrorMsg = "";

        mount.querySelectorAll("[data-take-card]").forEach(card => {
          card.classList.toggle("selected-take", card.getAttribute("data-take-card") === newTakeId);
        });

        const submitBtn = mount.querySelector("#btn-submit-selected-take");
        if (submitBtn) {
          const attemptsList = qd.attempts || [];
          const selIdx = attemptsList.findIndex(a => a.id === newTakeId);
          const selNum = selIdx >= 0 ? selIdx + 1 : 1;
          const isAlreadySubmitted = Boolean(qd.submittedTakeId && qd.submittedTakeId === newTakeId);
          submitBtn.classList.toggle("is-submitted", isAlreadySubmitted);
          submitBtn.disabled = isAlreadySubmitted || state.isSubmitting;
          if (isAlreadySubmitted) {
            submitBtn.innerHTML = `<span>✓ Đã nộp Bản ghi âm #${selNum}</span>`;
          } else {
            submitBtn.innerHTML = `
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
              <span>Bấm để nộp bài (Bản ghi âm #${selNum}) →</span>
            `;
          }
        }
      };
    });

    // Delete take
    mount.querySelectorAll("[data-delete-take]").forEach(btn => {
      btn.onclick = () => {
        const takeId = btn.getAttribute("data-delete-take");
        const qd = getQuestionData(qId);
        const takeObj = (qd.attempts || []).find(a => a.id === takeId);
        if (!takeObj) return;
        if (qd.submittedTakeId === takeId) {
          if (!confirm("Đây là bản ghi âm bạn đã nộp bài. Bạn có chắc muốn xóa bản này không?")) return;
          qd.submittedTakeId = null;
          qd.submittedAt = null;
          qd.submittedAtIso = "";
          qd.aiStatus = "";
          qd.aiReleaseAt = "";
          delete state.reviewsByQuestionId[qId];
        }
        qd.attempts = (qd.attempts || []).filter(a => a.id !== takeId);
        if (qd.selectedTakeId === takeId) {
          qd.selectedTakeId = qd.attempts.length > 0 ? qd.attempts[qd.attempts.length - 1].id : null;
        }
        cloudDeleteAttempt(takeObj);
        notifyHostAndRefreshViews();
      };
    });

    // Official Submit Selected Take
    const btnSubmitTake = mount.querySelector("#btn-submit-selected-take");
    if (btnSubmitTake) {
      btnSubmitTake.onclick = async () => {
        if (state.isSubmitting) return;
        const qd = getQuestionData(qId);
        const attempts = qd.attempts || [];
        const selId = qd.selectedTakeId || (attempts.length > 0 ? attempts[attempts.length - 1].id : null);
        const takeObj = attempts.find(a => a.id === selId);
        if (!takeObj) return;

        state.isSubmitting = true;
        state.submitErrorMsg = "";
        renderSpeakingStudio();

        const res = await cloudSubmitAttempt(qId, takeObj, {
          targetLevel: state.selectedLevel.toUpperCase(),
          topicTitle: `${topic.number} - ${topic.title}`,
          promptText: question.prompt
        });

        state.isSubmitting = false;
        if (!res.ok) {
          state.submitErrorMsg = res.error || "Không thể nộp bài. Vui lòng thử lại.";
          renderSpeakingStudio();
          return;
        }

        qd.submittedTakeId = takeObj.id;
        qd.submittedAt = CLOUD ? CLOUD.formatDateTime(res.submittedAtIso) : "";
        qd.submittedAtIso = res.submittedAtIso;
        qd.targetLevel = res.targetLevel;
        qd.aiStatus = "pending";
        qd.aiReleaseAt = res.releaseAtIso;
        takeObj.targetLevel = res.targetLevel;
        takeObj.aiStatus = "pending";
        takeObj.aiReleaseAt = res.releaseAtIso;

        notifyHostAndRefreshViews();
      };
    }

    // Level switcher B1 / B2
    mount.querySelectorAll("[data-sp-level]").forEach(btn => {
      btn.onclick = () => {
        const nextLvl = btn.getAttribute("data-sp-level");
        if (nextLvl === "b1" || nextLvl === "b2") {
          state.selectedLevel = nextLvl;
          renderSpeakingStudio();
        }
      };
    });

    // Listen to Model Answer
    const btnListenSample = mount.querySelector("#btn-listen-sample");
    if (btnListenSample) {
      btnListenSample.onclick = () => {
        const ld = question.levels[state.selectedLevel] || question.levels.b1;
        if (ld && ld.modelAnswer) speakEnglishText(ld.modelAnswer);
      };
    }

    // Prev / Next question & bottom pills
    const activePill = mount.querySelector(".q-pill-btn.active");
    if (activePill && typeof activePill.scrollIntoView === "function") {
      try {
        activePill.scrollIntoView({ behavior: "auto", inline: "center", block: "nearest" });
      } catch (_e) {}
    }
    const btnPrev = mount.querySelector("#btn-prev-q");
    if (btnPrev) {
      btnPrev.onclick = () => {
        if (state.currentQuestionIndex > 0) switchQuestion(state.currentQuestionIndex - 1);
      };
    }
    const btnNext = mount.querySelector("#btn-next-q");
    if (btnNext) {
      btnNext.onclick = () => {
        if (state.currentQuestionIndex < topic.questions.length - 1) {
          switchQuestion(state.currentQuestionIndex + 1);
        } else {
          stopActiveRecordingIfAny();
          state.isStudioActive = false;
          if (hostCallbacks.onOpenHubView) hostCallbacks.onOpenHubView();
        }
      };
    }
    mount.querySelectorAll("[data-sp-jump-q]").forEach(btn => {
      btn.onclick = () => switchQuestion(Number(btn.getAttribute("data-sp-jump-q")) || 0);
    });
  }

  function bindModalEvents() {
    const backdrop = document.getElementById("sp-vocab-modal-backdrop");
    const panel = document.getElementById("sp-vocab-modal-panel");
    const closeBtn = document.getElementById("sp-close-vocab-modal");

    if (backdrop) {
      backdrop.onclick = () => {
        state.vocabModalOpen = false;
        renderSpeakingVocabModal();
      };
    }
    if (panel) {
      panel.onclick = e => e.stopPropagation();
    }
    if (closeBtn) {
      closeBtn.onclick = () => {
        state.vocabModalOpen = false;
        renderSpeakingVocabModal();
      };
    }

    const searchInp = document.getElementById("sp-vocab-search-input");
    if (searchInp) {
      searchInp.oninput = e => {
        state.vocabSearchQuery = e.target.value;
        const { allWords, filtered } = getFilteredVocabItems();
        const countEl = document.getElementById("sp-vocab-search-count");
        const listWrap = document.getElementById("sp-vocab-modal-list-wrap");
        if (countEl) countEl.textContent = `Hiển thị ${filtered.length}/${allWords.length} từ`;
        if (listWrap) {
          listWrap.innerHTML = renderVocabListInnerHtml(filtered);
          bindVocabDeleteButtons(listWrap);
        }
      };
    }

    const customForm = document.getElementById("sp-add-custom-vocab-form");
    if (customForm) {
      customForm.onsubmit = e => {
        e.preventDefault();
        if (!accountRef) return;
        const word = (document.getElementById("sp-custom-vocab-word").value || "").trim();
        const ipa = (document.getElementById("sp-custom-vocab-ipa").value || "").trim();
        const pos = (document.getElementById("sp-custom-vocab-pos").value || "").trim();
        const meaning = (document.getElementById("sp-custom-vocab-meaning").value || "").trim();
        const example = (document.getElementById("sp-custom-vocab-example").value || "").trim();
        if (!word || !meaning) return;
        if (!accountRef.savedVocab) accountRef.savedVocab = [];
        const exists = accountRef.savedVocab.findIndex(v => v.word.toLowerCase() === word.toLowerCase());
        const item = { word, ipa, pos, meaning, example, topic: "Tự thêm" };
        if (exists >= 0) accountRef.savedVocab[exists] = item;
        else accountRef.savedVocab.unshift(item);
        cloudAddVocab(item);
        notifyHostAndRefreshViews();
      };
    }

    bindVocabDeleteButtons(document.getElementById("sp-vocab-modal-list-wrap"));
  }

  function bindVocabDeleteButtons(container) {
    if (!container) return;
    container.querySelectorAll("[data-remove-saved-vocab]").forEach(btn => {
      btn.onclick = () => {
        if (!accountRef) return;
        const w = btn.getAttribute("data-remove-saved-vocab");
        accountRef.savedVocab = (accountRef.savedVocab || []).filter(v => v.word.toLowerCase() !== w.toLowerCase());
        cloudRemoveVocab(w);
        notifyHostAndRefreshViews();
      };
    });
  }

  // Delegated global clicks for Speaking Part 1 buttons & click-to-pronounce
  document.addEventListener("click", e => {
    const speakBtn = e.target.closest("[data-speak-word]");
    if (speakBtn) {
      e.stopPropagation();
      speakEnglishText(speakBtn.getAttribute("data-speak-word"));
      return;
    }

    const saveVocabBtn = e.target.closest("[data-toggle-save-vocab]");
    if (saveVocabBtn) {
      e.stopPropagation();
      if (!accountRef) return;
      const word = saveVocabBtn.getAttribute("data-toggle-save-vocab");
      if (!word) return;
      if (!accountRef.savedVocab) accountRef.savedVocab = [];
      const existingIdx = accountRef.savedVocab.findIndex(v => v.word.toLowerCase() === word.toLowerCase());
      let nowSaved = false;
      if (existingIdx >= 0) {
        accountRef.savedVocab.splice(existingIdx, 1);
        cloudRemoveVocab(word);
        nowSaved = false;
      } else {
        const curTopic = getCurrentTopic();
        const item = {
          word,
          ipa: saveVocabBtn.getAttribute("data-vocab-ipa") || "",
          pos: saveVocabBtn.getAttribute("data-vocab-pos") || "",
          meaning: saveVocabBtn.getAttribute("data-vocab-meaning") || "",
          example: saveVocabBtn.getAttribute("data-vocab-example") || "",
          topic: saveVocabBtn.getAttribute("data-vocab-topic") || (curTopic ? curTopic.title : "Speaking Part 1")
        };
        accountRef.savedVocab.unshift(item);
        cloudAddVocab(item);
        nowSaved = true;
      }
      // Update button & vocab counters in-place without re-rendering the entire studio
      const wordLower = word.toLowerCase();
      document.querySelectorAll("[data-toggle-save-vocab]").forEach(btn => {
        if (String(btn.getAttribute("data-toggle-save-vocab") || "").toLowerCase() === wordLower) {
          btn.classList.toggle("saved", nowSaved);
          const span = btn.querySelector("span");
          if (span) span.textContent = nowSaved ? "✓ Đã lưu vào kho" : "+ Lưu vào kho từ";
        }
      });
      const newCount = accountRef.savedVocab.length;
      document.querySelectorAll(".vocab-count-sync, .tej-sp-vocab-count").forEach(el => {
        el.textContent = String(newCount);
      });
      if (state.vocabModalOpen) renderSpeakingVocabModal();
      if (hostCallbacks.onStateChanged) hostCallbacks.onStateChanged();
      return;
    }

    const ideaTabBtn = e.target.closest("[data-sp-ideabank-tab]");
    if (ideaTabBtn) {
      e.stopPropagation();
      const raw = ideaTabBtn.getAttribute("data-sp-ideabank-tab") || "";
      const parts = raw.split(":");
      if (parts.length === 2) {
        state.ideaBankHubTab[parts[0]] = parts[1];
        renderSpeakingHub();
      }
      return;
    }

    const piecesLangBtn = e.target.closest("[data-sp-pieces-lang]");
    if (piecesLangBtn) {
      e.stopPropagation();
      const nextLang = piecesLangBtn.getAttribute("data-sp-pieces-lang");
      if (nextLang === "vi" || nextLang === "en") {
        state.ideaPiecesLang = nextLang;
        renderSpeakingHub();
        if (state.ideaBankModalGroupId) renderSpeakingIdeaBankModal();
      }
      return;
    }

    const openIdeaModalBtn = e.target.closest("[data-sp-open-ideabank-modal]");
    if (openIdeaModalBtn) {
      e.stopPropagation();
      const gid = openIdeaModalBtn.getAttribute("data-sp-open-ideabank-modal");
      if (gid) {
        state.vocabModalOpen = false;
        state.ideaBankModalGroupId = gid;
        renderSpeakingIdeaBankModal();
      }
      return;
    }

    const openVocabBtn = e.target.closest("[data-sp-open-vocab]");
    if (openVocabBtn) {
      e.stopPropagation();
      state.ideaBankModalGroupId = null;
      state.vocabModalOpen = true;
      renderSpeakingVocabModal();
      return;
    }

    const toggleP1GroupBtn = e.target.closest("[data-sp-toggle-p1-group]");
    if (toggleP1GroupBtn) {
      e.stopPropagation();
      const gid = toggleP1GroupBtn.getAttribute("data-sp-toggle-p1-group");
      if (gid) {
        state.part1CollapsedGroups[gid] = !state.part1CollapsedGroups[gid];
        renderSpeakingHub();
      }
      return;
    }

    const toggleSbGroupBtn = e.target.closest("[data-sp-toggle-sb-group]");
    if (toggleSbGroupBtn) {
      e.stopPropagation();
      const gid = toggleSbGroupBtn.getAttribute("data-sp-toggle-sb-group");
      if (gid) {
        state.sbPart1OpenGroupId = state.sbPart1OpenGroupId === gid ? null : gid;
        renderSpeakingSidebarItems();
      }
      return;
    }

    const openTopicEl = e.target.closest("[data-sp-open-topic]");
    if (openTopicEl) {
      e.stopPropagation();
      const qIdxAttr = openTopicEl.getAttribute("data-sp-open-qidx");
      const qIdx = qIdxAttr !== null ? Number(qIdxAttr) || 0 : 0;
      openTopicAndQuestion(openTopicEl.getAttribute("data-sp-open-topic"), qIdx, false);
      return;
    }

    const histOpenBtn = e.target.closest("[data-sp-history-open]");
    if (histOpenBtn) {
      e.stopPropagation();
      openQuestionById(histOpenBtn.getAttribute("data-sp-history-open"), true);
    }
  });

  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (state.vocabModalOpen) {
      state.vocabModalOpen = false;
      renderSpeakingVocabModal();
    } else if (state.ideaBankModalGroupId) {
      state.ideaBankModalGroupId = null;
      renderSpeakingIdeaBankModal();
    }
  });

  window.addEventListener("beforeunload", () => {
    const ideaEl = document.getElementById("idea-note-input");
    const curQ = getCurrentQuestion();
    if (ideaEl && curQ && state.isStudioActive) {
      saveIdeaNoteImmediate(curQ.id, ideaEl.value);
    }
    forceCleanupActiveRecordingResources();
  });

  // Public API for script.js
  window.SpeakingPart1App = {
    TOPICS: ALL_TOPICS,
    QUESTION_CATALOG,
    QUESTION_META_BY_ID,
    configure(callbacks) {
      hostCallbacks = { ...hostCallbacks, ...(callbacks || {}) };
    },
    initForUser,
    resetForSignOut,
    setStudioActive(flag) {
      state.isStudioActive = Boolean(flag);
      if (!state.isStudioActive) stopActiveRecordingIfAny();
      renderSpeakingSidebarItems();
    },
    openTopicAndQuestion,
    openQuestionById,
    openVocabModal() {
      state.vocabModalOpen = true;
      renderSpeakingVocabModal();
    },
    stopActiveRecordingIfAny,
    refreshStudentReviews,
    renderSpeakingHub,
    renderSpeakingStudio,
    renderSpeakingSidebarItems,
    getStats() {
      const submittedCount = getAllSubmittedItems().length;
      const vocabCount = accountRef && accountRef.savedVocab ? accountRef.savedVocab.length : 0;
      return {
        totalTopics: ALL_TOPICS.length,
        totalQuestions: QUESTION_CATALOG.length,
        submittedCount,
        vocabCount
      };
    },
    getSubmittedItems: getAllSubmittedItems,
    getNotificationItems() {
      const submitted = getAllSubmittedItems();
      const notifs = [];
      submitted.forEach(it => {
        if (it.releasedReview) {
          const rj = it.releasedReview.review_json || {};
          const cleanBand = isCorrectionOnlyStudent()
            ? ""
            : CLOUD.formatCleanBandLabel(rj.estimated_band, rj.level_assessment, rj.overall_band ?? rj.internal_score);
          notifs.push({
            kind: "speaking-ai",
            qId: it.qId,
            isUnread: !it.releasedReview.student_seen_at,
            timestamp: it.releasedReview.release_at || it.releasedReview.updated_at || "",
            title: `Speaking - ${it.qMeta.topicNumber} ${it.qMeta.topicTitle} (Câu ${it.qMeta.questionNum})`,
            subtitle: `${cleanBand ? `Đánh giá: ${cleanBand} - ` : ""}Bài sửa Speaking chi tiết đã sẵn sàng`,
            tagLabel: !it.releasedReview.student_seen_at ? "Mới - Bài sửa Speaking" : "✅ Bài sửa Speaking"
          });
        } else if (it.att && ((it.att.teacherScore && it.att.teacherScore.trim()) || (it.att.teacherFeedback && it.att.teacherFeedback.trim()))) {
          notifs.push({
            kind: "speaking-teacher",
            qId: it.qId,
            isUnread: false,
            timestamp: it.qData.submittedAtIso || "",
            title: `Speaking - ${it.qMeta.topicNumber} ${it.qMeta.topicTitle} (Câu ${it.qMeta.questionNum})`,
            subtitle: `${it.att.teacherScore ? `Điểm: ${it.att.teacherScore} - ` : ""}${(it.att.teacherFeedback || "").slice(0, 75)}`,
            tagLabel: "👨‍🏫 GV nhận xét Speaking"
          });
        }
      });
      return notifs;
    },
    getCurrentStudioMeta() {
      const t = getCurrentTopic();
      const q = getCurrentQuestion();
      return {
        topicNumber: t ? t.number : "01",
        topicTitle: t ? t.title : "Speaking Part 1",
        topicTitleVi: t ? t.titleVi : "",
        questionNum: q ? (q.num || state.currentQuestionIndex + 1) : 1,
        totalQuestions: t && t.questions ? t.questions.length : 3,
        prompt: q ? q.prompt : ""
      };
    },
    getSearchCatalog() {
      const results = [];
      ALL_TOPICS.forEach(t => {
        results.push({
          type: "speaking-topic",
          topicId: t.id,
          qIdx: 0,
          tag: `SP ${t.number}`,
          title: `${t.title} — ${t.titleVi}`,
          sub: `Speaking Part 1 (${t.questions.length} câu hỏi)`,
          searchHaystack: `${t.number} ${t.title} ${t.titleVi} ${t.description || ""} speaking part 1`
        });
        (t.questions || []).forEach((q, idx) => {
          results.push({
            type: "speaking-question",
            topicId: t.id,
            qIdx: idx,
            tag: `SP ${t.number} Q${idx + 1}`,
            title: q.prompt,
            sub: `Speaking Part 1 - ${t.title} (${t.titleVi})`,
            searchHaystack: `${t.number} ${t.title} ${t.titleVi} ${q.prompt} speaking part 1 q${idx + 1}`
          });
        });
      });
      return results;
    }
  };
})();
