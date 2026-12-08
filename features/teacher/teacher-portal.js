// ============================================================================
// TEACHER PORTAL — STUDENT MANAGEMENT, LISTENING & SPEAKING GRADING DASHBOARD
// Extracted from teacher.html for clean separation of HTML and JavaScript.
// ============================================================================

(function () {
  const CLOUD = window.ListeningCloud;
  const EXERCISES = CLOUD.EXERCISES_CATALOG || [];
  const SP_TOPICS = (window.SPEAKING_TOPICS || []).filter(t => !t.part || t.part === "part1");
  const escapeHtml = CLOUD.escapeHtml;
  const formatDuration = CLOUD.formatDuration;
  const RELEASE_HOURS = CLOUD.RELEASE_DELAY_HOURS || 6;

  const exById = {};
  EXERCISES.forEach(item => { exById[item.id] = item; });

  const spTopicById = {};
  const spQuestionMeta = {};
  let spTotalQuestions = 0;
  SP_TOPICS.forEach(t => {
    spTopicById[t.id] = t;
    (t.questions || []).forEach((q, idx) => {
      spTotalQuestions++;
      spQuestionMeta[q.id] = {
        topicId: t.id,
        topicNumber: t.number,
        topicTitle: t.title,
        topicTitleVi: t.titleVi,
        questionNum: q.num || idx + 1,
        prompt: q.prompt
      };
    });
  });

  const tState = {
    loading: false,
    authenticated: false,
    unauthorizedEmail: "",
    teacherEmail: "",
    teacherUserId: "",
    deletingUserId: "",
    authError: "",
    dbError: "",
    speakingNotice: "",
    localPreviewMode: false,

    // Streamlined student-first drill-down state (matches VSTEP Speaking)
    selectedStudentId: "",
    infoModalStudentId: "",
    accountMenuOpen: false,
    signingAudioStudentId: "",
    loadingVocabStudentId: "",
    vocabCacheByStudentId: {},

    students: [],
    listeningSubs: [],
    speakingSubs: [],
    listeningByStudentId: {},
    speakingByStudentId: {},

    // Multi-criteria filters
    filterClass: "all",       // "all" | "IELTS Basic" | "unassigned"
    filterSkill: "all",       // "all" | "listening" | "speaking"
    filterItem: "all",        // "all" | exerciseId (when listening) | topicId (when speaking)
    filterStatus: "all",      // "all" | "unread_review" | "ungraded" | "graded"

    savedToastId: "",
    gradingAttemptId: "",
    releasingAttemptId: "",
    flushingQueue: false,
    flushProgressLabel: "",
    deletingAttemptId: ""
  };

  function isHiddenAdminAccount(email, rawName) {
    const lowerEmail = String(email || "").trim().toLowerCase();
    const lowerName = String(rawName || "").trim().toLowerCase();
    return (
      lowerEmail === "mtung0208@gmail.com" ||
      lowerEmail.startsWith("mtung0208@") ||
      lowerName === "mtung0208"
    );
  }

  function getTeacherDisplayName(email) {
    const lower = String(email || "").trim().toLowerCase();
    if (lower === "mtung0208@gmail.com" || lower.startsWith("mtung0208@")) {
      return "admin";
    }
    return email ? email.split("@")[0] : "admin";
  }

  const teacherTtsAudio = new Audio();
  teacherTtsAudio.preload = "auto";
  let teacherTtsSeq = 0;

  function speakEnglishText(rawText) {
    if (!rawText) return;
    const clean = String(rawText)
      .replace(/<[^>]*>?/gm, "")
      .replace(/\.{2,}|…/g, " ")
      .replace(/\s*\/\s*/g, ", ")
      .replace(/\s+/g, " ")
      .trim();
    if (!clean) return;
    const mySeq = ++teacherTtsSeq;
    try { teacherTtsAudio.pause(); teacherTtsAudio.currentTime = 0; } catch (_e) {}

    const playProvider = (step) => {
      if (mySeq !== teacherTtsSeq) return;
      const url = step === 0
        ? `https://translate.googleapis.com/translate_tts?client=gtx&ie=UTF-8&tl=en-US&q=${encodeURIComponent(clean.slice(0, 170))}`
        : `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(clean.slice(0, 170))}&type=2`;
      const onFail = () => {
        if (mySeq !== teacherTtsSeq) return;
        if (step === 0) playProvider(1);
        else if ("speechSynthesis" in window) {
          try {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(clean);
            utter.lang = "en-US";
            utter.rate = 0.92;
            window.speechSynthesis.speak(utter);
          } catch (_e) {}
        }
      };
      teacherTtsAudio.onerror = onFail;
      try {
        teacherTtsAudio.src = url;
        teacherTtsAudio.volume = 1;
        const p = teacherTtsAudio.play();
        if (p && typeof p.catch === "function") p.catch(onFail);
      } catch (_e) {
        onFail();
      }
    };
    playProvider(0);
  }

  document.addEventListener("click", e => {
    const speakBtn = e.target.closest("[data-speak-word]");
    if (speakBtn) {
      e.stopPropagation();
      speakEnglishText(speakBtn.getAttribute("data-speak-word"));
      return;
    }
    if (tState.accountMenuOpen && !e.target.closest("#teacher-account-menu-wrap")) {
      tState.accountMenuOpen = false;
      renderTeacherApp();
    }
  });

  // ======================================================================
  // CLOUD DATA LOADER (LISTENING SUPABASE PROJECT)
  // ======================================================================
  async function verifyAndLoadCloudTeacher(user) {
    const client = CLOUD.getClient();
    if (!client || !user) return;

    tState.loading = true;
    tState.authError = "";
    tState.unauthorizedEmail = "";
    renderTeacherApp();

    const { data: isTeacherFlag, error: rpcError } = await client.rpc("is_teacher");
    if (rpcError || !isTeacherFlag) {
      tState.loading = false;
      tState.authenticated = false;
      tState.unauthorizedEmail = user.email || "";
      renderTeacherApp();
      return;
    }

    tState.authenticated = true;
    tState.teacherEmail = user.email || "";
    tState.teacherUserId = user.id || "";
    await refreshCloudDashboardData();
  }

  function rebuildSubmissionsByStudentId() {
    const lsMap = {};
    const spMap = {};
    tState.listeningSubs.forEach(s => {
      if (!lsMap[s.studentId]) lsMap[s.studentId] = [];
      lsMap[s.studentId].push(s);
    });
    tState.speakingSubs.forEach(s => {
      if (!spMap[s.studentId]) spMap[s.studentId] = [];
      spMap[s.studentId].push(s);
    });
    tState.listeningByStudentId = lsMap;
    tState.speakingByStudentId = spMap;
  }

  async function refreshCloudDashboardData() {
    if (tState.localPreviewMode) {
      renderTeacherApp();
      return;
    }
    const client = CLOUD.getClient();
    if (!client) return;

    tState.loading = true;
    tState.dbError = "";
    tState.speakingNotice = "";
    renderTeacherApp();

    const [profilesRes, subsRes, spAttRes, spRevRes] = await Promise.all([
      client.from("profiles").select("*").order("last_active_at", { ascending: false }),
      client.from("ielts_listening_submissions").select("*").order("submitted_at", { ascending: false }),
      CLOUD.fetchAllRows(() =>
        client
          .from("speaking_attempts")
          .select("*")
          .or("is_submitted.eq.true,submitted_at.not.is.null")
          .order("submitted_at", { ascending: false })
          .order("id", { ascending: true })
      ).catch(err => ({ data: [], error: err })),
      CLOUD.fetchAllRows(() =>
        client
          .from("speaking_ai_reviews")
          .select("*")
          .order("updated_at", { ascending: false })
          .order("id", { ascending: true })
      ).catch(err => ({ data: [], error: err }))
    ]);

    const firstErr = profilesRes.error || subsRes.error;
    if (firstErr) {
      tState.dbError =
        "Không thể đọc dữ liệu từ Supabase (" +
        (firstErr.code ? firstErr.code + ": " : "") +
        firstErr.message +
        "). Vui lòng kiểm tra file supabase-setup.sql.";
    }
    if (spAttRes && spAttRes.error) {
      tState.speakingNotice =
        "Chưa khởi tạo bảng Speaking Part 1 trên Supabase (" +
        spAttRes.error.message +
        "). Hãy chạy file supabase-setup.sql trong SQL Editor.";
    }

    const profiles = Array.isArray(profilesRes.data) ? profilesRes.data : [];
    const subRows = Array.isArray(subsRes.data) ? subsRes.data : [];
    const spAttRows = Array.isArray(spAttRes && spAttRes.data) ? spAttRes.data : [];
    const spRevRows = Array.isArray(spRevRes && spRevRes.data) ? spRevRes.data : [];

    const profileById = {};
    const parsedById = {};
    profiles.forEach(p => {
      profileById[p.id] = p;
      parsedById[p.id] = CLOUD.parseFullNameAndClass(p.full_name || "");
    });

    const listeningSubs = [];
    subRows.forEach(row => {
      if (!row.is_submitted) return;
      const prof = profileById[row.user_id] || { id: row.user_id, full_name: "Học viên", email: "" };
      if (isHiddenAdminAccount(prof.email, prof.full_name)) return;
      const parsedProf = parsedById[row.user_id] || CLOUD.parseFullNameAndClass(prof.full_name || "");
      const catalogItem = exById[row.exercise_id];
      const sectionGroup = row.section_group || (catalogItem ? catalogItem.sectionGroup : "section1");
      const exerciseTitle = (catalogItem && catalogItem.title) || row.exercise_title || row.exercise_id;
      const trackName = row.track_name || (catalogItem ? catalogItem.track : "");
      const ts = row.submitted_at || row.updated_at || row.created_at;

      listeningSubs.push({
        kind: "listening",
        id: row.id,
        submissionId: row.id,
        studentId: row.user_id,
        studentName: parsedProf.fullName || prof.email || "Học viên",
        studentClass: parsedProf.className || "",
        studentEmail: prof.email || "",
        sectionGroup,
        exerciseId: row.exercise_id,
        exerciseTitle,
        trackName,
        correctCount: row.correct_count || 0,
        totalQuestions: row.total_questions || 0,
        scorePercent: row.score_percent || 0,
        estimatedBand: row.estimated_band || "",
        attemptsCount: row.attempts_count || 1,
        resultsJson: Array.isArray(row.results_json) ? row.results_json : [],
        submittedAt: CLOUD.formatDateTime(ts),
        rawTime: new Date(ts || 0).getTime(),
        teacherFeedback: row.teacher_feedback || "",
        teacherScore: row.teacher_score || "",
        studentSeenFeedbackAt: row.student_seen_feedback_at || null
      });
    });
    listeningSubs.sort((a, b) => (b.rawTime || 0) - (a.rawTime || 0));

    const spRevByAttempt = {};
    const spRevByUserQ = {};
    spRevRows.forEach(r => {
      if (r && r.attempt_id) spRevByAttempt[r.attempt_id] = r;
      if (r && r.user_id && r.question_id) spRevByUserQ[`${r.user_id}__${r.question_id}`] = r;
    });

    // Recover any orphan submitted attempts referenced by speaking_ai_reviews
    const seenAttIds = new Set(spAttRows.map(r => r && r.id).filter(Boolean));
    const missingAttIds = Array.from(
      new Set(
        spRevRows
          .map(r => r && r.attempt_id)
          .filter(id => id && !seenAttIds.has(id))
      )
    );
    if (missingAttIds.length > 0) {
      for (let i = 0; i < missingAttIds.length; i += 100) {
        const chunk = missingAttIds.slice(i, i + 100);
        try {
          const { data: extraAtts } = await client
            .from("speaking_attempts")
            .select("*")
            .in("id", chunk);
          if (Array.isArray(extraAtts)) {
            extraAtts.forEach(row => {
              if (row && row.id && !seenAttIds.has(row.id)) {
                seenAttIds.add(row.id);
                spAttRows.push(row);
              }
            });
          }
        } catch (_e) {}
      }
    }

    // Deduplicate to 1 latest submission per (user_id, question_id)
    const latestSpByUserQ = {};
    spAttRows.forEach(row => {
      if (!row || !row.user_id || !row.question_id) return;
      const key = `${row.user_id}__${row.question_id}`;
      const prev = latestSpByUserQ[key];
      if (!prev) {
        latestSpByUserQ[key] = row;
        return;
      }
      const prevSub = Boolean(prev.is_submitted);
      const currSub = Boolean(row.is_submitted);
      if (currSub && !prevSub) {
        latestSpByUserQ[key] = row;
        return;
      }
      if (!currSub && prevSub) return;
      const prevMs = new Date(prev.submitted_at || prev.created_at || 0).getTime();
      const currMs = new Date(row.submitted_at || row.created_at || 0).getTime();
      if (currMs > prevMs) latestSpByUserQ[key] = row;
    });

    const speakingSubs = [];
    Object.values(latestSpByUserQ).forEach(row => {
      const meta = spQuestionMeta[row.question_id];
      if (!meta) return;
      const prof = profileById[row.user_id] || { id: row.user_id, full_name: "Học viên", email: "" };
      if (isHiddenAdminAccount(prof.email, prof.full_name)) return;
      const parsedProf = parsedById[row.user_id] || CLOUD.parseFullNameAndClass(prof.full_name || "");
      const aiRev = spRevByAttempt[row.id] || spRevByUserQ[`${row.user_id}__${row.question_id}`] || null;
      const matchedRev = aiRev && aiRev.attempt_id === row.id ? aiRev : null;
      const rj = matchedRev && matchedRev.status === "ready" && matchedRev.review_json ? matchedRev.review_json : null;
      const evaluatedBand = rj
        ? CLOUD.formatCleanBandLabel(rj.estimated_band, rj.level_assessment, rj.overall_band ?? rj.internal_score)
        : "";
      const ts = row.submitted_at || row.created_at;

      speakingSubs.push({
        kind: "speaking",
        id: row.id,
        attemptId: row.id,
        studentId: row.user_id,
        studentName: parsedProf.fullName || prof.email || "Học viên",
        studentClass: parsedProf.className || "",
        studentEmail: prof.email || "",
        topicId: meta.topicId,
        topicNumber: meta.topicNumber,
        topicTitle: meta.topicTitle,
        topicTitleVi: meta.topicTitleVi,
        questionId: row.question_id,
        questionNum: meta.questionNum,
        prompt: row.prompt_text || meta.prompt,
        targetLevel: String(row.target_level || "B1").toUpperCase(),
        takeNum: row.take_number || 1,
        durationSec: row.duration_sec || 0,
        transcript: (rj && rj.recognized_transcript) || row.transcript || "",
        browserTranscript: row.transcript || "",
        transcriptSource: (rj && rj.transcript_source) || "",
        audioFallbackReason: (rj && rj.audio_fallback_reason) || "",
        audioPath: row.audio_path || "",
        audioUrl: "",
        submittedAt: CLOUD.formatDateTime(ts),
        rawTime: new Date(ts || 0).getTime(),
        teacherFeedback: row.teacher_feedback || "",
        teacherScore: row.teacher_score || "",
        aiStatus: row.ai_status || "",
        aiReleaseAt: row.ai_release_at || "",
        aiReview: matchedRev,
        evaluatedBand
      });
    });
    speakingSubs.sort((a, b) => (b.rawTime || 0) - (a.rawTime || 0));

    tState.students = profiles
      .filter(p => !isHiddenAdminAccount(p.email, p.full_name))
      .map(p => {
        const parsedProf = parsedById[p.id] || CLOUD.parseFullNameAndClass(p.full_name || "");
        return {
          id: p.id,
          name: parsedProf.fullName || p.email,
          className: parsedProf.className || "",
          email: p.email,
          authProvider: p.auth_provider || "email",
          createdAt: CLOUD.formatDateTime(p.created_at),
          lastActiveAt: CLOUD.formatDateTime(p.last_active_at)
        };
      });

    tState.listeningSubs = listeningSubs;
    tState.speakingSubs = speakingSubs;
    rebuildSubmissionsByStudentId();

    if (tState.selectedStudentId && !tState.students.some(s => s.id === tState.selectedStudentId)) {
      tState.selectedStudentId = "";
    }

    tState.loading = false;
    renderTeacherApp();

    if (tState.selectedStudentId) {
      ensureSignedUrlsForStudent(tState.selectedStudentId);
    }
  }

  async function ensureSignedUrlsForStudent(studentId) {
    if (!studentId || tState.localPreviewMode) return;
    const list = tState.speakingByStudentId[studentId] || [];
    const paths = list.filter(s => s.audioPath && !s.audioUrl).map(s => s.audioPath);
    if (paths.length === 0) return;

    tState.signingAudioStudentId = studentId;
    renderTeacherApp();
    try {
      const urlMap = await CLOUD.getSignedAudioUrls(paths);
      list.forEach(s => {
        if (s.audioPath && urlMap[s.audioPath]) s.audioUrl = urlMap[s.audioPath];
      });
    } finally {
      if (tState.signingAudioStudentId === studentId) tState.signingAudioStudentId = "";
      renderTeacherApp();
    }
  }

  async function openStudentInfoModal(studentId) {
    tState.infoModalStudentId = studentId;
    renderTeacherApp();
    if (tState.localPreviewMode || tState.vocabCacheByStudentId[studentId]) return;
    const client = CLOUD.getClient();
    if (!client) return;
    tState.loadingVocabStudentId = studentId;
    renderTeacherApp();
    try {
      const { data } = await client
        .from("student_vocab")
        .select("word,meaning,topic")
        .eq("user_id", studentId)
        .order("created_at", { ascending: false })
        .limit(60);
      tState.vocabCacheByStudentId[studentId] = Array.isArray(data) ? data : [];
    } catch (_e) {
      tState.vocabCacheByStudentId[studentId] = [];
    } finally {
      if (tState.loadingVocabStudentId === studentId) tState.loadingVocabStudentId = "";
      if (tState.infoModalStudentId === studentId) renderTeacherApp();
    }
  }

  // ======================================================================
  // TEACHER ACTIONS (GRADE, AI GRADE, RELEASE, DELETE, FLUSH QUEUE)
  // ======================================================================
  async function saveListeningGrade(submissionId, scoreVal, feedbackVal) {
    if (tState.localPreviewMode) {
      const item = tState.listeningSubs.find(s => s.submissionId === submissionId);
      if (item) { item.teacherScore = scoreVal; item.teacherFeedback = feedbackVal; }
      flashSavedToast(submissionId);
      return;
    }
    const client = CLOUD.getClient();
    if (!client) return;
    const { error } = await client
      .from("ielts_listening_submissions")
      .update({ teacher_score: scoreVal, teacher_feedback: feedbackVal })
      .eq("id", submissionId);
    if (error) { alert("Lỗi lưu nhận xét Listening: " + error.message); return; }
    const item = tState.listeningSubs.find(s => s.submissionId === submissionId);
    if (item) { item.teacherScore = scoreVal; item.teacherFeedback = feedbackVal; }
    flashSavedToast(submissionId);
  }

  async function saveSpeakingGrade(attemptId, scoreVal, feedbackVal) {
    if (tState.localPreviewMode) {
      const item = tState.speakingSubs.find(s => s.attemptId === attemptId);
      if (item) { item.teacherScore = scoreVal; item.teacherFeedback = feedbackVal; }
      flashSavedToast(attemptId);
      return;
    }
    const client = CLOUD.getClient();
    if (!client) return;
    const { error } = await client
      .from("speaking_attempts")
      .update({ teacher_score: scoreVal, teacher_feedback: feedbackVal })
      .eq("id", attemptId);
    if (error) { alert("Lỗi lưu nhận xét Speaking: " + error.message); return; }
    const item = tState.speakingSubs.find(s => s.attemptId === attemptId);
    if (item) { item.teacherScore = scoreVal; item.teacherFeedback = feedbackVal; }
    flashSavedToast(attemptId);
  }

  function flashSavedToast(id) {
    tState.savedToastId = id;
    renderTeacherApp();
    setTimeout(() => {
      if (tState.savedToastId === id) {
        tState.savedToastId = "";
        renderTeacherApp();
      }
    }, 2000);
  }

  async function refreshSingleSpeakingSubmission(attemptId) {
    const client = CLOUD.getClient();
    const item = tState.speakingSubs.find(s => s.attemptId === attemptId);
    if (!client || !item) {
      await refreshCloudDashboardData();
      return;
    }
    try {
      const [attRes, revRes] = await Promise.all([
        client.from("speaking_attempts").select("*").eq("id", attemptId).maybeSingle(),
        item.studentId && item.questionId
          ? client
              .from("speaking_ai_reviews")
              .select("*")
              .eq("user_id", item.studentId)
              .eq("question_id", item.questionId)
              .maybeSingle()
          : client.from("speaking_ai_reviews").select("*").eq("attempt_id", attemptId).maybeSingle()
      ]);
      const row = attRes && attRes.data ? attRes.data : null;
      const rev = revRes && revRes.data ? revRes.data : null;
      if (row) {
        item.aiStatus = row.ai_status || "";
        item.aiReleaseAt = row.ai_release_at || "";
        item.browserTranscript = row.transcript || item.browserTranscript;
      }
      if (rev) {
        item.aiReview = rev;
        const rj = rev.status === "ready" && rev.review_json ? rev.review_json : null;
        if (rj) {
          item.transcript = rj.recognized_transcript || item.transcript;
          item.transcriptSource = rj.transcript_source || "";
          item.audioFallbackReason = rj.audio_fallback_reason || "";
          item.evaluatedBand = CLOUD.formatCleanBandLabel(
            rj.estimated_band,
            rj.level_assessment,
            rj.overall_band ?? rj.internal_score
          );
        }
      }
      renderTeacherApp();
    } catch (_e) {
      await refreshCloudDashboardData();
    }
  }

  async function triggerSpeakingAiGrade(attemptId) {
    const item = tState.speakingSubs.find(s => s.attemptId === attemptId);
    if (!item || tState.gradingAttemptId || tState.localPreviewMode) return;
    tState.gradingAttemptId = attemptId;
    renderTeacherApp();
    try {
      const res = await CLOUD.invokeGradeSpeaking(attemptId, {
        questionId: item.questionId,
        topicId: item.topicId,
        promptText: item.prompt,
        topicTitle: `${item.topicNumber} - ${item.topicTitle}`,
        targetLevel: item.targetLevel,
        forceTeacher: true
      });
      if (!res || !res.ok) {
        alert("Chưa thể tạo bài sửa: " + ((res && res.error) || "Lỗi kết nối"));
        return;
      }
      await refreshSingleSpeakingSubmission(attemptId);
    } finally {
      tState.gradingAttemptId = "";
      renderTeacherApp();
    }
  }

  async function releaseSpeakingReviewNow(attemptId) {
    const client = CLOUD.getClient();
    if (!client || tState.releasingAttemptId || tState.localPreviewMode) return;
    tState.releasingAttemptId = attemptId;
    renderTeacherApp();
    const { error } = await client.rpc("teacher_release_speaking_review_now", { p_attempt_id: attemptId });
    tState.releasingAttemptId = "";
    if (error) {
      alert("Lỗi trả bài sửa sớm: " + error.message);
      renderTeacherApp();
      return;
    }
    await refreshSingleSpeakingSubmission(attemptId);
  }

  async function deleteSpeakingSubmissionForRetry(attemptId) {
    const client = CLOUD.getClient();
    const item = tState.speakingSubs.find(s => s.attemptId === attemptId);
    if (!client || !item || tState.deletingAttemptId || tState.localPreviewMode) return;
    if (!confirm(`Xoá bài nộp Speaking của "${item.studentName}" (Đề ${item.topicNumber} - Câu ${item.questionNum}) để học viên làm lại?`)) {
      return;
    }
    tState.deletingAttemptId = attemptId;
    renderTeacherApp();
    try {
      const targetQuestionId = item.questionId || "";
      const { data: attRows } = targetQuestionId
        ? await client
            .from("speaking_attempts")
            .select("id, audio_path")
            .eq("user_id", item.studentId)
            .eq("question_id", targetQuestionId)
        : await client
            .from("speaking_attempts")
            .select("id, audio_path")
            .eq("id", attemptId);

      const audioPaths = Array.isArray(attRows) ? attRows.map(r => r.audio_path).filter(Boolean) : [];
      if (audioPaths.length > 0 && typeof CLOUD.deleteRecordings === "function") {
        await CLOUD.deleteRecordings(audioPaths);
      } else if (item.audioPath) {
        await CLOUD.deleteRecording(item.audioPath);
      }

      if (targetQuestionId) {
        await client
          .from("speaking_ai_reviews")
          .delete()
          .eq("user_id", item.studentId)
          .eq("question_id", targetQuestionId);
      } else {
        await client.from("speaking_ai_reviews").delete().eq("attempt_id", attemptId);
      }

      const { data: deletedRows, error: delErr } = targetQuestionId
        ? await client
            .from("speaking_attempts")
            .delete()
            .eq("user_id", item.studentId)
            .eq("question_id", targetQuestionId)
            .select("id")
        : await client
            .from("speaking_attempts")
            .delete()
            .eq("id", attemptId)
            .select("id");

      if (delErr) {
        alert("Không xoá được bài nộp: " + delErr.message);
        return;
      }
      if (!Array.isArray(deletedRows) || deletedRows.length === 0) {
        alert(
          "Supabase chưa xoá được dòng bài nộp (0 dòng bị xoá). Vui lòng kiểm tra policy DELETE trên bảng speaking_attempts trong supabase-setup.sql."
        );
        return;
      }

      tState.speakingSubs = tState.speakingSubs.filter(s =>
        targetQuestionId
          ? !(s.studentId === item.studentId && s.questionId === targetQuestionId)
          : s.attemptId !== attemptId
      );
      rebuildSubmissionsByStudentId();
    } finally {
      tState.deletingAttemptId = "";
      renderTeacherApp();
    }
  }

  async function flushSpeakingQueue() {
    if (tState.flushingQueue || tState.localPreviewMode) return;
    tState.flushingQueue = true;
    tState.flushProgressLabel = "⏳ Đang chấm...";
    renderTeacherApp();
    try {
      const MAX_ROUNDS = 10;
      const BATCH_SIZE = 10;
      let totalProcessed = 0;
      let totalSucceeded = 0;
      let totalFailed = 0;
      let lastRemaining = 0;
      let apiKeysCount = 0;
      let stopError = "";

      for (let round = 1; round <= MAX_ROUNDS; round++) {
        const res = await CLOUD.invokeProcessSpeakingQueue(BATCH_SIZE);
        if (!res || !res.ok) {
          stopError = (res && res.error) || "Lỗi kết nối";
          break;
        }
        const okCount = Number(res.succeeded) || 0;
        const processed = Number(res.processed) || 0;
        const failed = Number(res.failed) || 0;
        const pendingTotal = Number(res.pending_total) || 0;
        if (Number(res.api_keys_count) > 0) apiKeysCount = Number(res.api_keys_count);

        totalProcessed += processed;
        totalSucceeded += okCount;
        totalFailed += failed;
        lastRemaining = Math.max(0, pendingTotal - processed);

        if (processed === 0 || lastRemaining === 0 || okCount === 0) {
          break;
        }
        tState.flushProgressLabel = `⏳ Đã chấm ${totalSucceeded}/${totalSucceeded + lastRemaining}...`;
        renderTeacherApp();
      }

      if (stopError && totalProcessed === 0) {
        alert("Chưa chạy được hàng đợi chấm bài: " + stopError);
        return;
      }

      await refreshCloudDashboardData();
      const keyNote = apiKeysCount > 0 ? ` · xoay vòng ${apiKeysCount} API key` : "";
      const remainingNote = lastRemaining > 0 ? ` (còn ${lastRemaining} bài đang chờ ở đợt tiếp theo)` : "";
      const errNote = stopError ? `\nLưu ý: Đợt cuối tạm dừng do lỗi: ${stopError}` : "";

      if (totalProcessed === 0) {
        alert(`Hàng đợi chấm bài hiện không có bài nào đang chờ${keyNote}.`);
      } else {
        alert(
          `Đã xử lý ${totalProcessed} bài nói chờ: thành công ${totalSucceeded} bài, chờ thử lại ${totalFailed} bài${remainingNote}${keyNote}.${errNote}`
        );
      }
    } finally {
      tState.flushingQueue = false;
      tState.flushProgressLabel = "";
      renderTeacherApp();
    }
  }

  async function deleteStudentAccount(studentId, studentName, studentEmail) {
    const client = CLOUD.getClient();
    if (!client || !studentId || tState.deletingUserId || tState.localPreviewMode) return;
    if (studentId === tState.teacherUserId) {
      alert("Không thể tự xoá tài khoản Giáo viên đang đăng nhập.");
      return;
    }
    const label = studentName ? `${studentName} (${studentEmail || ""})` : studentEmail || studentId;
    if (!confirm(`Bạn có chắc muốn XOÁ VĨNH VIỄN tài khoản "${label}"?\n\nToàn bộ bài làm Listening & Speaking của học viên này trên Supabase sẽ bị xoá.`)) {
      return;
    }
    tState.deletingUserId = studentId;
    renderTeacherApp();
    try {
      const { error } = await client.rpc("teacher_delete_student", { target_user_id: studentId });
      if (error) {
        tState.deletingUserId = "";
        renderTeacherApp();
        alert("Không xoá được tài khoản: " + error.message);
        return;
      }
      if (tState.selectedStudentId === studentId) tState.selectedStudentId = "";
      if (tState.infoModalStudentId === studentId) tState.infoModalStudentId = "";
      tState.deletingUserId = "";
      await refreshCloudDashboardData();
    } catch (err) {
      tState.deletingUserId = "";
      renderTeacherApp();
      alert("Lỗi khi xoá tài khoản: " + (err && err.message ? err.message : "Không xác định"));
    }
  }

  // ======================================================================
  // FILTERING & SCOPED STUDENT METRICS
  // ======================================================================
  function matchesClassFilter(clsName) {
    if (tState.filterClass === "all") return true;
    if (tState.filterClass === "unassigned") return !clsName;
    return clsName === tState.filterClass;
  }

  function hasAnyFeedbackOrReview(sub) {
    if (sub.kind === "listening") return true; // Listening is auto-graded, no teacher feedback required
    if (sub.teacherFeedback || sub.teacherScore) return true;
    if (sub.kind === "speaking" && sub.aiReview && sub.aiReview.status === "ready") return true;
    return false;
  }

  function isUnreadReviewForStudent(sub) {
    if (sub.kind === "speaking") {
      const rev = sub.aiReview;
      if (!rev || rev.status !== "ready" || !rev.review_json) return false;
      const relMs = rev.release_at ? new Date(rev.release_at).getTime() : 0;
      return relMs > 0 && relMs <= Date.now() && !rev.student_seen_at;
    }
    return false;
  }

  function matchesSubmissionFilters(sub, includeStatus) {
    if (tState.filterSkill !== "all" && sub.kind !== tState.filterSkill) return false;
    if (tState.filterItem !== "all") {
      if (sub.kind === "listening" && sub.exerciseId !== tState.filterItem) return false;
      if (sub.kind === "speaking" && sub.topicId !== tState.filterItem) return false;
    }
    if (includeStatus) {
      if (tState.filterStatus === "unread_review" && !isUnreadReviewForStudent(sub)) return false;
      if (tState.filterStatus === "ungraded" && hasAnyFeedbackOrReview(sub)) return false;
      if (tState.filterStatus === "graded" && !hasAnyFeedbackOrReview(sub)) return false;
    }
    return true;
  }

  function getStudentScopedMetrics(studentId) {
    const allLs = tState.listeningByStudentId[studentId] || [];
    const allSp = tState.speakingByStudentId[studentId] || [];
    const matchedLs = allLs.filter(s => matchesSubmissionFilters(s, false));
    const matchedSp = allSp.filter(s => matchesSubmissionFilters(s, false));

    const nowMs = Date.now();
    let releasedCount = 0;
    let seenCount = 0;
    let pendingCount = 0;

    matchedSp.forEach(s => {
      const rev = s.aiReview;
      if (rev && rev.status === "ready" && rev.review_json) {
        const relMs = rev.release_at ? new Date(rev.release_at).getTime() : 0;
        if (relMs > nowMs) pendingCount++;
        else {
          releasedCount++;
          if (rev.student_seen_at) seenCount++;
        }
      } else if (s.aiStatus !== "no_audio") {
        pendingCount++;
      }
    });

    const avgLs = allLs.length > 0
      ? Math.round(allLs.reduce((acc, s) => acc + (s.scorePercent || 0), 0) / allLs.length)
      : null;

    return {
      lsCount: matchedLs.length,
      spCount: matchedSp.length,
      allLsCount: allLs.length,
      allSpCount: allSp.length,
      avgLs,
      matchedTotal: matchedLs.length + matchedSp.length,
      releasedCount,
      seenCount,
      pendingCount
    };
  }

  function getFilteredStudents() {
    return tState.students
      .filter(st => matchesClassFilter(st.className))
      .map(st => ({ ...st, metrics: getStudentScopedMetrics(st.id) }))
      .filter(st => {
        if (tState.filterItem !== "all") return st.metrics.matchedTotal > 0;
        return true;
      });
  }

  function getFilteredSubmissionsForStudent(studentId) {
    const ls = (tState.listeningByStudentId[studentId] || []).filter(s => matchesSubmissionFilters(s, true));
    const sp = (tState.speakingByStudentId[studentId] || []).filter(s => matchesSubmissionFilters(s, true));
    return [...ls, ...sp].sort((a, b) => (b.rawTime || 0) - (a.rawTime || 0));
  }

  function hasActiveFilters() {
    return (
      tState.filterClass !== "all" ||
      tState.filterSkill !== "all" ||
      tState.filterItem !== "all" ||
      (tState.selectedStudentId && tState.filterStatus !== "all")
    );
  }

  // ======================================================================
  // EXPORT EXCEL (.CSV)
  // ======================================================================
  function exportCsvReport() {
    const csvCell = v => {
      let s = String(v == null ? "" : v);
      if (/^[=+\-@]/.test(s)) s = "'" + s;
      return `"${s.replace(/"/g, '""')}"`;
    };
    const rows = [];
    const targetStudents = tState.selectedStudentId
      ? tState.students.filter(s => s.id === tState.selectedStudentId)
      : getFilteredStudents();
    const studentIds = new Set(targetStudents.map(s => s.id));

    const header = [
      "Kỹ năng", "Học viên", "Lớp", "Email", "Bài / Chủ đề",
      "Kết quả / Đánh giá", "Chi tiết / Transcript", "Thời gian nộp",
      "Điểm / Mức đạt GV", "Nhận xét GV"
    ];
    rows.push(header.map(csvCell).join(","));

    tState.listeningSubs
      .filter(s => studentIds.has(s.studentId) && matchesSubmissionFilters(s, Boolean(tState.selectedStudentId)))
      .forEach(s => {
        rows.push([
          "Listening", s.studentName, s.studentClass || "—", s.studentEmail,
          s.exerciseTitle, `${s.correctCount}/${s.totalQuestions} (${s.scorePercent}%)${s.estimatedBand ? ` - ${s.estimatedBand}` : ""}`,
          `Lần nộp #${s.attemptsCount}`, s.submittedAt, s.teacherScore, s.teacherFeedback
        ].map(csvCell).join(","));
      });

    tState.speakingSubs
      .filter(s => studentIds.has(s.studentId) && matchesSubmissionFilters(s, Boolean(tState.selectedStudentId)))
      .forEach(s => {
        rows.push([
          "Speaking Part 1", s.studentName, s.studentClass || "—", s.studentEmail,
          `Đề ${s.topicNumber} - ${s.topicTitle} (Câu ${s.questionNum})`,
          s.evaluatedBand || "Chưa chấm",
          s.transcript, s.submittedAt, s.teacherScore, s.teacherFeedback
        ].map(csvCell).join(","));
      });

    const blob = new Blob(["\uFEFF" + rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bao-cao-ielts-listening-speaking-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // ======================================================================
  // RENDERING COMPONENTS (MATCHES VSTEP SPEAKING STREAMLINED PORTAL)
  // ======================================================================
  function renderClassBadge(className) {
    return className
      ? `<span class="class-badge-pill">${escapeHtml(className)}</span>`
      : `<span class="class-badge-pill unassigned">—</span>`;
  }

  function renderReadReviewBadge(metrics) {
    if (!metrics || (metrics.releasedCount === 0 && metrics.pendingCount === 0)) {
      return `<span class="review-read-pill neutral">Chưa có bài sửa</span>`;
    }
    if (metrics.releasedCount === 0 && metrics.pendingCount > 0) {
      return `<span class="review-read-pill waiting">⏳ Chờ trả (${metrics.pendingCount})</span>`;
    }
    if (metrics.seenCount === metrics.releasedCount) {
      return `<span class="review-read-pill read">✓ Đã đọc (${metrics.seenCount}/${metrics.releasedCount})</span>`;
    }
    if (metrics.seenCount === 0) {
      return `<span class="review-read-pill unread">● Chưa đọc (0/${metrics.releasedCount})</span>`;
    }
    return `<span class="review-read-pill partial">Đã đọc ${metrics.seenCount}/${metrics.releasedCount}</span>`;
  }

  function renderAccountMenuHtml() {
    const displayName = getTeacherDisplayName(tState.teacherEmail);
    const initials = displayName === "admin" ? "AD" : CLOUD.getInitials(displayName);
    return `
      <div class="account-menu-wrap" id="teacher-account-menu-wrap">
        <button
          type="button"
          class="user-account-pill"
          id="btn-toggle-account-menu"
          aria-expanded="${tState.accountMenuOpen ? "true" : "false"}"
          title="Tài khoản quản trị"
        >
          <span class="user-initials">${escapeHtml(initials)}</span>
          <span>${escapeHtml(displayName)}</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
        </button>
        ${
          tState.accountMenuOpen
            ? `
            <div class="account-dropdown" id="teacher-account-dropdown">
              <div class="account-dropdown-meta">
                <div class="account-dropdown-role">${escapeHtml(displayName)}</div>
                <div class="account-dropdown-email">${escapeHtml(tState.teacherEmail || "")}</div>
              </div>
              <button type="button" class="account-logout-item" id="btn-teacher-logout">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                <span>Đăng xuất</span>
              </button>
            </div>
          `
            : ""
        }
      </div>
    `;
  }

  function renderSharedFilterBar(countLabel, isStudentDrilldown) {
    const showReset = hasActiveFilters();

    let itemSelectHtml = "";
    if (tState.filterSkill === "listening") {
      itemSelectHtml = `
        <select id="sel-filter-item" class="form-input teacher-filter-item" aria-label="Lọc theo bài nghe">
          <option value="all" ${tState.filterItem === "all" ? "selected" : ""}>Tất cả bài nghe (${EXERCISES.length})</option>
          ${EXERCISES.map(ex => `<option value="${escapeHtml(ex.id)}" ${tState.filterItem === ex.id ? "selected" : ""}>${escapeHtml(ex.shortTitle)}</option>`).join("")}
        </select>
      `;
    } else if (tState.filterSkill === "speaking") {
      itemSelectHtml = `
        <select id="sel-filter-item" class="form-input teacher-filter-item" aria-label="Lọc theo chủ đề Speaking">
          <option value="all" ${tState.filterItem === "all" ? "selected" : ""}>Tất cả chủ đề Part 1 (${SP_TOPICS.length})</option>
          ${SP_TOPICS.map(t => `<option value="${escapeHtml(t.id)}" ${tState.filterItem === t.id ? "selected" : ""}>Đề ${t.number}: ${escapeHtml(t.title)}</option>`).join("")}
        </select>
      `;
    }

    return `
      <div class="teacher-filter-bar">
        <div class="teacher-filter-top">
          <div style="font-size:13.5px;font-weight:700;color:#18181B;">${countLabel}</div>
          ${showReset ? `<button type="button" class="teacher-reset-filter-btn" id="btn-reset-filters">↺ Đặt lại bộ lọc</button>` : ""}
        </div>

        <div class="teacher-filter-controls">
          ${
            !isStudentDrilldown
              ? `
              <select id="sel-filter-class" class="form-input teacher-filter-item" aria-label="Lọc theo lớp">
                <option value="all" ${tState.filterClass === "all" ? "selected" : ""}>Tất cả lớp</option>
                ${CLOUD.CLASS_LIST.map(cls => `<option value="${cls}" ${tState.filterClass === cls ? "selected" : ""}>${cls}</option>`).join("")}
                <option value="unassigned" ${tState.filterClass === "unassigned" ? "selected" : ""}>Chưa chọn lớp</option>
              </select>
            `
              : ""
          }

          <select id="sel-filter-skill" class="form-input teacher-filter-item" aria-label="Lọc theo kỹ năng">
            <option value="all" ${tState.filterSkill === "all" ? "selected" : ""}>Cả 2 kỹ năng</option>
            <option value="listening" ${tState.filterSkill === "listening" ? "selected" : ""}>🎧 Kỹ năng Listening</option>
            <option value="speaking" ${tState.filterSkill === "speaking" ? "selected" : ""}>🎙️ Kỹ năng Speaking</option>
          </select>

          ${itemSelectHtml}

          ${
            isStudentDrilldown
              ? `
              <select id="sel-filter-status" class="form-input teacher-filter-item" aria-label="Lọc theo trạng thái">
                <option value="all" ${tState.filterStatus === "all" ? "selected" : ""}>Mọi trạng thái</option>
                <option value="unread_review" ${tState.filterStatus === "unread_review" ? "selected" : ""}>Bài sửa học viên chưa đọc</option>
                <option value="ungraded" ${tState.filterStatus === "ungraded" ? "selected" : ""}>Chưa có bài sửa / nhận xét</option>
                <option value="graded" ${tState.filterStatus === "graded" ? "selected" : ""}>Đã có bài sửa / nhận xét</option>
              </select>
            `
              : ""
          }
        </div>
      </div>
    `;
  }

  function renderStudentsTableSection() {
    const filteredStudents = getFilteredStudents();
    const filterBarHtml = renderSharedFilterBar(
      `Danh sách học viên (<strong>${filteredStudents.length}</strong> / ${tState.students.length})`,
      false
    );

    if (filteredStudents.length === 0) {
      return `
        ${filterBarHtml}
        <div style="padding:36px 20px;text-align:center;border:2px dashed #D4D4D8;background:#FFFFFF;color:#52525B;border-radius:10px;">
          <p style="font-size:15px;font-weight:700;margin-bottom:4px;">Chưa có học viên nào khớp bộ lọc hiện tại.</p>
        </div>
      `;
    }

    return `
      ${filterBarHtml}
      <div class="teacher-table-wrap">
        <table class="teacher-students-table">
          <thead>
            <tr>
              <th>Học viên</th>
              <th>Lớp</th>
              <th>Tiến độ nộp bài</th>
              <th>Đã đọc bài sửa</th>
              <th style="text-align:right;">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${filteredStudents
              .map(st => {
                const m = st.metrics;
                const progressHtml =
                  tState.filterSkill === "listening"
                    ? `<span class="prog-mini-badge ls">L: ${m.lsCount}/${EXERCISES.length}${m.avgLs !== null ? ` (${m.avgLs}%)` : ""}</span>`
                    : tState.filterSkill === "speaking"
                      ? `<span class="prog-mini-badge sp">S: ${m.spCount}/${spTotalQuestions} câu</span>`
                      : `<div class="prog-pill-row">
                           <span class="prog-mini-badge ls">L ${m.lsCount}/${EXERCISES.length}</span>
                           <span class="prog-mini-badge sp">S ${m.spCount}/${spTotalQuestions}</span>
                         </div>`;

                return `
                  <tr>
                    <td data-label="Học viên">
                      <div class="student-name-with-info">
                        <span class="student-name-text">${escapeHtml(st.name)}</span>
                        <button
                          type="button"
                          class="student-info-icon-btn"
                          data-open-student-info="${escapeHtml(st.id)}"
                          title="Xem thông tin chi tiết học viên"
                          aria-label="Thông tin học viên ${escapeHtml(st.name)}"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="12" r="10"/>
                            <line x1="12" y1="16" x2="12" y2="12"/>
                            <line x1="12" y1="8" x2="12.01" y2="8"/>
                          </svg>
                        </button>
                      </div>
                    </td>
                    <td data-label="Lớp">${renderClassBadge(st.className)}</td>
                    <td data-label="Tiến độ nộp bài">${progressHtml}</td>
                    <td data-label="Đã đọc bài sửa">${renderReadReviewBadge(m)}</td>
                    <td data-label="Thao tác" class="td-actions-right">
                      <button
                        type="button"
                        class="top-pill-btn student-view-subs-btn"
                        data-view-student-subs="${escapeHtml(st.id)}"
                      >
                        <span>Xem bài làm (${m.matchedTotal}) →</span>
                      </button>
                    </td>
                  </tr>
                `;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderListeningCard(sub) {
    const isSec1 = sub.sectionGroup === "section1";
    const badgeStyle = isSec1 ? "color:#92400E;background:#FEF3C7;" : "color:#3730A3;background:#EEF2FF;";
    const bandClass = CLOUD.getBandColorClass(sub.scorePercent);
    const exMeta = exById[sub.exerciseId];
    const cleanTitle = exMeta ? exMeta.shortTitle : sub.exerciseTitle;
    return `
      <div class="submission-review-card" style="border:2px solid #18181B;box-shadow:3px 3px 0px #18181B;border-radius:10px;">
        <div class="submission-review-top">
          <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;">
            <span style="font-size:11.5px;font-weight:800;color:#18181B;background:#FFE55C;border:1px solid #18181B;padding:2px 7px;border-radius:4px;">🎧 Listening</span>
            <span style="font-size:12px;font-weight:700;padding:2px 8px;border-radius:4px;${badgeStyle}">${escapeHtml(cleanTitle)}</span>
            <span class="il-band-pill ${bandClass}" style="font-size:11.5px;padding:2px 8px;">
              ${sub.correctCount}/${sub.totalQuestions} (${sub.scorePercent}%)${sub.estimatedBand ? ` - ${escapeHtml(sub.estimatedBand)}` : ""}
            </span>
          </div>
          <div>
            <span class="submitted-badge">✓ Lần #${sub.attemptsCount} (${escapeHtml(sub.submittedAt || "")})</span>
          </div>
        </div>

        <details class="teacher-details-box">
          <summary>📋 Xem chi tiết câu trả lời (${sub.correctCount}/${sub.totalQuestions} câu đúng)</summary>
          <div style="padding:10px 12px;background:#FFFFFF;">${CLOUD.renderResultsBreakdownHtml(sub.resultsJson)}</div>
        </details>
      </div>
    `;
  }

  function renderSpeakingCard(sub) {
    const rev = sub.aiReview;
    const isGrading = tState.gradingAttemptId === sub.attemptId;
    const isReleasing = tState.releasingAttemptId === sub.attemptId;
    const hasReadyReview = Boolean(rev && rev.status === "ready" && rev.review_json);
    const relMs = rev && rev.release_at ? new Date(rev.release_at).getTime() : 0;
    const isWaitingRelease = hasReadyReview && relMs > Date.now();
    const remain = isWaitingRelease ? CLOUD.formatRemainingTime(rev.release_at) : "";
    const rj = hasReadyReview ? rev.review_json : null;
    const totalFixCount = rj
      ? (Array.isArray(rj.pronunciation_fixes) ? rj.pronunciation_fixes.length : 0) +
        (Array.isArray(rj.language_corrections) ? rj.language_corrections.length : 0) +
        (Array.isArray(rj.idea_expansions) ? rj.idea_expansions.length : 0)
      : 0;

    const transcriptWordCount = String(sub.transcript || "").trim().split(/\s+/).filter(Boolean).length;
    const isNoAudioSubmission =
      sub.aiStatus === "no_audio" ||
      (rev && rev.status === "no_audio") ||
      (!sub.audioPath && !sub.audioUrl && transcriptWordCount < 2);
    const scheduledReleaseMs = sub.aiReleaseAt
      ? new Date(sub.aiReleaseAt).getTime()
      : sub.rawTime
        ? sub.rawTime + RELEASE_HOURS * 3600 * 1000
        : 0;
    const isOverdueUngraded =
      !hasReadyReview && !isNoAudioSubmission && scheduledReleaseMs > 0 && scheduledReleaseMs <= Date.now();

    let statusHtml = `<span style="font-size:12.5px;color:#52525B;">Chưa có bài sửa chi tiết.</span>`;
    if (hasReadyReview && isWaitingRelease) {
      statusHtml = `<span style="font-size:12.5px;font-weight:700;color:#92400E;">⏳ Đã chấm xong - Hẹn trả lúc ${escapeHtml(CLOUD.formatDateTime(rev.release_at))} (còn ${escapeHtml(remain)})</span>`;
    } else if (hasReadyReview) {
      statusHtml = `<span style="font-size:12.5px;font-weight:700;color:#166534;">✅ Đã trả bài sửa (${escapeHtml(CLOUD.formatDateTime(rev.release_at))}) - ${rev.student_seen_at ? "✓ Học viên đã đọc" : "● Học viên chưa đọc"}</span>`;
    } else if (isNoAudioSubmission) {
      statusHtml = `<span style="font-size:12.5px;font-weight:700;color:#B91C1C;">⚠️ Bài nộp thiếu tệp âm thanh &amp; transcript. Nhắc học viên mở Chrome/Safari, bật Micro và nộp lại.</span>`;
    } else if (rev && rev.status === "error") {
      const tries = rev.retry_count || 1;
      const errDetail = rev.error_message ? ` — ${escapeHtml(String(rev.error_message).slice(0, 120))}` : "";
      statusHtml = `<span style="font-size:12.5px;font-weight:700;color:#B45309;">🔄 Đang chờ chấm lại (lần ${tries}/20)${errDetail}</span>`;
    } else if (isOverdueUngraded) {
      statusHtml = `<span style="font-size:12.5px;font-weight:700;color:#B91C1C;">⚠️ Đã quá hạn ${RELEASE_HOURS} tiếng — bấm “Tạo bài sửa” để chấm ngay.</span>`;
    } else if (sub.aiStatus === "pending" || sub.aiStatus === "pending_retry" || sub.aiStatus === "grading") {
      statusHtml = `<span style="font-size:12.5px;font-weight:700;color:#92400E;">⏳ Đang trong hàng đợi chấm bài (trả sau ${RELEASE_HOURS} tiếng).</span>`;
    }

    return `
      <div class="submission-review-card" style="border:2px solid #18181B;box-shadow:3px 3px 0px #18181B;border-radius:10px;">
        <div class="submission-review-top">
          <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;">
            <span style="font-size:11.5px;font-weight:800;color:#9A3412;background:#FED7AA;border:1px solid #18181B;padding:2px 7px;border-radius:4px;">🎙️ Speaking Part 1</span>
            <span style="font-size:12px;font-weight:700;color:#92400E;background:#FEF3C7;padding:2px 8px;border-radius:4px;">
              Đề ${escapeHtml(sub.topicNumber)}: ${escapeHtml(sub.topicTitle)} (Câu ${sub.questionNum})
            </span>
            <span style="font-family:var(--font-mono);font-size:11.5px;font-weight:700;color:#27272A;background:#F4F4F5;padding:2px 8px;border-radius:4px;">
              ${formatDuration(sub.durationSec)}
            </span>
            ${
              sub.evaluatedBand
                ? `<span class="ai-band-badge ${CLOUD.getBandToneClass ? CLOUD.getBandToneClass(sub.evaluatedBand) : "band-achieved"}">${escapeHtml(sub.evaluatedBand)}</span>`
                : ""
            }
          </div>
          <div>
            <span class="submitted-badge">✓ Đã nộp (${escapeHtml(sub.submittedAt || "")})</span>
          </div>
        </div>

        <div style="font-size:15px;font-weight:700;color:#18181B;margin-bottom:10px;">
          Câu hỏi: “${escapeHtml(sub.prompt)}”
        </div>

        <div style="margin-bottom:10px;">
          ${
            sub.audioUrl
              ? `
                <div class="teacher-audio-wrap">
                  <audio
                    controls
                    preload="metadata"
                    src="${escapeHtml(sub.audioUrl)}"
                    data-audio-url="${escapeHtml(sub.audioUrl)}"
                    data-audio-path="${escapeHtml(sub.audioPath || "")}"
                    data-expected-sec="${Number(sub.durationSec) || 0}"
                    class="student-audio-player"
                  ></audio>
                  <div class="audio-diag-note" style="display:none;font-size:12px;color:#B45309;background:#FFFBEB;border:1px solid #FDE68A;border-radius:6px;padding:6px 10px;margin:4px 0 8px;"></div>
                </div>
              `
              : sub.audioPath
                ? tState.signingAudioStudentId === sub.studentId
                  ? `<div style="font-size:12.5px;color:#52525B;margin-bottom:6px;"><em>⏳ Đang tải tệp âm thanh...</em></div>`
                  : `<div style="font-size:12.5px;color:#B45309;margin-bottom:6px;"><em>(Có tệp âm thanh — thử bấm Làm mới nếu chưa hiện)</em></div>`
                : `<div style="font-size:12.5px;color:#71717A;margin-bottom:6px;"><em>(Không có tệp âm thanh đính kèm)</em></div>`
          }

          <div class="transcript-result-box">
            <div class="transcript-box-header">
              <span class="transcript-box-label">
                ${
                  hasReadyReview && sub.transcriptSource === "browser_fallback"
                    ? `⚠️ Transcript trình duyệt (Bản #${sub.takeNum}, ${formatDuration(sub.durationSec)})`
                    : hasReadyReview
                      ? `Transcript từ file ghi âm (nghe trực tiếp từ audio, Bản #${sub.takeNum}, ${formatDuration(sub.durationSec)})`
                      : `Transcript sơ bộ từ trình duyệt (Bản #${sub.takeNum}, ${formatDuration(sub.durationSec)})`
                }
              </span>
            </div>
            ${
              hasReadyReview && sub.transcriptSource === "browser_fallback" && sub.audioFallbackReason
                ? `<div style="font-size:12px;color:#B45309;background:#FFFBEB;border:1px solid #FDE68A;border-radius:6px;padding:6px 10px;margin-bottom:8px;">⚠️ ${escapeHtml(String(sub.audioFallbackReason).replace(/\bAI\s+chấm\b/gi, "tạm chấm").replace(/\bAI\b/g, "hệ thống"))}</div>`
                : ""
            }
            <p class="transcript-text-content">${sub.transcript ? `“${escapeHtml(sub.transcript)}”` : "<em>(Chưa có transcript)</em>"}</p>
            ${
              hasReadyReview &&
              sub.transcriptSource !== "browser_fallback" &&
              sub.browserTranscript &&
              sub.browserTranscript.trim() !== String(sub.transcript || "").trim()
                ? `<p style="font-size:11.5px;color:#71717A;margin:6px 0 0;border-top:1px dashed #E4E4E7;padding-top:6px;"><strong>Transcript trình duyệt gốc:</strong> “${escapeHtml(sub.browserTranscript)}”</p>`
                : ""
            }
          </div>
        </div>

        <div class="teacher-ai-bar">
          <div>${statusHtml}</div>
          <div class="teacher-ai-actions">
            ${
              isWaitingRelease
                ? `<button type="button" class="top-pill-btn yellow" data-release-now="${escapeHtml(sub.attemptId)}" ${isReleasing ? "disabled" : ""}>
                    ${isReleasing ? "Đang trả..." : "⚡ Trả bài sửa ngay"}
                  </button>`
                : ""
            }
            <button type="button" class="top-pill-btn" data-ai-grade="${escapeHtml(sub.attemptId)}" ${isGrading || isNoAudioSubmission ? "disabled" : ""}>
              ${isGrading ? "⏳ Đang chấm..." : hasReadyReview ? "↻ Chấm lại" : "✨ Tạo bài sửa"}
            </button>
            <button
              type="button"
              class="top-pill-btn"
              style="color:#B91C1C;border-color:#FCA5A5;background:#FEF2F2;"
              data-delete-submission="${escapeHtml(sub.attemptId)}"
              ${tState.deletingAttemptId === sub.attemptId ? "disabled" : ""}
              title="Xoá bài nộp câu này để học viên làm lại"
            >
              ${tState.deletingAttemptId === sub.attemptId ? "Đang xoá..." : "🗑️ Xoá bài nộp"}
            </button>
          </div>
        </div>

        ${
          hasReadyReview
            ? `
              <details class="teacher-ai-details">
                <summary>
                  📝 Xem chi tiết bài sửa (${totalFixCount} mục góp ý${sub.evaluatedBand ? ` - ${escapeHtml(sub.evaluatedBand)}` : ""})
                </summary>
                ${CLOUD.renderSpeakingReviewHtml(sub.transcript || "", rj, {
                  targetLevel: rev.target_level || sub.targetLevel,
                  isTeacherView: true,
                  studentClass: sub.studentClass
                })}
              </details>
            `
            : ""
        }

        <div class="grade-row">
          <input
            type="text"
            class="form-input grade-score-input"
            placeholder="Band GV (VD: Band 6.5)"
            value="${escapeHtml(sub.teacherScore)}"
            id="inp-sp-score-${escapeHtml(sub.attemptId)}"
          />
          <input
            type="text"
            class="form-input grade-fb-input"
            placeholder="Nhận xét thêm của Giáo viên..."
            value="${escapeHtml(sub.teacherFeedback)}"
            id="inp-sp-fb-${escapeHtml(sub.attemptId)}"
          />
          <button type="button" class="save-grade-btn" data-save-sp-grade="${escapeHtml(sub.attemptId)}">
            ${tState.savedToastId === sub.attemptId ? "✓ Đã lưu!" : "Lưu nhận xét"}
          </button>
        </div>
      </div>
    `;
  }

  function renderStudentSubmissionsSection(studentObj) {
    const studentSubs = getFilteredSubmissionsForStudent(studentObj.id);
    const totalLs = (tState.listeningByStudentId[studentObj.id] || []).length;
    const totalSp = (tState.speakingByStudentId[studentObj.id] || []).length;

    return `
      <div class="student-drilldown-bar">
        <div class="student-drilldown-left">
          <button type="button" class="nb-back-btn" id="btn-back-to-students">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            <span>Danh sách học viên</span>
          </button>

          <div class="student-drilldown-meta">
            <span style="font-size:15.5px;font-weight:800;color:#18181B;">${escapeHtml(studentObj.name)}</span>
            ${renderClassBadge(studentObj.className)}
            <button
              type="button"
              class="student-info-icon-btn"
              data-open-student-info="${escapeHtml(studentObj.id)}"
              title="Thông tin học viên"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="16" x2="12" y2="12"/>
                <line x1="12" y1="8" x2="12.01" y2="8"/>
              </svg>
            </button>
          </div>
        </div>

        <div class="drilldown-skill-pills">
          <button type="button" class="drilldown-skill-pill ${tState.filterSkill === "all" ? "active" : ""}" data-quick-skill="all">Tất cả (${totalLs + totalSp})</button>
          <button type="button" class="drilldown-skill-pill ${tState.filterSkill === "listening" ? "active" : ""}" data-quick-skill="listening">🎧 Listening (${totalLs})</button>
          <button type="button" class="drilldown-skill-pill ${tState.filterSkill === "speaking" ? "active" : ""}" data-quick-skill="speaking">🎙️ Speaking (${totalSp})</button>
        </div>
      </div>

      ${renderSharedFilterBar(
        `Bài làm của <strong>${escapeHtml(studentObj.name)}</strong> (<strong>${studentSubs.length}</strong> bài)`,
        true
      )}

      ${
        studentSubs.length === 0
          ? `
          <div style="padding:36px 20px;text-align:center;border:2px dashed #D4D4D8;background:#FFFFFF;color:#52525B;border-radius:10px;">
            <p style="font-size:15px;font-weight:700;margin-bottom:4px;">Học viên chưa có bài nộp nào khớp bộ lọc.</p>
          </div>
        `
          : studentSubs
              .map(sub => (sub.kind === "listening" ? renderListeningCard(sub) : renderSpeakingCard(sub)))
              .join("")
      }
    `;
  }

  function renderStudentInfoModal() {
    if (!tState.infoModalStudentId) return "";
    const st = tState.students.find(s => s.id === tState.infoModalStudentId);
    if (!st) return "";

    const m = getStudentScopedMetrics(st.id);
    const cachedVocab = tState.vocabCacheByStudentId[st.id];
    const isLoadingVocab = tState.loadingVocabStudentId === st.id && !cachedVocab;
    const vocabItems = Array.isArray(cachedVocab) ? cachedVocab : [];
    const vocabCountText = isLoadingVocab ? "Đang tải..." : `<strong>${vocabItems.length}</strong> từ Speaking đã lưu`;

    return `
      <div class="modal-backdrop" id="student-info-backdrop">
        <div class="modal-panel student-info-modal-panel" onclick="event.stopPropagation()">
          <div class="modal-header" style="background:#FAF8F3;">
            <div>
              <h2 style="font-size:16.5px;font-weight:900;color:#18181B;">Thông tin học viên</h2>
            </div>
            <button type="button" class="close-modal-btn" id="btn-close-student-info">✕</button>
          </div>

          <div class="modal-body">
            <div class="student-info-list">
              <div class="student-info-row">
                <span class="student-info-label">Họ và tên</span>
                <span class="student-info-value">
                  <strong>${escapeHtml(st.name)}</strong>
                  ${st.className ? ` ${renderClassBadge(st.className)}` : ""}
                </span>
              </div>
              <div class="student-info-row">
                <span class="student-info-label">Địa chỉ Email</span>
                <span class="student-info-value" style="word-break:break-all;">${escapeHtml(st.email || "—")}</span>
              </div>
              <div class="student-info-row">
                <span class="student-info-label">Tiến độ Listening</span>
                <span class="student-info-value"><strong>${m.allLsCount}</strong> / ${EXERCISES.length} bài${m.avgLs !== null ? ` (TB ${m.avgLs}%)` : ""}</span>
              </div>
              <div class="student-info-row">
                <span class="student-info-label">Tiến độ Speaking</span>
                <span class="student-info-value"><strong>${m.allSpCount}</strong> / ${spTotalQuestions} câu Part 1</span>
              </div>
              <div class="student-info-row">
                <span class="student-info-label">Hoạt động gần nhất</span>
                <span class="student-info-value">${escapeHtml(st.lastActiveAt || "—")}</span>
              </div>
              <div class="student-info-row">
                <span class="student-info-label">Kho từ vựng</span>
                <span class="student-info-value">${vocabCountText}</span>
              </div>
            </div>

            ${
              vocabItems.length > 0
                ? `
                <details class="student-vocab-peek">
                  <summary>Xem danh sách từ vựng đã lưu (${vocabItems.length})</summary>
                  <div class="student-vocab-peek-list">
                    ${vocabItems
                      .slice(0, 40)
                      .map(v => `<div class="student-vocab-peek-item"><strong>${escapeHtml(v.word)}</strong>${v.meaning ? ` — <span>${escapeHtml(v.meaning)}</span>` : ""}</div>`)
                      .join("")}
                  </div>
                </details>
              `
                : ""
            }

            <div class="student-info-danger-box">
              <button
                type="button"
                class="btn-danger-outline"
                style="width:100%;justify-content:center;height:38px;"
                data-delete-student="${escapeHtml(st.id)}"
                data-delete-student-name="${escapeHtml(st.name)}"
                data-delete-student-email="${escapeHtml(st.email)}"
                ${tState.deletingUserId === st.id ? "disabled" : ""}
              >
                ${tState.deletingUserId === st.id ? "Đang xoá tài khoản..." : "🗑️ Xoá tài khoản học viên"}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderTeacherDashboard() {
    const totalLs = tState.listeningSubs.length;
    const totalSp = tState.speakingSubs.length;
    const totalSubmitted = totalLs + totalSp;
    const totalUngraded = tState.speakingSubs.filter(s => !hasAnyFeedbackOrReview(s)).length;

    const pendingAiCount = tState.speakingSubs.filter(s => {
      if (s.aiReview && (s.aiReview.status === "ready" || s.aiReview.status === "no_audio")) return false;
      if (s.aiStatus === "no_audio") return false;
      const wc = String(s.transcript || "").trim().split(/\s+/).filter(Boolean).length;
      if (!s.audioPath && !s.audioUrl && wc < 2) return false;
      return true;
    }).length;

    const selectedStudentObj = tState.selectedStudentId
      ? tState.students.find(s => s.id === tState.selectedStudentId)
      : null;

    return `
      <div class="home-shell">
        <header class="dt-topbar teacher-clean-topbar">
          <div class="dt-topbar-inner">
            <div class="dt-topbar-left-group">
              <button type="button" class="ej-sb-logo-btn" id="btn-brand-reset-view" title="Về danh sách học viên">
                <span class="ej-sb-logo-badge">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                </span>
                <div class="ej-sb-logo-text">
                  <span class="ej-sb-logo-main">IELTS Basic</span>
                  <span class="ej-sb-logo-sub">IELTS with Mr. Tung</span>
                </div>
              </button>
            </div>

            <div class="dt-topbar-right-group teacher-topbar-right">
              <a href="./index.html?mode=practice" class="top-pill-btn" style="text-decoration:none;" title="Xem giao diện luyện tập của học viên">
                <span>← <span class="topbar-vocab-label-full">Trang học</span></span>
              </a>

              ${
                pendingAiCount > 0 && !tState.speakingNotice
                  ? `<button type="button" class="top-pill-btn yellow" id="btn-flush-queue" ${tState.flushingQueue ? "disabled" : ""}>
                      <span>${tState.flushingQueue ? escapeHtml(tState.flushProgressLabel || "⏳ Đang chấm...") : `🔄 Chấm chờ (${pendingAiCount})`}</span>
                    </button>`
                  : ""
              }

              <button type="button" class="top-pill-btn" id="btn-refresh-data" title="Làm mới dữ liệu">
                <span>${tState.loading ? "⏳" : "↻"} <span class="topbar-vocab-label-full">Làm mới</span></span>
              </button>

              <button type="button" class="top-pill-btn yellow" id="btn-export-csv" title="Xuất báo cáo Excel (.csv)">
                <span>📊 <span class="topbar-vocab-label-full">Xuất Excel</span></span>
              </button>

              ${renderAccountMenuHtml()}
            </div>
          </div>
        </header>

        <main class="home-container teacher-compact-container">
          ${tState.dbError ? `<div style="padding:12px 16px;border:2px solid #DC2626;background:#FEF2F2;color:#B91C1C;font-size:13.5px;font-weight:700;margin-bottom:16px;border-radius:8px;">⚠️ ${escapeHtml(tState.dbError)}</div>` : ""}
          ${tState.speakingNotice ? `<div style="padding:12px 16px;border:2px solid #D97706;background:#FFFBEB;color:#92400E;font-size:13px;font-weight:600;margin-bottom:16px;border-radius:8px;">💡 ${escapeHtml(tState.speakingNotice)}</div>` : ""}

          <div class="teacher-stats-grid teacher-stats-3col">
            <div class="teacher-stat-card">
              <div class="teacher-stat-label">Tổng số học viên</div>
              <div class="teacher-stat-value">${tState.students.length}</div>
            </div>
            <div class="teacher-stat-card">
              <div class="teacher-stat-label">Bài đã nộp chính thức</div>
              <div class="teacher-stat-value" style="color:#15803D;">${totalSubmitted}</div>
              <div class="teacher-stat-sub">Listening ${totalLs} | Speaking ${totalSp}</div>
            </div>
            <div class="teacher-stat-card">
              <div class="teacher-stat-label">Bài chờ chấm / nhận xét</div>
              <div class="teacher-stat-value" style="color:#B45309;">${totalUngraded}</div>
            </div>
          </div>

          ${
            selectedStudentObj
              ? renderStudentSubmissionsSection(selectedStudentObj)
              : renderStudentsTableSection()
          }
        </main>
      </div>
      ${renderStudentInfoModal()}
    `;
  }

  function renderUnauthorizedView() {
    return `
      <div class="auth-wrapper">
        <div class="auth-card-box">
          <div style="margin-bottom:10px;"><span class="auth-badge-tag red">KHÔNG CÓ QUYỀN TRUY CẬP</span></div>
          <h1 style="font-size:21px;font-weight:900;color:#18181B;margin-bottom:8px;">Tài khoản không phải Giáo viên</h1>
          <p style="font-size:13.5px;color:#52525B;line-height:1.55;margin-bottom:16px;">
            Tài khoản <strong>${escapeHtml(tState.unauthorizedEmail)}</strong> chưa có trong danh sách bảng <code>public.teachers</code> trên Supabase.
          </p>
          <button type="button" class="form-submit-btn" id="btn-teacher-logout">Đăng xuất &amp; Đăng nhập tài khoản Giáo viên →</button>
          <a href="./index.html" style="display:block;text-align:center;margin-top:10px;font-size:12.5px;font-weight:600;color:#71717A;text-decoration:none;">← Quay về trang luyện tập học viên</a>
        </div>
      </div>
    `;
  }

  function renderTeacherLogin() {
    return `
      <div class="auth-wrapper">
        <div class="auth-card-box">
          <div style="margin-bottom:10px;"><span class="auth-badge-tag green">IELTS BASIC - QUẢN LÝ HỌC VIÊN</span></div>
          <h1 style="font-size:22px;font-weight:900;color:#18181B;margin-bottom:6px;">Đăng nhập Quản trị Giáo viên</h1>
          <p style="font-size:13.5px;color:#52525B;line-height:1.55;margin-bottom:16px;">
            Đăng nhập bằng tài khoản <strong>Gmail Giáo viên</strong> để quản lý học viên, bài nghe Listening và bài nói Speaking Part 1.
          </p>
          ${tState.authError ? `<div style="padding:8px 12px;border:1.5px solid #DC2626;background:#FEF2F2;color:#B91C1C;font-size:12.5px;font-weight:700;margin-bottom:12px;">⚠️ ${escapeHtml(tState.authError)}</div>` : ""}
          <button type="button" class="google-auth-btn" id="btn-teacher-google-login" ${tState.loading ? "disabled" : ""}>
            ${CLOUD.renderGoogleIconSvg(19)}
            <span>${tState.loading ? "Đang xác thực quyền Giáo viên..." : "Đăng nhập Giáo viên bằng Google"}</span>
          </button>
          <div class="auth-or-divider"><span>Hoặc đăng nhập Email Giáo viên</span></div>
          <form id="teacher-cloud-email-form" onsubmit="return false;">
            <div class="form-field">
              <label class="form-label" for="inp-teacher-email">Email Giáo viên</label>
              <input type="email" id="inp-teacher-email" class="form-input" placeholder="giaovien@gmail.com" required />
            </div>
            <div class="form-field">
              <label class="form-label" for="inp-teacher-pass">Mật khẩu</label>
              <input type="password" id="inp-teacher-pass" class="form-input" placeholder="Nhập mật khẩu..." required />
            </div>
            <button type="submit" class="form-submit-btn" ${tState.loading ? "disabled" : ""}>Đăng nhập trang Giáo viên →</button>
          </form>
          <a href="./index.html" style="display:block;text-align:center;margin-top:12px;font-size:12.5px;font-weight:600;color:#71717A;text-decoration:none;">← Quay về trang học viên</a>
        </div>
      </div>
    `;
  }

  function renderTeacherApp() {
    const root = document.getElementById("teacher-app");
    if (!root) return;
    revokeActiveAudioBlobUrls();
    if (tState.unauthorizedEmail) root.innerHTML = renderUnauthorizedView();
    else if (tState.authenticated) root.innerHTML = renderTeacherDashboard();
    else root.innerHTML = renderTeacherLogin();
    bindTeacherEvents();
  }

  // ======================================================================
  // EVENT BINDING
  // ======================================================================
  function bindTeacherEvents() {
    const btnGoogle = document.getElementById("btn-teacher-google-login");
    if (btnGoogle) {
      btnGoogle.onclick = async () => {
        tState.loading = true;
        tState.authError = "";
        renderTeacherApp();
        const { error } = await CLOUD.signInWithGoogle();
        if (error) {
          tState.loading = false;
          tState.authError = "Lỗi đăng nhập Google: " + error.message;
          renderTeacherApp();
        }
      };
    }

    const cloudEmailForm = document.getElementById("teacher-cloud-email-form");
    if (cloudEmailForm) {
      cloudEmailForm.onsubmit = async e => {
        e.preventDefault();
        const client = CLOUD.getClient();
        if (!client) { tState.authError = "Chưa cấu hình kết nối Supabase."; renderTeacherApp(); return; }
        const email = (document.getElementById("inp-teacher-email").value || "").trim().toLowerCase();
        const password = (document.getElementById("inp-teacher-pass").value || "").trim();
        tState.loading = true;
        tState.authError = "";
        renderTeacherApp();
        const { data, error } = await client.auth.signInWithPassword({ email, password });
        if (error || !data || !data.user) {
          tState.loading = false;
          tState.authError = "Email hoặc mật khẩu chưa đúng.";
          renderTeacherApp();
          return;
        }
        await verifyAndLoadCloudTeacher(data.user);
      };
    }

    const btnToggleAcc = document.getElementById("btn-toggle-account-menu");
    if (btnToggleAcc) {
      btnToggleAcc.onclick = e => {
        e.stopPropagation();
        tState.accountMenuOpen = !tState.accountMenuOpen;
        renderTeacherApp();
      };
    }

    const btnLogout = document.getElementById("btn-teacher-logout");
    if (btnLogout) {
      btnLogout.onclick = async () => {
        const client = CLOUD.getClient();
        if (client && !tState.localPreviewMode) { try { await client.auth.signOut(); } catch (e) {} }
        tState.authenticated = false;
        tState.unauthorizedEmail = "";
        tState.teacherEmail = "";
        tState.teacherUserId = "";
        tState.accountMenuOpen = false;
        renderTeacherApp();
      };
    }

    const btnBrandReset = document.getElementById("btn-brand-reset-view");
    if (btnBrandReset) {
      btnBrandReset.onclick = () => {
        tState.selectedStudentId = "";
        tState.filterStatus = "all";
        renderTeacherApp();
      };
    }

    const btnBackStudents = document.getElementById("btn-back-to-students");
    if (btnBackStudents) {
      btnBackStudents.onclick = () => {
        tState.selectedStudentId = "";
        tState.filterStatus = "all";
        renderTeacherApp();
      };
    }

    const btnRefresh = document.getElementById("btn-refresh-data");
    if (btnRefresh) btnRefresh.onclick = () => refreshCloudDashboardData();

    const btnExportCsv = document.getElementById("btn-export-csv");
    if (btnExportCsv) btnExportCsv.onclick = () => exportCsvReport();

    const btnFlushQueue = document.getElementById("btn-flush-queue");
    if (btnFlushQueue) btnFlushQueue.onclick = () => flushSpeakingQueue();

    const btnResetFilters = document.getElementById("btn-reset-filters");
    if (btnResetFilters) {
      btnResetFilters.onclick = () => {
        tState.filterClass = "all";
        tState.filterSkill = "all";
        tState.filterItem = "all";
        tState.filterStatus = "all";
        renderTeacherApp();
      };
    }

    const selClass = document.getElementById("sel-filter-class");
    if (selClass) selClass.onchange = e => { tState.filterClass = e.target.value; renderTeacherApp(); };

    const selSkill = document.getElementById("sel-filter-skill");
    if (selSkill) {
      selSkill.onchange = e => {
        tState.filterSkill = e.target.value;
        tState.filterItem = "all";
        renderTeacherApp();
      };
    }

    const selItem = document.getElementById("sel-filter-item");
    if (selItem) selItem.onchange = e => { tState.filterItem = e.target.value; renderTeacherApp(); };

    const selStatus = document.getElementById("sel-filter-status");
    if (selStatus) selStatus.onchange = e => { tState.filterStatus = e.target.value; renderTeacherApp(); };

    document.querySelectorAll("[data-quick-skill]").forEach(btn => {
      btn.onclick = () => {
        tState.filterSkill = btn.getAttribute("data-quick-skill");
        tState.filterItem = "all";
        renderTeacherApp();
      };
    });

    document.querySelectorAll("[data-view-student-subs]").forEach(btn => {
      btn.onclick = () => {
        const sid = btn.getAttribute("data-view-student-subs");
        tState.selectedStudentId = sid;
        tState.filterStatus = "all";
        renderTeacherApp();
        ensureSignedUrlsForStudent(sid);
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
    });

    document.querySelectorAll("[data-open-student-info]").forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        openStudentInfoModal(btn.getAttribute("data-open-student-info"));
      };
    });

    const infoBackdrop = document.getElementById("student-info-backdrop");
    if (infoBackdrop) infoBackdrop.onclick = () => { tState.infoModalStudentId = ""; renderTeacherApp(); };
    const btnCloseInfo = document.getElementById("btn-close-student-info");
    if (btnCloseInfo) btnCloseInfo.onclick = () => { tState.infoModalStudentId = ""; renderTeacherApp(); };

    document.querySelectorAll("[data-delete-student]").forEach(btn => {
      btn.onclick = () => {
        deleteStudentAccount(
          btn.getAttribute("data-delete-student"),
          btn.getAttribute("data-delete-student-name"),
          btn.getAttribute("data-delete-student-email")
        );
      };
    });

    document.querySelectorAll("[data-save-ls-grade]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute("data-save-ls-grade");
        const s = document.getElementById("inp-ls-score-" + id);
        const f = document.getElementById("inp-ls-fb-" + id);
        saveListeningGrade(id, s ? s.value.trim() : "", f ? f.value.trim() : "");
      };
    });

    document.querySelectorAll("[data-save-sp-grade]").forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute("data-save-sp-grade");
        const s = document.getElementById("inp-sp-score-" + id);
        const f = document.getElementById("inp-sp-fb-" + id);
        saveSpeakingGrade(id, s ? s.value.trim() : "", f ? f.value.trim() : "");
      };
    });

    document.querySelectorAll("[data-ai-grade]").forEach(btn => {
      btn.onclick = () => triggerSpeakingAiGrade(btn.getAttribute("data-ai-grade"));
    });

    document.querySelectorAll("[data-release-now]").forEach(btn => {
      btn.onclick = () => releaseSpeakingReviewNow(btn.getAttribute("data-release-now"));
    });

    document.querySelectorAll("[data-delete-submission]").forEach(btn => {
      btn.onclick = () => deleteSpeakingSubmissionForRetry(btn.getAttribute("data-delete-submission"));
    });

    bindTeacherAudioRecovery();
  }

  // ======================================================================
  // AUDIO PLAYBACK AUTO-REPAIR & DIAGNOSTICS (PORTED FROM VSTEP SPEAKING)
  // ======================================================================
  const activeAudioBlobUrls = new Set();

  function revokeActiveAudioBlobUrls() {
    activeAudioBlobUrls.forEach(u => {
      try { URL.revokeObjectURL(u); } catch (_e) {}
    });
    activeAudioBlobUrls.clear();
  }

  function detectAudioContainerAndOffset(u8) {
    if (!u8 || u8.length < 12) return { mime: "", offset: 0 };
    if (u8[0] === 0x1a && u8[1] === 0x45 && u8[2] === 0xdf && u8[3] === 0xa3) {
      return { mime: "audio/webm", offset: 0 };
    }
    const box4 = String.fromCharCode(u8[4], u8[5], u8[6], u8[7]);
    if (
      box4 === "ftyp" ||
      box4 === "styp" ||
      box4 === "moof" ||
      box4 === "moov" ||
      box4 === "mdat" ||
      box4 === "wide" ||
      box4 === "free"
    ) {
      return { mime: "audio/mp4", offset: 0 };
    }
    if (u8[0] === 0x4f && u8[1] === 0x67 && u8[2] === 0x67 && u8[3] === 0x53) return { mime: "audio/ogg", offset: 0 };
    if (u8[0] === 0x52 && u8[1] === 0x49 && u8[2] === 0x46 && u8[3] === 0x46) return { mime: "audio/wav", offset: 0 };
    if (u8[0] === 0x66 && u8[1] === 0x4c && u8[2] === 0x61 && u8[3] === 0x43) return { mime: "audio/flac", offset: 0 };
    if ((u8[0] === 0x49 && u8[1] === 0x44 && u8[2] === 0x33) || (u8[0] === 0xff && (u8[1] & 0xe0) === 0xe0)) {
      return { mime: "audio/mpeg", offset: 0 };
    }

    const scanMax = Math.min(u8.length - 8, 262144);
    for (let i = 1; i <= scanMax; i++) {
      if (u8[i] === 0x1a && u8[i + 1] === 0x45 && u8[i + 2] === 0xdf && u8[i + 3] === 0xa3) {
        return { mime: "audio/webm", offset: i };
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
        return { mime: "audio/mp4", offset: i - 4 };
      }
    }
    return { mime: "", offset: 0 };
  }

  function audioBufferToWavBlob(audioBuffer) {
    const numCh = Math.min(audioBuffer.numberOfChannels || 1, 2);
    const sampleRate = audioBuffer.sampleRate || 44100;
    const length = audioBuffer.length;
    const bytesPerSample = 2;
    const blockAlign = numCh * bytesPerSample;
    const dataSize = length * blockAlign;
    const ab = new ArrayBuffer(44 + dataSize);
    const view = new DataView(ab);
    const writeStr = (off, s) => {
      for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
    };
    writeStr(0, "RIFF");
    view.setUint32(4, 36 + dataSize, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numCh, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, 16, true);
    writeStr(36, "data");
    view.setUint32(40, dataSize, true);
    let offset = 44;
    const channels = [];
    for (let c = 0; c < numCh; c++) channels.push(audioBuffer.getChannelData(c));
    for (let i = 0; i < length; i++) {
      for (let c = 0; c < numCh; c++) {
        const s = Math.max(-1, Math.min(1, channels[c][i]));
        view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        offset += 2;
      }
    }
    return new Blob([ab], { type: "audio/wav" });
  }

  function repairInterleavedWebmBytes(u8, ebmlOff) {
    if (!u8 || ebmlOff < 0 || ebmlOff >= u8.length - 16) return null;
    const clusterOffsets = [];
    for (let i = ebmlOff; i <= u8.length - 12; i++) {
      if (u8[i] === 0x1f && u8[i + 1] === 0x43 && u8[i + 2] === 0xb6 && u8[i + 3] === 0x75) {
        clusterOffsets.push(i);
      }
    }
    if (clusterOffsets.length < 2) {
      return ebmlOff > 0 ? u8.slice(ebmlOff) : null;
    }

    const parseCluster = (start, end) => {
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
      const blocks = [];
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

    const clusters = [];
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

    const outParts = [u8.slice(ebmlOff, clusters[0].start)];
    let expectedMinTc = clusters[0].tc;
    let expectedEndTc = clusters[0].tc;
    for (let i = 0; i < clusters.length; i++) {
      const c = clusters[i];
      const isSequential =
        i === 0 || (c.tc >= expectedMinTc && c.tc >= expectedEndTc - 500 && c.tc - expectedEndTc <= 10000);
      if (isSequential) {
        outParts.push(c.headerBytes);
        let lastRel = -1;
        for (let j = 0; j < c.blocks.length; j++) {
          const blk = c.blocks[j];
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
            for (let j = 0; j < nextC.blocks.length; j++) {
              const fBlk = nextC.blocks[j];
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
    for (let i = 0; i < outParts.length; i++) {
      out.set(outParts[i], pos);
      pos += outParts[i].length;
    }
    return out;
  }

  function buildForceDownloadUrl(signedUrl, fileName) {
    if (!signedUrl) return "";
    const sep = signedUrl.includes("?") ? "&" : "?";
    return `${signedUrl}${sep}download=${encodeURIComponent(fileName || "recording.webm")}`;
  }

  function bindTeacherAudioRecovery() {
    document.querySelectorAll("audio.student-audio-player").forEach(audioEl => {
      const wrap = audioEl.closest(".teacher-audio-wrap");
      const noteEl = wrap ? wrap.querySelector(".audio-diag-note") : null;
      let rawUrl = audioEl.getAttribute("data-audio-url") || "";
      const rawPath = audioEl.getAttribute("data-audio-path") || "";
      const baseName = rawPath ? rawPath.split("/").pop() : "recording.webm";
      let downloadHref = buildForceDownloadUrl(rawUrl, baseName);

      const handleAudioFailure = async () => {
        if (!rawUrl || audioEl.dataset.recovering === "1") return;
        const alreadyTriedBlob = audioEl.dataset.blobTried === "1";

        if (!alreadyTriedBlob) {
          audioEl.dataset.recovering = "1";
          audioEl.dataset.blobTried = "1";
          try {
            let res = await fetch(rawUrl);
            if (!res.ok && (res.status === 400 || res.status === 403) && rawPath && audioEl.dataset.urlRefreshed !== "1") {
              audioEl.dataset.urlRefreshed = "1";
              if (typeof CLOUD.invalidateSignedAudioUrl === "function") {
                CLOUD.invalidateSignedAudioUrl(rawPath);
              }
              const freshMap = await CLOUD.getSignedAudioUrls([rawPath]);
              if (freshMap && freshMap[rawPath]) {
                rawUrl = freshMap[rawPath];
                downloadHref = buildForceDownloadUrl(rawUrl, baseName);
                audioEl.setAttribute("data-audio-url", rawUrl);
                const subItem = tState.speakingSubs.find(s => s.audioPath === rawPath);
                if (subItem) subItem.audioUrl = rawUrl;
                res = await fetch(rawUrl);
              }
            }
            if (!res.ok) {
              audioEl.dataset.recovering = "0";
              if (noteEl) {
                noteEl.style.display = "block";
                noteEl.innerHTML = `⚠️ Không tải được file ghi âm (HTTP ${res.status}). Thử bấm <strong>Làm mới</strong> ở góc trên.`;
              }
              return;
            }
            const serverType = (res.headers.get("content-type") || "").split(";")[0].trim();
            const buf = await res.arrayBuffer();
            const sizeKb = (buf.byteLength / 1024).toFixed(1);
            const fullBytes = new Uint8Array(buf);
            const headHex = Array.from(fullBytes.slice(0, 12))
              .map(b => b.toString(16).padStart(2, "0"))
              .join(" ");
            const detected = detectAudioContainerAndOffset(fullBytes);
            const detectedMime = detected.mime;
            let cleanBuf = detected.offset > 0 ? buf.slice(detected.offset) : buf;
            if (detectedMime === "audio/webm") {
              const deinterleaved = repairInterleavedWebmBytes(fullBytes, detected.offset);
              if (deinterleaved && deinterleaved.byteLength >= 400) {
                cleanBuf = deinterleaved.buffer;
              }
            }
            audioEl.dataset.diagInfo = `${sizeKb} KB · ${detectedMime || serverType || "không rõ"}${detected.offset > 0 ? " · đã tách luồng sạch" : ""} · hex: ${headHex}`;

            if (cleanBuf.byteLength >= 400 && detectedMime) {
              const blobUrl = URL.createObjectURL(new Blob([cleanBuf], { type: detectedMime }));
              activeAudioBlobUrls.add(blobUrl);
              audioEl.dataset.recovering = "0";
              audioEl.src = blobUrl;
              audioEl.load();
              return;
            }

            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx && cleanBuf.byteLength >= 400) {
              let ctx = null;
              try {
                ctx = new AudioCtx();
                const decoded = await ctx.decodeAudioData(cleanBuf.slice(0));
                if (decoded && decoded.duration > 0) {
                  const wavUrl = URL.createObjectURL(audioBufferToWavBlob(decoded));
                  activeAudioBlobUrls.add(wavUrl);
                  audioEl.dataset.recovering = "0";
                  audioEl.src = wavUrl;
                  audioEl.load();
                  return;
                }
              } catch (_decodeErr) {
              } finally {
                if (ctx && typeof ctx.close === "function") {
                  await ctx.close().catch(() => {});
                }
              }
            }

            audioEl.dataset.recovering = "0";
            if (noteEl) {
              noteEl.style.display = "block";
              noteEl.innerHTML = `⚠️ File ghi âm từ máy học viên bị lỗi cấu trúc (${escapeHtml(audioEl.dataset.diagInfo)}${baseName ? ` · ${escapeHtml(baseName)}` : ""}) nên trình duyệt không phát được. <a href="${escapeHtml(downloadHref)}" download="${escapeHtml(baseName)}" style="color:#1D4ED8;font-weight:700;text-decoration:underline;margin-left:4px;">Tải file về máy</a>`;
            }
          } catch (_err) {
            audioEl.dataset.recovering = "0";
            if (noteEl) {
              noteEl.style.display = "block";
              noteEl.innerHTML = `⚠️ Không mở được file ghi âm trên trình duyệt này. <a href="${escapeHtml(downloadHref)}" download="${escapeHtml(baseName)}" style="color:#1D4ED8;font-weight:700;text-decoration:underline;margin-left:4px;">Tải file về máy</a>`;
            }
          }
          return;
        }

        if (noteEl) {
          const info = audioEl.dataset.diagInfo ? ` (${escapeHtml(audioEl.dataset.diagInfo)})` : "";
          noteEl.style.display = "block";
          noteEl.innerHTML = `⚠️ File ghi âm bị lỗi dữ liệu âm thanh${info}. <a href="${escapeHtml(downloadHref)}" download="${escapeHtml(baseName)}" style="color:#1D4ED8;font-weight:700;text-decoration:underline;margin-left:4px;">Tải file về máy</a>`;
        }
      };

      audioEl.addEventListener("error", handleAudioFailure);
      audioEl.addEventListener("loadedmetadata", () => {
        if (noteEl) noteEl.style.display = "none";
        const expectedSec = Number(audioEl.getAttribute("data-expected-sec")) || 0;
        if (
          audioEl.dataset.blobTried !== "1" &&
          /\.webm(\?|$)/i.test(rawPath || rawUrl) &&
          expectedSec > 0 &&
          Number.isFinite(audioEl.duration) &&
          audioEl.duration > expectedSec * 3 + 30
        ) {
          handleAudioFailure();
        }
      });
      if (audioEl.error) {
        handleAudioFailure();
      }
    });
  }

  // ======================================================================
  // BOOTSTRAP
  // ======================================================================
  window.addEventListener("DOMContentLoaded", async () => {
    // Localhost-only preview param strictly for local UI inspection
    const params = new URLSearchParams(window.location.search);
    const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    if (isLocalhost && params.get("preview") === "teacher") {
      tState.localPreviewMode = true;
      tState.authenticated = true;
      tState.teacherEmail = "mtung0208@gmail.com";
      tState.students = [
        { id: "stu-1", name: "Thắm Lê", className: "IELTS Basic", email: "thamle@gmail.com", authProvider: "google", lastActiveAt: "30/11/2026 21:15" },
        { id: "stu-2", name: "Trần Quốc Bảo", className: "IELTS Basic", email: "quocbao@gmail.com", authProvider: "google", lastActiveAt: "30/11/2026 20:40" }
      ];
      tState.listeningSubs = [
        {
          kind: "listening", id: "ls-1", submissionId: "ls-1", studentId: "stu-1",
          studentName: "Thắm Lê", studentClass: "IELTS Basic", studentEmail: "thamle@gmail.com",
          sectionGroup: "section1", exerciseId: "ex-01", exerciseTitle: "Ex 01: Health problems (53.MP3)", trackName: "53.MP3",
          correctCount: 6, totalQuestions: 7, scorePercent: 86, estimatedBand: "Band 8.0", attemptsCount: 1,
          resultsJson: [{ label: "1", userAnswer: "headache", expected: "headache", isCorrect: true }],
          submittedAt: "30/11/2026 21:05", rawTime: Date.now() - 600000, teacherFeedback: "Nghe tốt!", teacherScore: "8.0", studentSeenFeedbackAt: "2026-11-30T14:10:00Z"
        }
      ];
      tState.speakingSubs = [
        {
          kind: "speaking", id: "sp-1", attemptId: "sp-1", studentId: "stu-1",
          studentName: "Thắm Lê", studentClass: "IELTS Basic", studentEmail: "thamle@gmail.com",
          topicId: "topic-home", topicNumber: "01", topicTitle: "Home & Accommodation", topicTitleVi: "Nhà ở & Không gian sống",
          questionId: "home_q6", questionNum: 4, prompt: "What is your favourite room?",
          targetLevel: "B2", takeNum: 2, durationSec: 24, transcript: "My favourite room is definitely my bedroom. It is small, but it is bright and cozy.",
          audioPath: "", audioUrl: "", submittedAt: "30/11/2026 21:12", rawTime: Date.now() - 300000,
          teacherFeedback: "", teacherScore: "", aiStatus: "ready", aiReleaseAt: new Date(Date.now() - 10000).toISOString(),
          evaluatedBand: "Band 6.5",
          aiReview: {
            status: "ready", release_at: new Date(Date.now() - 10000).toISOString(), student_seen_at: null, target_level: "B2",
            review_json: {
              scoring_system: "ielts_speaking_v1",
              criterion_scores: { fluency_coherence: 6, lexical_resource: 7, grammatical_range_accuracy: 6, pronunciation: 7 },
              overall_band: 6.5,
              internal_score: 6.5,
              estimated_band: "Band 6.5",
              suggested_band: "Band 7.5",
              level_assessment: "Diễn đạt mạch lạc, từ vựng linh hoạt cho chủ đề quen thuộc",
              overall_comment: "Bài nói đạt IELTS Band 6.5 với phát âm dễ hiểu và lựa chọn từ vựng tự nhiên. Để lên Band 7.0+, bạn nên mở rộng thêm ví dụ cụ thể và tăng tần suất câu phức chính xác.",
              next_level_tip: "Thêm 1 mệnh đề quan hệ (which/who) hoặc cụm nhượng bộ (even though) kèm ví dụ thực tế để nâng Grammatical range & Fluency lên Band 7.",
              criteria: {
                fluency_coherence: "Giữ mạch nói tốt, có ý thức kéo dài câu trả lời (Band 6). Cần dùng thêm discourse markers tự nhiên hơn và giảm ngập ngừng giữa câu để đạt Band 7.",
                lexical_resource: "Sử dụng từ vựng linh hoạt và tự nhiên cho chủ đề du lịch (Band 7), có nhận thức về collocation tốt.",
                grammatical_range_accuracy: "Kết hợp được câu ngắn và câu phức (Band 6). Tăng thêm tỷ lệ câu phức hoàn toàn chính xác (error-free complex sentences) để lên Band 7.",
                pronunciation: "Đạt trọn vẹn đặc điểm tích cực của Band 6 và thể hiện một số nét của Band 8 như nhịp điệu tự nhiên, dễ hiểu xuyên suốt (Band 7)."
              },
              pronunciation_fixes: [],
              language_corrections: [],
              idea_expansions: [],
              natural_spoken_version: "I definitely prefer travelling with friends because it's much more enjoyable, especially when we can explore new places and share travel expenses together."
            }
          }
        }
      ];
      tState.vocabCacheByStudentId["stu-1"] = [{ word: "enjoyable", meaning: "thú vị, vui vẻ" }];
      rebuildSubmissionsByStudentId();
      renderTeacherApp();
      return;
    }

    const client = CLOUD.getClient();
    if (!client) { tState.authError = "Chưa cấu hình kết nối Supabase."; renderTeacherApp(); return; }

    const oauthErr = CLOUD.extractOAuthErrorFromUrl ? CLOUD.extractOAuthErrorFromUrl() : "";
    if (oauthErr) tState.authError = "Đăng nhập Google không thành công: " + oauthErr;
    else if (CLOUD.hasAuthCallbackParams && CLOUD.hasAuthCallbackParams()) tState.loading = true;

    renderTeacherApp();

    let teacherVerifyInFlight = false;
    async function handleTeacherSessionUser(user) {
      if (!user || teacherVerifyInFlight || tState.authenticated || tState.unauthorizedEmail) return;
      teacherVerifyInFlight = true;
      try { await verifyAndLoadCloudTeacher(user); } finally { teacherVerifyInFlight = false; }
    }

    client.auth.onAuthStateChange((event, session) => {
      if ((event === "INITIAL_SESSION" || event === "SIGNED_IN" || event === "TOKEN_REFRESHED") && session && session.user) {
        setTimeout(() => handleTeacherSessionUser(session.user), 0);
      } else if (event === "SIGNED_OUT") {
        tState.authenticated = false;
        tState.unauthorizedEmail = "";
        tState.teacherEmail = "";
        tState.teacherUserId = "";
        tState.loading = false;
        renderTeacherApp();
      }
    });

    const { data, error: sessErr } = await client.auth.getSession();
    if (sessErr && !tState.authError) {
      tState.authError = "Lỗi phiên đăng nhập: " + sessErr.message;
      tState.loading = false;
      renderTeacherApp();
    } else if (data && data.session && data.session.user) {
      await handleTeacherSessionUser(data.session.user);
    } else if (tState.loading && !(CLOUD.hasAuthCallbackParams && CLOUD.hasAuthCallbackParams())) {
      tState.loading = false;
      renderTeacherApp();
    }
  });
})();
