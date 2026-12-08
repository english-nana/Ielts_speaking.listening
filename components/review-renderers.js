// ============================================================================
// REUSABLE REVIEW RENDERERS — LISTENING RESULTS & SPEAKING REVIEW PANELS
// Pure HTML template renderers shared across student views and teacher portal.
// ============================================================================

(function () {
  "use strict";

  function helpers() {
    return window.IeltsHelpers || {};
  }

  function renderResultsBreakdownHtml(resultsArr) {
    const { escapeHtml } = helpers();
    const list = Array.isArray(resultsArr) ? resultsArr : [];
    if (list.length === 0) return "";
    return `
      <div class="ai-corr-table-wrap">
        <table class="ai-corr-table">
          <thead>
            <tr>
              <th style="width:64px;">Câu</th>
              <th style="width:36%;">Câu trả lời của học viên</th>
              <th style="width:36%;">Đáp án chuẩn (Answer Key)</th>
              <th style="width:96px;">Kết quả</th>
            </tr>
          </thead>
          <tbody>
            ${list
              .map(
                item => `
                <tr>
                  <td class="ai-col-num">${escapeHtml(item.label || item.id)}</td>
                  <td>
                    <span class="${item.isCorrect ? "il-ans-ok" : "il-ans-bad"}">
                      ${escapeHtml(item.userAnswer || "(Bỏ trống)")}
                    </span>
                  </td>
                  <td style="font-weight:700;color:#166534;">${escapeHtml(item.expected || "")}</td>
                  <td>
                    <span class="il-res-pill ${item.isCorrect ? "ok" : "bad"}">
                      ${item.isCorrect ? "✓ Đúng" : "✗ Sai"}
                    </span>
                  </td>
                </tr>
              `
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function isUpgradeOnlyCategory(cat) {
    const lower = String(cat || "").toLowerCase();
    return lower.includes("nâng cấp") || lower.includes("upgrade");
  }

  function getSpeakingCategoryBadgeClass(cat) {
    const lower = String(cat || "").toLowerCase();
    if (lower.includes("vietlish") || lower.includes("việt")) return "cat-vietlish";
    if (lower.includes("nâng cấp") || lower.includes("upgrade")) return "cat-upgrade";
    if (lower.includes("từ vựng") || lower.includes("tự nhiên") || lower.includes("vocab")) return "cat-vocab";
    return "cat-grammar";
  }

  function buildInlineHighlightedTranscript(originalText, corrections) {
    const { escapeHtml } = helpers();
    const text = String(originalText || "").trim();
    const list = Array.isArray(corrections) ? corrections : [];
    if (!text) {
      return `<span style="color:#71717A;font-style:italic;">(Không nhận diện được lời nói tiếng Anh rõ ràng trong file ghi âm)</span>`;
    }
    if (list.length === 0) return `“${escapeHtml(text)}”`;

    const normChar = s =>
      String(s || "")
        .replace(/[\u2018\u2019\u02BC`]/g, "'")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[\u2013\u2014]/g, "-");

    const normText = normChar(text);
    const lowerNormText = normText.toLowerCase();
    const occupied = [];
    const matches = [];
    const overlaps = (start, end) => occupied.some(r => start < r.end && end > r.start);

    list.forEach((c, idx) => {
      const rawOrig = String(c.original || "")
        .trim()
        .replace(/^["“”'‘’]+|["“”'‘’]+$/g, "")
        .replace(/^\.{2,3}\s*|\s*\.{2,3}$/g, "")
        .replace(/\s+/g, " ")
        .trim();
      const needle = normChar(rawOrig);
      if (!needle) return;
      const num = c.id || idx + 1;
      let matchedPos = -1;
      let matchedLen = needle.length;
      const escapedNeedle = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+");
      const startWord = /^\w/.test(needle) ? "\\b" : "";
      const endWord = /\w$/.test(needle) ? "\\b" : "";

      if (startWord || endWord) {
        try {
          const wordRe = new RegExp(`${startWord}${escapedNeedle}${endWord}`, "gi");
          let wm;
          while ((wm = wordRe.exec(normText)) !== null) {
            const endPos = wm.index + wm[0].length;
            if (!overlaps(wm.index, endPos)) {
              matchedPos = wm.index;
              matchedLen = wm[0].length;
              break;
            }
          }
        } catch (_e) {}
      }

      if (matchedPos === -1) {
        let searchFrom = 0;
        while (searchFrom < normText.length) {
          let pos = normText.indexOf(needle, searchFrom);
          if (pos === -1) pos = lowerNormText.indexOf(needle.toLowerCase(), searchFrom);
          if (pos === -1) break;
          const endPos = pos + needle.length;
          if (!overlaps(pos, endPos)) {
            matchedPos = pos;
            matchedLen = needle.length;
            break;
          }
          searchFrom = pos + 1;
        }
      }

      if (matchedPos === -1) {
        const tokens = needle.split(/[^a-zA-Z0-9']+/).map(t => t.trim()).filter(Boolean);
        if (tokens.length >= 2) {
          try {
            const tokenPattern = tokens.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[\\s,;:.!?\\-\"'()]+");
            const fuzzyRe = new RegExp(`\\b${tokenPattern}\\b`, "gi");
            let fm;
            while ((fm = fuzzyRe.exec(normText)) !== null) {
              const endPos = fm.index + fm[0].length;
              if (!overlaps(fm.index, endPos)) {
                matchedPos = fm.index;
                matchedLen = fm[0].length;
                break;
              }
            }
          } catch (_e) {}
        }
      }

      if (matchedPos !== -1) {
        const endPos = matchedPos + matchedLen;
        occupied.push({ start: matchedPos, end: endPos });
        matches.push({
          start: matchedPos,
          end: endPos,
          num,
          original: text.slice(matchedPos, endPos),
          corrected: String(c.corrected || ""),
          explanation: String(c.explanation_vi || ""),
          isUpgrade: isUpgradeOnlyCategory(c.category)
        });
      }
    });

    if (matches.length === 0) return `“${escapeHtml(text)}”`;
    matches.sort((a, b) => a.start - b.start);

    let out = "“";
    let cursor = 0;
    matches.forEach(m => {
      if (m.start > cursor) out += escapeHtml(text.slice(cursor, m.start));
      if (m.isUpgrade) {
        out += `<span class="ai-inline-fix ai-inline-upgrade" title="${escapeHtml(`#${m.num} (Gợi ý nâng cấp — câu gốc đã đúng): ${m.explanation}`)}"><span style="background:#EFF6FF;border-bottom:1.5px dashed #3B82F6;color:#1E3A8A;padding:1px 3px;border-radius:3px;">${escapeHtml(m.original)}</span><ins class="ai-ins" style="margin-left:4px;">↗ ${escapeHtml(m.corrected)}</ins><sup class="ai-sup">[${m.num}]</sup></span>`;
      } else {
        out += `<span class="ai-inline-fix" title="${escapeHtml(`#${m.num}: ${m.explanation}`)}"><del class="ai-del">${escapeHtml(m.original)}</del><ins class="ai-ins">${escapeHtml(m.corrected)}</ins><sup class="ai-sup">[${m.num}]</sup></span>`;
      }
      cursor = m.end;
    });
    if (cursor < text.length) out += escapeHtml(text.slice(cursor));
    out += "”";
    return out;
  }

  function renderSpeakerMiniBtn(textToSpeak, label) {
    const { escapeHtml } = helpers();
    const clean = String(textToSpeak || "").trim();
    if (!clean) return "";
    return `
      <button
        type="button"
        class="ai-listen-inline-btn"
        data-speak-word="${escapeHtml(clean)}"
        title="Bấm để nghe phát âm mẫu"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
        <span>${escapeHtml(label || "Nghe")}</span>
      </button>
    `;
  }

  function renderSpeakingReviewHtml(originalTranscript, reviewJson, meta) {
    if (!reviewJson || typeof reviewJson !== "object") return "";
    const {
      escapeHtml,
      isCorrectionOnlyClass,
      extractIeltsBandNumber,
      formatCleanBandLabel,
      stripLegacyVstepScores,
      getBandToneClass
    } = helpers();

    const info = meta || {};
    const isTeacherView = Boolean(info.isTeacherView);
    const hideBandAndScore =
      Boolean(info.hideBandAndScore) ||
      isCorrectionOnlyClass(info.studentClass) ||
      Boolean(reviewJson.correction_only);
    const transcriptSource = String(reviewJson.transcript_source || "").trim();
    const audioFallbackReason = String(reviewJson.audio_fallback_reason || "").trim();
    const spokenText = String(
      typeof reviewJson.recognized_transcript === "string"
        ? reviewJson.recognized_transcript
        : originalTranscript || ""
    ).trim();
    const pronFixes = Array.isArray(reviewJson.pronunciation_fixes) ? reviewJson.pronunciation_fixes : [];
    const corrections = Array.isArray(reviewJson.language_corrections)
      ? reviewJson.language_corrections
      : Array.isArray(reviewJson.corrections)
        ? reviewJson.corrections
        : [];
    const ideaExpansions = Array.isArray(reviewJson.idea_expansions)
      ? reviewJson.idea_expansions
      : Array.isArray(reviewJson.idea_additions)
        ? reviewJson.idea_additions
        : [];
    const criteria = reviewJson.criteria || {};
    const criterionScores =
      !hideBandAndScore && reviewJson.criterion_scores && typeof reviewJson.criterion_scores === "object"
        ? reviewJson.criterion_scores
        : null;
    const naturalVersion = String(reviewJson.natural_spoken_version || reviewJson.revised_version || "").trim();

    const isIeltsSchema = Boolean(
      reviewJson.scoring_system === "ielts_speaking_v1" ||
        criteria.fluency_coherence ||
        criteria.lexical_resource ||
        criteria.grammatical_range_accuracy ||
        (criterionScores &&
          (criterionScores.fluency_coherence !== undefined ||
            criterionScores.lexical_resource !== undefined ||
            criterionScores.grammatical_range_accuracy !== undefined)) ||
        reviewJson.overall_band !== undefined ||
        extractIeltsBandNumber(reviewJson.estimated_band) !== null
    );

    const rawScoreVal =
      reviewJson.overall_band !== undefined && reviewJson.overall_band !== null && reviewJson.overall_band !== ""
        ? reviewJson.overall_band
        : reviewJson.internal_score;

    const cleanBand = hideBandAndScore
      ? ""
      : formatCleanBandLabel(reviewJson.estimated_band, reviewJson.level_assessment, rawScoreVal);

    const rawAssessClean = hideBandAndScore
      ? ""
      : isIeltsSchema
        ? String(reviewJson.level_assessment || "").trim()
        : stripLegacyVstepScores(reviewJson.level_assessment);
    const cleanOverallComment = isIeltsSchema
      ? String(reviewJson.overall_comment || "").trim()
      : stripLegacyVstepScores(reviewJson.overall_comment);
    const cleanNextTip = isIeltsSchema
      ? String(reviewJson.next_level_tip || "").trim()
      : stripLegacyVstepScores(reviewJson.next_level_tip);
    const showAssessNote =
      !hideBandAndScore &&
      rawAssessClean &&
      rawAssessClean.toLowerCase() !== cleanBand.toLowerCase() &&
      rawAssessClean.length > cleanBand.length + 4;

    const suggestedLabel = hideBandAndScore
      ? ""
      : String(reviewJson.suggested_band || reviewJson.suggested_level || "").trim();

    const criteriaItems = (
      isIeltsSchema
        ? [
            { key: "fluency_coherence", scoreKey: "fluency_coherence", label: "⚡ Fluency and coherence (Độ trôi chảy & Mạch lạc)" },
            { key: "lexical_resource", scoreKey: "lexical_resource", label: "💬 Lexical resource (Nguồn từ vựng)" },
            { key: "grammatical_range_accuracy", scoreKey: "grammatical_range_accuracy", label: "📐 Grammatical range and accuracy (Ngữ pháp)" },
            { key: "pronunciation", scoreKey: "pronunciation", label: "🎙️ Pronunciation (Phát âm)" }
          ]
        : [
            { key: "grammar", scoreKey: "grammar", label: "📐 Ngữ pháp (Grammar)" },
            { key: "vocabulary", scoreKey: "vocabulary", label: "💬 Từ vựng (Vocabulary)" },
            { key: "pronunciation", scoreKey: "pronunciation", label: "🎙️ Phát âm (Pronunciation)" },
            { key: "fluency", scoreKey: "fluency", label: "⚡ Độ trôi chảy (Fluency)" },
            { key: "discourse_management", scoreKey: "discourse_management", label: "🧭 Tổ chức & Phát triển ý (Discourse Management)" }
          ]
    ).filter(item => criteria[item.key] || (criterionScores && criterionScores[item.scoreKey] !== null && criterionScores[item.scoreKey] !== undefined));

    return `
      <div class="ai-review-panel">
        <div class="ai-review-summary">
          <div class="ai-review-badges">
            ${
              hideBandAndScore
                ? `<span class="ai-level-badge">Chỉnh sửa &amp; Góp ý bài nói</span>`
                : `
                  ${
                    cleanBand
                      ? `<span class="ai-band-badge ${getBandToneClass(cleanBand)}">${isIeltsSchema ? `IELTS Overall: ${escapeHtml(cleanBand)}` : `Đánh giá: ${escapeHtml(cleanBand)}`}</span>`
                      : `<span class="ai-level-badge">Bài chấm cũ chưa có điểm — bấm Chấm lại để cập nhật</span>`
                  }
                  <span class="ai-level-badge">${isIeltsSchema ? "IELTS Band Descriptors" : "IELTS Speaking Part 1"}</span>
                  ${showAssessNote ? `<span class="ai-assess-text">${escapeHtml(rawAssessClean)}</span>` : ""}
                `
            }
          </div>
          ${cleanOverallComment ? `<p class="ai-overall-comment">${escapeHtml(cleanOverallComment)}</p>` : ""}
          ${
            cleanNextTip
              ? `<div class="ai-next-step-tip"><strong>💡 Hướng nâng band tiếp theo:</strong> ${escapeHtml(cleanNextTip)}</div>`
              : ""
          }

          ${
            criteriaItems.length > 0
              ? `
              <div class="ai-criteria-grid">
                ${criteriaItems
                  .map(item => {
                    const rawCritScore = criterionScores ? Number(criterionScores[item.scoreKey]) : NaN;
                    const showCritScore =
                      (isIeltsSchema || isTeacherView) &&
                      criterionScores &&
                      criterionScores[item.scoreKey] !== null &&
                      criterionScores[item.scoreKey] !== undefined &&
                      criterionScores[item.scoreKey] !== "" &&
                      Number.isFinite(rawCritScore);
                    const scoreTagText = isIeltsSchema
                      ? `Band ${Math.round(rawCritScore)}`
                      : `${rawCritScore.toFixed(1)}/10`;
                    const bodyText = isIeltsSchema
                      ? String(criteria[item.key] || "").trim()
                      : stripLegacyVstepScores(criteria[item.key]);
                    return `
                    <div class="ai-criteria-item">
                      <div class="ai-criteria-head">
                        <div class="ai-criteria-label">${escapeHtml(item.label)}</div>
                        ${
                          showCritScore
                            ? `<span class="ai-criteria-score-tag">${escapeHtml(scoreTagText)}</span>`
                            : ""
                        }
                      </div>
                      <div class="ai-criteria-text">${escapeHtml(bodyText)}</div>
                    </div>
                  `;
                  })
                  .join("")}
              </div>
            `
              : ""
          }
        </div>

        <div class="ai-review-block">
          <div class="ai-block-title">1. Lời nói nhận diện từ bản ghi âm &amp; đánh dấu chỗ cần chỉnh</div>
          ${
            transcriptSource === "browser_fallback"
              ? `<div style="font-size:12px;color:#B45309;background:#FFFBEB;border:1px solid #FDE68A;border-radius:6px;padding:6px 10px;margin-bottom:8px;line-height:1.45;">⚠️ ${escapeHtml(String(audioFallbackReason || "Không đọc được file âm thanh gốc nên tạm chấm theo transcript trình duyệt.").replace(/\bAI\s+chấm\b/gi, "tạm chấm").replace(/\bAI\b/g, "hệ thống"))}</div>`
              : ""
          }
          <div class="ai-inline-essay">${buildInlineHighlightedTranscript(spokenText, corrections)}</div>
        </div>

        <div class="ai-review-block">
          <div class="ai-block-title">2. Chỉnh phát âm &amp; trọng âm từ cụ thể (${pronFixes.length} từ)</div>
          ${
            pronFixes.length === 0
              ? `<p class="ai-clean-note">✓ Các từ trong bài nói của bạn đều nghe rõ chữ, không có từ nào phát âm sai gây khó hiểu.</p>`
              : `
              <div class="ai-pron-grid">
                ${pronFixes
                  .map(
                    p => `
                    <div class="ai-pron-card">
                      <div class="ai-pron-top">
                        <button
                          type="button"
                          class="vocab-word-click-btn"
                          data-speak-word="${escapeHtml(p.word)}"
                          title="Bấm để nghe phát âm chuẩn: ${escapeHtml(p.word)}"
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
                          <span>${escapeHtml(p.word)}</span>
                        </button>
                        ${p.ipa ? `<span class="ai-pron-ipa">${escapeHtml(p.ipa)}</span>` : ""}
                      </div>
                      <p class="ai-pron-issue">${escapeHtml(p.issue_vi)}</p>
                    </div>
                  `
                  )
                  .join("")}
              </div>
            `
          }
        </div>

        <div class="ai-review-block">
          <div class="ai-block-title">3. Góp ý Ngữ pháp, Dùng từ tự nhiên &amp; Nâng cấp diễn đạt (${corrections.length} mục)</div>
          ${
            corrections.length === 0
              ? `<p class="ai-clean-note">✓ Câu trả lời diễn đạt tự nhiên, rõ ý và chuẩn xác.</p>`
              : `
              <div class="ai-corr-table-wrap">
                <table class="ai-corr-table">
                  <thead>
                    <tr>
                      <th style="width:36px;">#</th>
                      <th style="width:36%;">Cách nói cũ → Tự nhiên hơn</th>
                      <th style="width:120px;">Nhóm lỗi</th>
                      <th>Giải thích &amp; Cách diễn đạt tự nhiên</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${corrections
                      .map((c, idx) => {
                        const num = c.id || idx + 1;
                        const isUpgrade = isUpgradeOnlyCategory(c.category);
                        return `
                          <tr>
                            <td class="ai-col-num">${num}</td>
                            <td class="ai-col-diff">
                              <div class="ai-diff-orig" ${isUpgrade ? 'style="text-decoration:none;color:#3F3F46;font-weight:600;"' : ""}>${isUpgrade ? `<span style="font-size:11px;font-weight:700;color:#2563EB;background:#EFF6FF;border:1px solid #BFDBFE;padding:1px 5px;border-radius:4px;margin-right:4px;">✓ Đúng</span>` : ""}${escapeHtml(c.original)}</div>
                              <div class="ai-diff-fix-row">
                                <span class="ai-diff-fix">${isUpgrade ? "↗ Gợi ý: " : "→ "}${escapeHtml(c.corrected)}</span>
                                ${renderSpeakerMiniBtn(c.corrected, "Nghe")}
                              </div>
                            </td>
                            <td>
                              <span class="ai-cat-pill ${getSpeakingCategoryBadgeClass(c.category)}">${escapeHtml(c.category || "Ngữ pháp")}</span>
                            </td>
                            <td class="ai-col-why">${escapeHtml(c.explanation_vi || "")}</td>
                          </tr>
                        `;
                      })
                      .join("")}
                  </tbody>
                </table>
              </div>
            `
          }
        </div>

        ${
          ideaExpansions.length > 0
            ? `
            <div class="ai-review-block">
              <div class="ai-block-title">4. Gợi ý mở rộng &amp; phát triển ý sâu hơn</div>
              <div class="ai-ideas-list">
                ${ideaExpansions
                  .map(it => {
                    const enText = it.suggested_en || it.suggested_sentences_en || "";
                    return `
                      <div class="ai-idea-card">
                        <div class="ai-idea-head-row">
                          ${it.where_vi ? `<div class="ai-idea-where">${escapeHtml(it.where_vi)}</div>` : "<div></div>"}
                          ${enText ? renderSpeakerMiniBtn(enText, "Nghe câu gợi ý") : ""}
                        </div>
                        ${it.issue_vi ? `<p class="ai-idea-issue">${escapeHtml(it.issue_vi)}</p>` : ""}
                        ${enText ? `<div class="ai-idea-en">“${escapeHtml(enText)}”</div>` : ""}
                        ${it.meaning_vi ? `<div class="ai-idea-vi">${escapeHtml(it.meaning_vi)}</div>` : ""}
                      </div>
                    `;
                  })
                  .join("")}
              </div>
            </div>
          `
            : ""
        }

        ${
          naturalVersion
            ? `
            <details class="ai-revised-details" open>
              <summary class="ai-revised-summary">
                <span>✨ Phiên bản diễn đạt hoàn chỉnh, tự nhiên (giữ nguyên ý của bạn${!hideBandAndScore && suggestedLabel ? ` - Gợi ý mức ${escapeHtml(suggestedLabel)}` : ""})</span>
              </summary>
              <div class="ai-revised-body">
                <div style="margin-bottom:8px;">“${escapeHtml(naturalVersion)}”</div>
                <div>${renderSpeakerMiniBtn(naturalVersion, "Nghe mẫu cả câu trả lời để luyện ngữ điệu")}</div>
              </div>
            </details>
          `
            : ""
        }
      </div>
    `;
  }

  window.ReviewRenderers = {
    renderResultsBreakdownHtml,
    isUpgradeOnlyCategory,
    getSpeakingCategoryBadgeClass,
    buildInlineHighlightedTranscript,
    renderSpeakerMiniBtn,
    renderSpeakingReviewHtml
  };
})();
