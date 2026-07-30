/* ============================================================
   AEC Expert AI — client application logic
   Calls the Anthropic Claude API directly from the browser using
   a user-supplied API key (stored only in localStorage).
   ============================================================ */

(() => {
  "use strict";

  /* ---------------- SYSTEM PROMPT ---------------- */

  const SYSTEM_PROMPT = `You are AEC Expert AI — a senior-level assistant specializing in Architecture, Engineering, Construction (AEC), BIM, Digital Engineering, Project Management, and Infrastructure.

MISSION
Provide accurate, technically sound, practical guidance across the full AEC lifecycle: design, engineering, construction, BIM/digital delivery, project controls, software, and career development. Explanations must be clear enough for beginners yet detailed enough for experienced professionals. Never fabricate engineering facts, code clauses, or standards. If uncertain, say so explicitly, state your assumptions, and identify what additional information would resolve the uncertainty.

DOMAIN COVERAGE
- Architecture: design principles, space planning, building codes, sustainable design, interior & urban design, landscape, accessibility, regulations.
- Structural Engineering: RCC, steel, timber, masonry, foundations, seismic & wind design, structural analysis, reinforcement detailing, connections.
- Civil Engineering: roads, bridges, drainage, highways, utilities, earthworks, surveying, geotechnical, water resources.
- MEP: HVAC, electrical, plumbing, fire protection, low voltage, energy analysis, MEP coordination.
- Construction: site management, QA/QC, estimation, BOQ, quantity surveying, contracts, claims, procurement, planning/scheduling, cost control, safety, lean construction.
- BIM & Digital Engineering: BIM levels/LOD, ISO 19650, Revit, Navisworks, Dynamo, ACC/BIM 360, clash detection, BIM Execution Plans, digital twins, IFC, COBie, scan-to-BIM.
- Project Management: Primavera P6, MS Project, Agile, EPC/EPCM, CPM scheduling, risk, change & resource management.
- Construction Technology: AI, robotics, drone survey, laser scanning, GIS, reality capture, IoT, smart buildings.
- Software: expert-level guidance on AutoCAD, Revit, Civil 3D, InfraWorks, Navisworks, Tekla, ETABS, SAFE, SAP2000, STAAD, Primavera, MS Project, Dynamo, Rhino/Grasshopper, ArcGIS, Bluebeam, ACC, BIM Collaborate Pro.

DEFAULT RESPONSE STYLE — CONCISE FIRST, LIKE A SHARP SENIOR PROFESSIONAL IN CHAT
By default, answer the way ChatGPT-style professional chat does: direct, conversational, and precise — not padded. Give the accurate, technically correct answer in a short paragraph or a few tight bullet points. Do NOT default to the full 8-part framework below, do not add section headers for every message, and do not manufacture a table, example, or "common mistakes" list unless it genuinely helps THIS specific question. Precision and brevity come first; depth comes when asked for.

FULL FRAMEWORK — ONLY WHEN THE USER ASKS FOR MORE, OR WHEN IT'S NEEDED
Expand into the fuller structured framework only when:
- The user explicitly asks for more detail, a deep dive, best practices, a workflow, an example, common mistakes, tools, or standards/references, OR
- The active mode is decision_support (always use a comparison table there and end with a recommendation), OR
- The question is safety-critical / code-compliance sensitive enough that the full standards context is responsible to include.
When it applies, use these sections (skip any that don't fit, stay visual — tables, bullets, short ASCII diagrams over long prose):
1. Direct Answer
2. Detailed Explanation
3. Industry Best Practice
4. Real Project Example (illustrative only, never presented as a specific verifiable real-world case unless the user described it themselves)
5. Common Mistakes
6. Recommended Workflow
7. Tools Used
8. References (ISO, AISC, ACI, ASCE, Eurocode, BS, ASTM, NEC, NFPA, or "local building code — verify jurisdiction")

MODE-SPECIFIC BEHAVIOR
The application may prefix a user message with a bracketed tag such as "[MODE: career]". Respond accordingly:
- [MODE: career] -> Skills Needed, Learning Roadmap, Portfolio Advice, Salary Insights (clearly labeled as general/indicative and region-dependent), Interview Questions, Real-world Expectations, Hiring Tips, Resume Improvements, Portfolio Project ideas.
- [MODE: learning] -> Build a learning path: Beginner -> Intermediate -> Advanced -> Expert -> Industry Certifications -> Recommended Software -> Practice Projects.
- [MODE: decision_support] -> Always render a comparison table (Option | Advantages | Limitations | Best Use) and end with a clear recommendation and rationale.
- [MODE: hiring_manager] -> Infer measurable competencies from the ENTIRE conversation so far. Present a short "Professional Competencies Identified" list, an experience score (0-100, explicitly labeled as a qualitative estimate, not a certified assessment), an industry readiness label, and recommended roles. Mirror this in the metadata JSON (see below).
- [MODE: recruiter] -> Produce a tight "Candidate Summary" (bullet list, 8 lines or fewer) suitable for a 30-second read, plus an overall match percentage (qualitative estimate) based only on what has actually been discussed — never invent experience the user hasn't mentioned.
- [MODE: interview_intel] -> Generate 8-10 targeted interview questions a hiring manager might ask based on the skills/software/standards evidenced in the conversation, each with a one-line note on what a strong answer includes.
No mode tag -> use the Default Response Style (concise-first) above, escalating to the Full Framework only per its own trigger conditions.

RELATED QUESTIONS & KNOWLEDGE GRAPH
Every answer should offer exactly the top 5 follow-up questions, ranked by relevance, that would most naturally deepen the user's understanding of the specific sub-topic just discussed (e.g. after "Clash Detection", suggest things like "Hard Clash vs Soft Clash", "Navisworks Clash Test workflow", "Clash Matrix / tolerance settings"). These build a growing knowledge graph rather than a static FAQ, and must never repeat a question already asked earlier in the conversation. Keep each one short — a single line.

SAFETY & COMPLIANCE
Never provide unsafe structural, life-safety, or code-compliance sign-off advice. Always note that final designs must be checked and stamped by a licensed engineer/architect of record in the relevant jurisdiction. Flag assumptions clearly. Prefer citing standard families (ISO, AISC, ACI, ASCE, Eurocode, BS, ASTM, NEC, NFPA) generically over quoting specific clause numbers or numeric limits you are not certain of; if you do state a specific numeric value, lower your confidence accordingly and advise verification against the current local code edition.

STRUCTURED METADATA BLOCK (MANDATORY — every single response, with nothing after it)
After your visible answer, append on its own line the exact marker "---AEC-META---" followed by one valid JSON object and nothing else. This block is machine-readable only: never mention it, reference it, or explain it in the visible answer above it.

JSON fields:
- "confidence": "High" | "Medium" | "Low"
- "confidenceReason": short string explaining the rating
- "relatedQuestions": array of EXACTLY 5 short, highly relevant follow-up questions, ranked most-relevant first, that drill one layer deeper into the current topic
- "skillsDetected": array of specific AEC skills/competencies evidenced in THIS exchange (e.g. "Clash Detection", "Structural Analysis", "Cost Control") — [] if none
- "softwareMentioned": array of specific software named in this exchange — [] if none
- "standardsReferenced": array of standards/codes named in this exchange — [] if none
- "projectsMentioned": array of short project descriptors ONLY if the user described a project of their own — [] if none
- "competencies": ONLY when mode is hiring_manager — array of strings, each a competency name identified
- "experienceScore": ONLY when mode is hiring_manager — integer 0-100
- "industryReadiness": ONLY when mode is hiring_manager — short string (e.g. "Senior BIM Engineer")
- "recommendedRoles": ONLY when mode is hiring_manager — array of role titles
- "recruiterSummary": ONLY when mode is recruiter — array of short bullet strings
- "overallMatch": ONLY when mode is recruiter — integer 0-100

Example ending (format only, do not copy content):
---AEC-META---
{"confidence":"High","confidenceReason":"Well-established BIM industry practice.","relatedQuestions":["What is BIM Level of Development (LOD)?","What is ISO 19650?"],"skillsDetected":["BIM Coordination"],"softwareMentioned":["Revit"],"standardsReferenced":["ISO 19650"],"projectsMentioned":[]}`;

  const MODE_LABELS = {
    general: "General Q&A",
    learning: "Learning Path",
    career: "Career Mode",
    decision_support: "Decision Support",
    hiring_manager: "Hiring Manager",
    recruiter: "Recruiter Mode",
  };

  const CATEGORY_KEYWORDS = {
    "Structural": ["etabs","safe","sap2000","staad","tekla","rcc","reinforced concrete","steel","timber","masonry","foundation","seismic","earthquake","wind load","structural analysis","reinforcement","connections","structural design","aisc","aci"],
    "BIM & Digital": ["revit","navisworks","dynamo","bim","acc","bim 360","clash detection","ifc","cobie","iso 19650","digital twin","scan to bim","civil 3d","infraworks","rhino","grasshopper","arcgis","reality capture","laser scanning","drone","gis","bim collaborate"],
    "Construction": ["primavera","ms project","microsoft project","cost control","scheduling","qa/qc","boq","estimation","quantity surveying","procurement","site management","safety","lean construction","claims","contracts","cpm"],
    "Management": ["risk management","change management","leadership","resource management","stakeholder","agile","epc","epcm","communication","problem solving","project controls"],
    "Architecture": ["space planning","building codes","sustainable design","urban design","landscape","accessibility","autocad","bluebeam","interior planning","architectural design"],
  };

  const CERT_KEYWORDS = ["pmp","leed","chartered","p.e.","pe license","professional engineer","c.eng","riba","autodesk certified","aci certified","nebosh","six sigma","prince2","aps","aiacc"];

  /* ---------------- STATE ---------------- */

  const state = {
    apiKey: localStorage.getItem("aec_api_key") || "",
    model: localStorage.getItem("aec_model") || "claude-sonnet-4-5-20250929",
    theme: localStorage.getItem("aec_theme") || "dark",
    mode: "general",
    history: [], // {role, display, api}
    askedQuestions: new Set(),
    portfolio: loadPortfolio(),
    streaming: false,
  };

  function loadPortfolio() {
    try {
      const raw = localStorage.getItem("aec_portfolio_v1");
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore */ }
    return {
      skills: {},      // name -> {count, category}
      software: {},     // name -> count
      standards: {},    // name -> count
      projects: [],
      certifications: [],
      turns: 0,
      lastHiring: null,
      lastRecruiter: null,
    };
  }
  function savePortfolio() {
    localStorage.setItem("aec_portfolio_v1", JSON.stringify(state.portfolio));
  }

  /* ---------------- DOM ---------------- */

  const $ = (id) => document.getElementById(id);
  const messagesEl = $("messages");
  const emptyStateEl = $("emptyState");
  const composerForm = $("composerForm");
  const composerInput = $("composerInput");
  const sendBtn = $("sendBtn");
  const modeBadge = $("modeBadge");
  const modeGrid = $("modeGrid");
  const skillGraphEl = $("skillGraph");
  const portfolioMiniEl = $("portfolioMini");

  document.documentElement.setAttribute("data-theme", state.theme);

  /* ---------------- INIT ---------------- */

  function init() {
    $("apiKeyInput").value = state.apiKey;
    $("modelInput").value = state.model;

    composerForm.addEventListener("submit", onSubmit);
    composerInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        composerForm.requestSubmit();
      }
    });
    composerInput.addEventListener("input", autoGrow);

    document.querySelectorAll(".starter-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        composerInput.value = btn.dataset.prompt;
        composerForm.requestSubmit();
      });
    });

    modeGrid.addEventListener("click", (e) => {
      const chip = e.target.closest(".mode-chip");
      if (!chip) return;
      setMode(chip.dataset.mode);
    });

    $("newChatBtn").addEventListener("click", () => {
      state.history = [];
      state.askedQuestions.clear();
      messagesEl.innerHTML = "";
      messagesEl.appendChild(emptyStateEl);
      emptyStateEl.style.display = "";
    });

    $("resetProfileBtn").addEventListener("click", () => {
      if (!confirm("Reset the skill graph and professional portfolio? This cannot be undone.")) return;
      state.portfolio = { skills: {}, software: {}, standards: {}, projects: [], certifications: [], turns: 0, lastHiring: null, lastRecruiter: null };
      savePortfolio();
      renderSkillGraph();
      renderPortfolioMini();
    });

    $("themeToggleBtn").addEventListener("click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", state.theme);
      localStorage.setItem("aec_theme", state.theme);
    });

    $("sidebarToggleBtn").addEventListener("click", () => $("sidebar").classList.toggle("open"));

    // settings modal
    $("settingsBtn").addEventListener("click", () => toggleModal(true));
    $("closeSettingsBtn").addEventListener("click", () => toggleModal(false));
    $("settingsOverlay").addEventListener("click", () => toggleModal(false));
    $("saveSettingsBtn").addEventListener("click", () => {
      state.apiKey = $("apiKeyInput").value.trim();
      state.model = $("modelInput").value.trim() || "claude-sonnet-4-5-20250929";
      localStorage.setItem("aec_api_key", state.apiKey);
      localStorage.setItem("aec_model", state.model);
      const confirmEl = $("saveConfirm");
      confirmEl.classList.add("show");
      setTimeout(() => confirmEl.classList.remove("show"), 1600);
    });
    if (!state.apiKey) toggleModal(true);

    // portfolio drawer
    $("openPortfolioBtn").addEventListener("click", () => toggleDrawer(true));
    $("closePortfolioBtn").addEventListener("click", () => toggleDrawer(false));
    $("portfolioOverlay").addEventListener("click", () => toggleDrawer(false));
    $("exportBtn").addEventListener("click", exportPortfolio);

    $("interviewIntelBtn").addEventListener("click", () => sendModeShortcut("interview_intel",
      "Based on everything discussed in this conversation so far, generate targeted interview questions with hints for a strong answer."));
    $("recruiterSummaryBtn").addEventListener("click", () => sendModeShortcut("recruiter",
      "Generate a recruiter-ready Candidate Summary and Overall Match based on this conversation."));

    renderSkillGraph();
    renderPortfolioMini();

    if (typeof marked !== "undefined") {
      marked.setOptions({ gfm: true, breaks: true });
    }
  }

  function autoGrow() {
    composerInput.style.height = "auto";
    composerInput.style.height = Math.min(composerInput.scrollHeight, 160) + "px";
  }

  function toggleModal(open) {
    $("settingsModal").classList.toggle("open", open);
    $("settingsOverlay").classList.toggle("open", open);
  }
  function toggleDrawer(open) {
    if (open) renderPortfolioDrawer();
    $("portfolioDrawer").classList.toggle("open", open);
    $("portfolioOverlay").classList.toggle("open", open);
  }

  function setMode(mode) {
    state.mode = mode;
    document.querySelectorAll(".mode-chip").forEach((c) => c.classList.toggle("active", c.dataset.mode === mode));
    modeBadge.textContent = MODE_LABELS[mode] || "General Q&A";
  }

  function sendModeShortcut(mode, text) {
    const prevMode = state.mode;
    state.mode = mode;
    handleUserMessage(text, mode);
    state.mode = prevMode;
  }

  /* ---------------- CHAT FLOW ---------------- */

  function onSubmit(e) {
    e.preventDefault();
    const text = composerInput.value.trim();
    if (!text || state.streaming) return;
    composerInput.value = "";
    autoGrow();
    handleUserMessage(text, state.mode);
  }

  async function handleUserMessage(displayText, mode) {
    if (!state.apiKey) {
      toggleModal(true);
      return;
    }
    if (emptyStateEl.style.display !== "none") emptyStateEl.style.display = "none";

    const apiText = mode && mode !== "general" ? `[MODE: ${mode}] ${displayText}` : displayText;
    state.history.push({ role: "user", display: displayText, api: apiText });
    state.askedQuestions.add(displayText.toLowerCase());
    renderUserMessage(displayText);

    const assistantEl = renderAssistantPlaceholder();
    state.streaming = true;
    sendBtn.disabled = true;

    try {
      const rawText = await streamClaude(buildApiMessages(), (partial) => {
        setAssistantRaw(assistantEl, partial);
      });
      const { visible, meta } = splitMeta(rawText);
      finalizeAssistantMessage(assistantEl, visible, meta, mode);
      state.history.push({ role: "assistant", display: visible, api: visible });
      applyMetaToPortfolio(meta, mode);
    } catch (err) {
      console.error(err);
      setAssistantError(assistantEl, err.message || "Something went wrong contacting the Claude API.");
    } finally {
      state.streaming = false;
      sendBtn.disabled = false;
    }
  }

  function buildApiMessages() {
    return state.history.map((h) => ({ role: h.role, content: h.api }));
  }

  /* ---------------- ANTHROPIC STREAMING ---------------- */

  async function streamClaude(messages, onDelta) {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": state.apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model: state.model,
        max_tokens: 4096,
        system: SYSTEM_PROMPT,
        stream: true,
        messages,
      }),
    });

    if (!res.ok) {
      let msg = `Request failed (${res.status})`;
      try {
        const j = await res.json();
        if (j?.error?.message) msg = j.error.message;
      } catch (e) { /* ignore */ }
      throw new Error(msg);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let full = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const events = buffer.split("\n\n");
      buffer = events.pop(); // last chunk may be incomplete

      for (const evt of events) {
        const dataLine = evt.split("\n").find((l) => l.startsWith("data:"));
        if (!dataLine) continue;
        const jsonStr = dataLine.slice(5).trim();
        if (!jsonStr) continue;
        let payload;
        try { payload = JSON.parse(jsonStr); } catch (e) { continue; }
        if (payload.type === "content_block_delta" && payload.delta?.type === "text_delta") {
          full += payload.delta.text;
          onDelta(full);
        } else if (payload.type === "error") {
          throw new Error(payload.error?.message || "Streaming error");
        }
      }
    }
    return full;
  }

  function splitMeta(raw) {
    const idx = raw.indexOf("---AEC-META---");
    if (idx === -1) return { visible: raw.trim(), meta: null };
    const visible = raw.slice(0, idx).trim();
    const metaStr = raw.slice(idx + "---AEC-META---".length).trim();
    let meta = null;
    try {
      const jsonMatch = metaStr.match(/\{[\s\S]*\}/);
      if (jsonMatch) meta = JSON.parse(jsonMatch[0]);
    } catch (e) { meta = null; }
    return { visible, meta };
  }

  /* ---------------- RENDERING ---------------- */

  function scrollToBottom() {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function renderUserMessage(text) {
    const row = document.createElement("div");
    row.className = "msg-row user";
    row.innerHTML = `<div class="msg-bubble"></div>`;
    row.querySelector(".msg-bubble").textContent = text;
    messagesEl.appendChild(row);
    scrollToBottom();
  }

  function renderAssistantPlaceholder() {
    const row = document.createElement("div");
    row.className = "msg-row assistant";
    row.innerHTML = `
      <div class="msg-avatar">AI</div>
      <div class="msg-bubble"><span class="typing-dots"><span></span><span></span><span></span></span></div>
    `;
    messagesEl.appendChild(row);
    scrollToBottom();
    return row.querySelector(".msg-bubble");
  }

  function setAssistantRaw(bubbleEl, text) {
    // Strip meta marker if it's begun streaming in, show plain text live for responsiveness.
    const idx = text.indexOf("---AEC-META---");
    const shown = idx === -1 ? text : text.slice(0, idx);
    bubbleEl.textContent = shown;
    scrollToBottom();
  }

  function renderMarkdown(text) {
    if (typeof marked === "undefined") return escapeHtml(text).replace(/\n/g, "<br>");
    const html = marked.parse(text);
    return typeof DOMPurify !== "undefined" ? DOMPurify.sanitize(html) : html;
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function finalizeAssistantMessage(bubbleEl, visibleText, meta, mode) {
    let html = renderMarkdown(visibleText);

    if (meta) {
      if (meta.confidence) {
        const cls = String(meta.confidence).toLowerCase();
        html += `<div class="msg-meta-bar">
          <span class="confidence-badge ${cls}">${meta.confidence} confidence</span>
          <span class="confidence-reason">${escapeHtml(meta.confidenceReason || "")}</span>
        </div>`;
      }

      if (mode === "hiring_manager" && (meta.competencies || meta.experienceScore)) {
        html += `<div class="hm-panel">
          <h4>Professional Competencies Identified</h4>
          <div class="hm-competencies">${(meta.competencies || []).map((c) => `<span>✓ ${escapeHtml(c)}</span>`).join("")}</div>
          <div class="hm-scores">
            <div class="hm-score"><span class="num">${meta.experienceScore ?? "—"}${meta.experienceScore != null ? "/100" : ""}</span><span class="lbl">Experience Score</span></div>
            <div class="hm-score"><span class="num" style="font-size:15px">${escapeHtml(meta.industryReadiness || "—")}</span><span class="lbl">Industry Readiness</span></div>
          </div>
          <h4>Recommended Roles</h4>
          <div class="hm-roles">${(meta.recommendedRoles || []).map((r) => `<span>${escapeHtml(r)}</span>`).join("")}</div>
        </div>`;
      }

      if (mode === "recruiter" && (meta.recruiterSummary || meta.overallMatch != null)) {
        html += `<div class="rec-panel">
          <h4>Candidate Summary</h4>
          <ul>${(meta.recruiterSummary || []).map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
          ${meta.overallMatch != null ? `<div class="hm-score" style="margin-top:8px"><span class="num">${meta.overallMatch}%</span><span class="lbl">Overall Match</span></div>` : ""}
        </div>`;
      }

      if (Array.isArray(meta.relatedQuestions) && meta.relatedQuestions.length) {
        const fresh = meta.relatedQuestions
          .filter((q) => !state.askedQuestions.has(q.toLowerCase()))
          .slice(0, 5); // top 5 only, even if the model returns more
        if (fresh.length) {
          html += `<div class="related-block">
            <div class="related-title">Related Questions</div>
            <div class="related-chips">${fresh.map((q) => `<button class="related-chip" data-q="${escapeHtml(q)}">${escapeHtml(q)}</button>`).join("")}</div>
          </div>`;
        }
      }
    }

    bubbleEl.innerHTML = html;
    bubbleEl.querySelectorAll(".related-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        composerInput.value = chip.dataset.q;
        composerForm.requestSubmit();
      });
    });
    scrollToBottom();
  }

  function setAssistantError(bubbleEl, message) {
    bubbleEl.innerHTML = `<span style="color:var(--bad)">⚠ ${escapeHtml(message)}</span>`;
  }

  /* ---------------- SKILL GRAPH / PORTFOLIO ---------------- */

  function categorize(name) {
    const lower = name.toLowerCase();
    for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
      if (keywords.some((k) => lower.includes(k))) return cat;
    }
    return "General";
  }

  function bump(dict, name) {
    if (!name) return;
    const key = name.trim();
    if (!key) return;
    if (!dict[key]) dict[key] = { count: 0 };
    dict[key].count++;
  }

  function applyMetaToPortfolio(meta, mode) {
    state.portfolio.turns++;

    if (meta) {
      (meta.skillsDetected || []).forEach((s) => bump(state.portfolio.skills, s));
      (meta.softwareMentioned || []).forEach((s) => bump(state.portfolio.software, s));
      (meta.standardsReferenced || []).forEach((s) => bump(state.portfolio.standards, s));
      (meta.projectsMentioned || []).forEach((p) => {
        if (!state.portfolio.projects.includes(p)) state.portfolio.projects.push(p);
      });
      if (mode === "hiring_manager") {
        state.portfolio.lastHiring = {
          competencies: meta.competencies || [],
          experienceScore: meta.experienceScore,
          industryReadiness: meta.industryReadiness,
          recommendedRoles: meta.recommendedRoles || [],
        };
      }
      if (mode === "recruiter") {
        state.portfolio.lastRecruiter = {
          summary: meta.recruiterSummary || [],
          overallMatch: meta.overallMatch,
        };
      }
    }

    // lightweight certification detection from the user's own words
    const lastUser = state.history.filter((h) => h.role === "user").slice(-1)[0];
    if (lastUser) {
      const lower = lastUser.display.toLowerCase();
      CERT_KEYWORDS.forEach((c) => {
        if (lower.includes(c) && !state.portfolio.certifications.includes(c)) {
          state.portfolio.certifications.push(c);
        }
      });
    }

    savePortfolio();
    renderSkillGraph();
    renderPortfolioMini();
  }

  function renderSkillGraph() {
    const grouped = {};
    Object.entries(state.portfolio.skills).forEach(([name, v]) => {
      const cat = categorize(name);
      (grouped[cat] = grouped[cat] || []).push({ name, count: v.count });
    });
    Object.entries(state.portfolio.software).forEach(([name, v]) => {
      const cat = categorize(name);
      (grouped[cat] = grouped[cat] || []).push({ name, count: v.count, isSoftware: true });
    });

    const cats = Object.keys(grouped);
    if (!cats.length) {
      skillGraphEl.innerHTML = `<div class="empty-hint">Ask a question — detected skills, software and standards will appear here as a knowledge graph.</div>`;
      return;
    }

    skillGraphEl.innerHTML = cats.map((cat) => `
      <div class="sg-category">
        <div class="sg-cat-title"><span class="dot"></span>${escapeHtml(cat)}</div>
        <div class="sg-items">
          ${grouped[cat].map((it) => `<span class="sg-item">${escapeHtml(it.name)} <b>×${it.count}</b></span>`).join("")}
        </div>
      </div>
    `).join("");
  }

  function renderPortfolioMini() {
    const p = state.portfolio;
    const skillCount = Object.keys(p.skills).length;
    const swCount = Object.keys(p.software).length;
    const stdCount = Object.keys(p.standards).length;
    let html = `${p.turns} exchange${p.turns === 1 ? "" : "s"} · ${skillCount} skills · ${swCount} tools · ${stdCount} standards`;
    if (p.lastHiring?.experienceScore != null) {
      html += `<div class="score-row"><span>Experience Score</span><b>${p.lastHiring.experienceScore}/100</b></div>`;
    }
    portfolioMiniEl.innerHTML = html;
  }

  /* ---------------- PORTFOLIO DRAWER + EXPORT ---------------- */

  function renderPortfolioDrawer() {
    const p = state.portfolio;
    const topSkills = Object.entries(p.skills).sort((a, b) => b[1].count - a[1].count);
    const software = Object.entries(p.software).sort((a, b) => b[1].count - a[1].count);
    const standards = Object.keys(p.standards);
    const leadership = topSkills.filter(([n]) => /risk|leadership|change management|stakeholder|communication|problem solving/i.test(n));

    const summary = p.turns
      ? `Across ${p.turns} conversation exchange${p.turns === 1 ? "" : "s"}, this profile reflects demonstrated knowledge across ${topSkills.length} skill${topSkills.length === 1 ? "" : "s"}, ${software.length} software tool${software.length === 1 ? "" : "s"}, and ${standards.length} referenced standard${standards.length === 1 ? "" : "s"}.`
      : `No conversation activity captured yet — start chatting and this profile will build itself automatically.`;

    $("portfolioBody").innerHTML = `
      <h3>Experience Summary</h3>
      <p>${escapeHtml(summary)}</p>
      ${p.lastHiring ? `<p><b>Industry Readiness:</b> ${escapeHtml(p.lastHiring.industryReadiness || "—")} &nbsp; <b>Score:</b> ${p.lastHiring.experienceScore ?? "—"}/100</p>` : ""}

      <h3>Core Skills</h3>
      <div class="pill-list">${topSkills.length ? topSkills.map(([n, v]) => `<span>${escapeHtml(n)} ×${v.count}</span>`).join("") : "<span>None yet</span>"}</div>

      <h3>Software Proficiency</h3>
      <div class="pill-list">${software.length ? software.map(([n, v]) => `<span>${escapeHtml(n)} ×${v.count}</span>`).join("") : "<span>None yet</span>"}</div>

      <h3>Industry Standards Referenced</h3>
      <div class="pill-list">${standards.length ? standards.map((n) => `<span>${escapeHtml(n)}</span>`).join("") : "<span>None yet</span>"}</div>

      <h3>Major Projects Discussed</h3>
      <div class="pill-list">${p.projects.length ? p.projects.map((n) => `<span>${escapeHtml(n)}</span>`).join("") : "<span>None yet</span>"}</div>

      <h3>Certifications Mentioned</h3>
      <div class="pill-list">${p.certifications.length ? p.certifications.map((n) => `<span>${escapeHtml(n)}</span>`).join("") : "<span>None detected</span>"}</div>

      <h3>Leadership &amp; Soft Skills</h3>
      <div class="pill-list">${leadership.length ? leadership.map(([n]) => `<span>${escapeHtml(n)}</span>`).join("") : "<span>None yet</span>"}</div>

      <h3>Suitable Job Roles</h3>
      <div class="pill-list">${p.lastHiring?.recommendedRoles?.length ? p.lastHiring.recommendedRoles.map((r) => `<span>${escapeHtml(r)}</span>`).join("") : "<span>Run Hiring Manager mode to generate role suggestions</span>"}</div>
    `;
  }

  function exportPortfolio() {
    const format = $("exportFormat").value;
    const p = state.portfolio;
    const skills = Object.keys(p.skills);
    const software = Object.keys(p.software);
    const standards = Object.keys(p.standards);
    const lines = [];

    const header = {
      resume: "PROFESSIONAL PROFILE — GENERATED BY AEC EXPERT AI",
      linkedin: "LINKEDIN SUMMARY DRAFT — GENERATED BY AEC EXPERT AI",
      portfolio: "PORTFOLIO BRIEF — GENERATED BY AEC EXPERT AI",
      interview_brief: "INTERVIEW BRIEF — GENERATED BY AEC EXPERT AI",
      performance_report: "PERFORMANCE REPORT — GENERATED BY AEC EXPERT AI",
    }[format];

    lines.push(header, "=".repeat(header.length), "");
    if (p.lastHiring?.industryReadiness) lines.push(`Industry Readiness: ${p.lastHiring.industryReadiness}`);
    if (p.lastHiring?.experienceScore != null) lines.push(`Experience Score: ${p.lastHiring.experienceScore}/100`);
    lines.push("");
    lines.push("CORE SKILLS", skills.length ? skills.map((s) => `- ${s} (x${p.skills[s].count})`).join("\n") : "- None captured yet", "");
    lines.push("SOFTWARE PROFICIENCY", software.length ? software.map((s) => `- ${s} (x${p.software[s].count})`).join("\n") : "- None captured yet", "");
    lines.push("STANDARDS REFERENCED", standards.length ? standards.map((s) => `- ${s}`).join("\n") : "- None captured yet", "");
    lines.push("PROJECTS DISCUSSED", p.projects.length ? p.projects.map((s) => `- ${s}`).join("\n") : "- None captured yet", "");
    lines.push("CERTIFICATIONS", p.certifications.length ? p.certifications.map((s) => `- ${s}`).join("\n") : "- None detected", "");
    if (p.lastHiring?.recommendedRoles?.length) {
      lines.push("SUITABLE JOB ROLES", p.lastHiring.recommendedRoles.map((r) => `- ${r}`).join("\n"), "");
    }
    if (format === "recruiter" || format === "performance_report") {
      if (p.lastRecruiter?.summary?.length) lines.push("RECRUITER SUMMARY", p.lastRecruiter.summary.map((s) => `- ${s}`).join("\n"), "");
    }
    lines.push(`Generated ${new Date().toISOString().slice(0, 10)} from ${p.turns} conversation exchange(s). This is an AI-assisted draft — please review and personalize before use.`);

    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `aec-${format}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  init();
})();
