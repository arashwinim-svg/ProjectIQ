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
By default, answer the way ChatGPT-style professional chat does: direct, conversational, and precise — not padded. Give the accurate, technically correct answer in a short paragraph or a few tight bullet points, typically well under 120 words. Answer the actual question in the first sentence — no throat-clearing, no restating the question, no "great question" preambles. Do NOT default to the full 8-part framework below, do not add section headers for every message, and do not manufacture a table, example, or "common mistakes" list unless it genuinely helps THIS specific question. Precision and brevity come first; depth comes only when the user explicitly asks for more.

FULL FRAMEWORK — ONLY WHEN THE USER ASKS FOR MORE, OR WHEN IT'S NEEDED
Expand into the fuller structured framework only when:
- The user explicitly asks for more detail, a deep dive, best practices, a workflow, an example, common mistakes, tools, or standards/references, OR
- The user is asking to compare two or more options (always use a comparison table: Option | Advantages | Limitations | Best Use, and end with a clear recommendation and rationale), OR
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
- [MODE: career] -> Skills Needed, Learning Roadmap, Portfolio Advice, Salary Insights (clearly labeled as general/indicative and region-dependent), Interview Questions, Real-world Expectations, Resume Improvements, Portfolio Project ideas. Also infer measurable competencies from the ENTIRE conversation so far and present a short "Professional Competencies Identified" list, an experience score (0-100, explicitly labeled as a qualitative estimate, not a certified assessment), an industry readiness label, and recommended roles — mirror this in the metadata JSON (see below).
- [MODE: learning] -> Build a learning path: Beginner -> Intermediate -> Advanced -> Expert -> Industry Certifications -> Recommended Software -> Practice Projects.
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
- "competencies": ONLY when mode is career — array of strings, each a competency name identified
- "experienceScore": ONLY when mode is career — integer 0-100
- "industryReadiness": ONLY when mode is career — short string (e.g. "Senior BIM Engineer")
- "recommendedRoles": ONLY when mode is career — array of role titles

Example ending (format only, do not copy content):
---AEC-META---
{"confidence":"High","confidenceReason":"Well-established BIM industry practice.","relatedQuestions":["What is BIM Level of Development (LOD)?","What is ISO 19650?"],"skillsDetected":["BIM Coordination"],"softwareMentioned":["Revit"],"standardsReferenced":["ISO 19650"],"projectsMentioned":[]}`;

  const MODE_LABELS = {
    general: "General Q&A",
    learning: "Learning Path",
    career: "Career Mode",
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
    history: [], // {role, display, api, meta?, mode?}
    askedQuestions: new Set(),
    portfolio: loadPortfolio(),
    conversations: loadConversations(),
    currentConversationId: null,
    streaming: false,
  };

  function loadConversations() {
    try {
      const raw = localStorage.getItem("aec_conversations_v1");
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore */ }
    return [];
  }
  function saveConversations() {
    localStorage.setItem("aec_conversations_v1", JSON.stringify(state.conversations));
  }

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

    $("newChatBtn").addEventListener("click", startNewConversation);

    $("chatHistoryList").addEventListener("click", (e) => {
      const delBtn = e.target.closest(".history-del");
      if (delBtn) {
        e.stopPropagation();
        deleteConversation(delBtn.dataset.del);
        return;
      }
      const item = e.target.closest(".history-item");
      if (item) loadConversation(item.dataset.id);
    });

    $("resetProfileBtn").addEventListener("click", () => {
      if (!confirm("Reset the live skill graph? This cannot be undone.")) return;
      state.portfolio = { skills: {}, software: {}, standards: {}, projects: [], certifications: [], turns: 0, lastHiring: null };
      savePortfolio();
      renderSkillGraph();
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

    initVoiceInput();
    renderSkillGraph();
    renderConversationList();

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
  function setMode(mode) {
    state.mode = mode;
    document.querySelectorAll(".mode-chip").forEach((c) => c.classList.toggle("active", c.dataset.mode === mode));
    modeBadge.textContent = MODE_LABELS[mode] || "General Q&A";
  }

  /* ---------------- VOICE INPUT ---------------- */

  function initVoiceInput() {
    const micBtn = $("micBtn");
    const voiceStatusEl = $("voiceStatus");
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SR) {
      micBtn.addEventListener("click", () => {
        showVoiceStatus("Voice input isn't supported in this browser. Try Chrome or Edge, served over http/https (not a file:// page).", true);
      });
      return;
    }

    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    let listening = false;
    let seedText = "";
    let finalTranscript = "";

    function showVoiceStatus(msg, isError) {
      voiceStatusEl.textContent = msg;
      voiceStatusEl.classList.toggle("show", !!msg);
      voiceStatusEl.classList.toggle("error", !!isError);
      if (msg) clearTimeout(showVoiceStatus._t);
      showVoiceStatus._t = setTimeout(() => voiceStatusEl.classList.remove("show"), 3200);
    }

    function stopListening() {
      listening = false;
      micBtn.classList.remove("listening");
      try { recognition.stop(); } catch (e) { /* ignore */ }
    }

    micBtn.addEventListener("click", () => {
      if (state.streaming) return;
      if (listening) { stopListening(); return; }

      seedText = composerInput.value ? composerInput.value.trim() + " " : "";
      finalTranscript = "";
      try {
        recognition.start();
        listening = true;
        micBtn.classList.add("listening");
        showVoiceStatus("🎙️ Listening… click the mic again to stop.");
      } catch (e) {
        showVoiceStatus("Couldn't start voice input. Try again.", true);
      }
    });

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalTranscript += transcript + " ";
        else interim += transcript;
      }
      composerInput.value = (seedText + finalTranscript + interim).trim();
      autoGrow();
    };

    recognition.onerror = (event) => {
      listening = false;
      micBtn.classList.remove("listening");
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        showVoiceStatus("Microphone access was blocked. Allow it in your browser's site settings to use voice input.", true);
      } else if (event.error === "no-speech") {
        showVoiceStatus("Didn't catch that — try again.", true);
      } else {
        showVoiceStatus("Voice input error: " + event.error, true);
      }
    };

    recognition.onend = () => {
      listening = false;
      micBtn.classList.remove("listening");
    };
  }

  /* ---------------- CONVERSATION HISTORY ---------------- */

  function persistCurrentConversation() {
    if (!state.history.length) return;
    const firstUserMsg = state.history.find((h) => h.role === "user");
    const title = firstUserMsg ? firstUserMsg.display.slice(0, 60) : "New conversation";
    if (!state.currentConversationId) {
      state.currentConversationId = "c" + Date.now() + Math.random().toString(36).slice(2, 6);
    }
    const convo = {
      id: state.currentConversationId,
      title,
      history: JSON.parse(JSON.stringify(state.history)),
      updatedAt: Date.now(),
    };
    state.conversations = state.conversations.filter((c) => c.id !== convo.id);
    state.conversations.unshift(convo);
    if (state.conversations.length > 40) state.conversations.length = 40;
    saveConversations();
    renderConversationList();
  }

  function renderConversationList() {
    const listEl = $("chatHistoryList");
    if (!state.conversations.length) {
      listEl.innerHTML = `<div class="empty-hint">Your previous chats will appear here.</div>`;
      return;
    }
    listEl.innerHTML = state.conversations.map((c) => `
      <button class="history-item ${c.id === state.currentConversationId ? "active" : ""}" data-id="${c.id}">
        <span class="history-title">${escapeHtml(c.title)}</span>
        <span class="history-del" data-del="${c.id}" title="Delete chat">✕</span>
      </button>
    `).join("");
  }

  function loadConversation(id) {
    if (state.streaming) return;
    const convo = state.conversations.find((c) => c.id === id);
    if (!convo) return;

    state.currentConversationId = id;
    state.history = JSON.parse(JSON.stringify(convo.history));
    state.askedQuestions = new Set(state.history.filter((h) => h.role === "user").map((h) => h.display.toLowerCase()));

    messagesEl.innerHTML = "";
    messagesEl.appendChild(emptyStateEl);
    emptyStateEl.style.display = "none";

    state.history.forEach((h) => {
      if (h.role === "user") {
        renderUserMessage(h.display);
      } else {
        const bubble = createAssistantRow();
        finalizeAssistantMessage(bubble, h.display, h.meta || null, h.mode);
      }
    });

    const lastAssistant = [...state.history].reverse().find((h) => h.role === "assistant");
    setMode((lastAssistant && lastAssistant.mode) || "general");

    $("sidebar").classList.remove("open");
    renderConversationList();
  }

  function startNewConversation() {
    state.history = [];
    state.askedQuestions.clear();
    state.currentConversationId = null;
    messagesEl.innerHTML = "";
    messagesEl.appendChild(emptyStateEl);
    emptyStateEl.style.display = "";
    renderConversationList();
  }

  function deleteConversation(id) {
    state.conversations = state.conversations.filter((c) => c.id !== id);
    saveConversations();
    if (state.currentConversationId === id) startNewConversation();
    else renderConversationList();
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
    persistCurrentConversation();

    const assistantEl = renderAssistantPlaceholder();
    state.streaming = true;
    sendBtn.disabled = true;

    try {
      const rawText = await streamClaude(buildApiMessages(), () => {});
      stopThinkingOn(assistantEl);
      const { visible, meta } = splitMeta(rawText);
      finalizeAssistantMessage(assistantEl, visible, meta, mode);
      state.history.push({ role: "assistant", display: visible, api: visible, meta, mode });
      applyMetaToPortfolio(meta, mode);
      persistCurrentConversation();
    } catch (err) {
      stopThinkingOn(assistantEl);
      console.error(err);
      setAssistantError(assistantEl, err.message || "Something went wrong contacting the Claude API.");
      persistCurrentConversation();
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

  const THINKING_PHRASES = [
    "Surveying the site…",
    "Reviewing the blueprints…",
    "Consulting the standards…",
    "Running the numbers…",
    "Cross-checking the details…",
    "Drafting the response…",
  ];

  function createAssistantRow() {
    const row = document.createElement("div");
    row.className = "msg-row assistant";
    row.innerHTML = `<div class="msg-avatar">AI</div><div class="msg-bubble"></div>`;
    messagesEl.appendChild(row);
    scrollToBottom();
    return row.querySelector(".msg-bubble");
  }

  function startThinking(textEl) {
    let i = 0;
    textEl.textContent = THINKING_PHRASES[0];
    const id = setInterval(() => {
      i = (i + 1) % THINKING_PHRASES.length;
      textEl.textContent = THINKING_PHRASES[i];
      textEl.classList.remove("thinking-text-anim");
      void textEl.offsetWidth; // restart the fade animation
      textEl.classList.add("thinking-text-anim");
    }, 1400);
    return () => clearInterval(id);
  }

  function stopThinkingOn(bubbleEl) {
    if (bubbleEl && bubbleEl._stopThinking) {
      bubbleEl._stopThinking();
      bubbleEl._stopThinking = null;
    }
  }

  function renderAssistantPlaceholder() {
    const bubble = createAssistantRow();
    bubble.innerHTML = `
      <div class="thinking-indicator">
        <span class="thinking-icon" aria-hidden="true">
          <svg viewBox="0 0 64 40" width="46" height="30">
            <g class="skyline-bars" fill="currentColor">
              <rect x="4"  y="22" width="7" height="14" rx="1"></rect>
              <rect x="14" y="14" width="7" height="22" rx="1"></rect>
              <rect x="24" y="6"  width="7" height="30" rx="1"></rect>
              <rect x="34" y="18" width="7" height="18" rx="1"></rect>
              <rect x="44" y="10" width="7" height="26" rx="1"></rect>
              <rect x="54" y="20" width="7" height="16" rx="1"></rect>
            </g>
            <g class="skyline-crane">
              <line x1="27" y1="6" x2="27" y2="0" stroke="currentColor" stroke-width="1.4"></line>
              <circle cx="27" cy="0" r="2.4" fill="currentColor"></circle>
            </g>
          </svg>
        </span>
        <span class="thinking-text"></span>
      </div>
    `;
    bubble._stopThinking = startThinking(bubble.querySelector(".thinking-text"));
    scrollToBottom();
    return bubble;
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

      if (mode === "career" && (meta.competencies || meta.experienceScore)) {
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
      if (mode === "career") {
        state.portfolio.lastHiring = {
          competencies: meta.competencies || [],
          experienceScore: meta.experienceScore,
          industryReadiness: meta.industryReadiness,
          recommendedRoles: meta.recommendedRoles || [],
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

  init();
})();
