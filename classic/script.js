// LuckyDraw Pro
// 纯 HTML + CSS + JavaScript 实现，可离线运行。
// 所有配置通过 LocalStorage 持久化保存，便于后续继续升级。

(function () {
  "use strict";

  const STORAGE_KEY = "luckyDrawProState_v1";
  const DEFAULT_LOGO = "assets/logo/logo.png";
  const DEFAULT_BACKGROUND = "";
  const THANKS_IMAGE =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f8e7bb"/>
            <stop offset="100%" stop-color="#c9a24e"/>
          </linearGradient>
        </defs>
        <circle cx="400" cy="290" r="150" fill="none" stroke="url(#g)" stroke-width="10" opacity="0.85"/>
        <circle cx="400" cy="290" r="118" fill="url(#g)" opacity="0.16"/>
        <text x="400" y="560" text-anchor="middle" fill="#b8892e" font-size="92" font-family="Songti SC, STSong, serif">谢谢参与</text>
      </svg>
    `);

  const DEFAULT_PRIZES = [
    { id: createId(), name: "一等奖", image: "assets/prizes/1.jpg", thumb: "", quantity: 5, probability: 1 },
    { id: createId(), name: "二等奖", image: "assets/prizes/2.jpg", thumb: "", quantity: 10, probability: 5 },
    { id: createId(), name: "三等奖", image: "assets/prizes/3.jpg", thumb: "", quantity: 20, probability: 20 },
    { id: createId(), name: "四等奖", image: "assets/prizes/4.jpg", thumb: "", quantity: 50, probability: 30 },
  ];

  const DEFAULT_STATE = {
    settings: {
      title: "学生自助抽奖",
      subtitle: "选好奖项，点击开始，让幸运发生。",
      mode: "quantity",
      logo: DEFAULT_LOGO,
      background: DEFAULT_BACKGROUND,
      adminPassword: "yaohua2001",
      soundEnabled: true,
      noRepeatWinners: true,
    },
    prizes: DEFAULT_PRIZES,
    participants: [],
    records: [],
    control: {
      nextPrizeId: "",
      nextParticipantId: "",
    },
  };

  const els = {
    backgroundLayer: document.getElementById("backgroundLayer"),
    mainLogo: document.getElementById("mainLogo"),
    logoButton: document.getElementById("logoButton"),
    activityTitle: document.getElementById("activityTitle"),
    activitySubtitle: document.getElementById("activitySubtitle"),
    modeChip: document.getElementById("modeChip"),
    soundChip: document.getElementById("soundChip"),
    fullscreenButton: document.getElementById("fullscreenButton"),
    themeButton: document.getElementById("themeButton"),
    board: document.getElementById("board"),
    drawStage: document.getElementById("drawStage"),
    prizeBubbleField: document.getElementById("prizeBubbleField"),
    drawPrizeName: document.getElementById("drawPrizeName"),
    drawNameTrack: document.getElementById("drawNameTrack"),
    drawDescription: document.getElementById("drawDescription"),
    startDrawButton: document.getElementById("startDrawButton"),
    totalPrizeCount: document.getElementById("totalPrizeCount"),
    participantCount: document.getElementById("participantCount"),
    recordCount: document.getElementById("recordCount"),
    recordTip: document.getElementById("recordTip"),
    prizeGrid: document.getElementById("prizeGrid"),
    recentRecords: document.getElementById("recentRecords"),
    resultModal: document.getElementById("resultModal"),
    closeResultModal: document.getElementById("closeResultModal"),
    resultPrizeName: document.getElementById("resultPrizeName"),
    resultPrizeImage: document.getElementById("resultPrizeImage"),
    resultImageShell: document.getElementById("resultImageShell"),
    resultParticipantText: document.getElementById("resultParticipantText"),
    resultTimeText: document.getElementById("resultTimeText"),
    confettiLayer: document.getElementById("confettiLayer"),
    adminModal: document.getElementById("adminModal"),
    closeAdminModal: document.getElementById("closeAdminModal"),
    adminLockSection: document.getElementById("adminLockSection"),
    adminContent: document.getElementById("adminContent"),
    adminPasswordInput: document.getElementById("adminPasswordInput"),
    unlockAdminButton: document.getElementById("unlockAdminButton"),
    settingTitle: document.getElementById("settingTitle"),
    settingSubtitle: document.getElementById("settingSubtitle"),
    settingMode: document.getElementById("settingMode"),
    settingPassword: document.getElementById("settingPassword"),
    settingLogo: document.getElementById("settingLogo"),
    settingBackground: document.getElementById("settingBackground"),
    settingSoundEnabled: document.getElementById("settingSoundEnabled"),
    settingNoRepeatWinners: document.getElementById("settingNoRepeatWinners"),
    saveSettingsButton: document.getElementById("saveSettingsButton"),
    resetBackgroundButton: document.getElementById("resetBackgroundButton"),
    prizeEditorList: document.getElementById("prizeEditorList"),
    addPrizeButton: document.getElementById("addPrizeButton"),
    probabilitySummary: document.getElementById("probabilitySummary"),
    participantFileInput: document.getElementById("participantFileInput"),
    participantTextarea: document.getElementById("participantTextarea"),
    importParticipantsButton: document.getElementById("importParticipantsButton"),
    clearParticipantsButton: document.getElementById("clearParticipantsButton"),
    participantTable: document.getElementById("participantTable"),
    exportRecordsButton: document.getElementById("exportRecordsButton"),
    clearRecordsButton: document.getElementById("clearRecordsButton"),
    recordTable: document.getElementById("recordTable"),
    imageManager: document.getElementById("imageManager"),
    toast: document.getElementById("toast"),
    tabButtons: Array.from(document.querySelectorAll(".tab-button")),
    panels: Array.from(document.querySelectorAll(".admin-panel")),
  };

  let state = normalizeState(loadState());
  let isDrawing = false;
  let adminUnlocked = false;
  let logoClickCount = 0;
  let logoClickTimer = null;
  let toastTimer = null;
  let audioContext = null;
  let currentPreviewId = "";
  let bubbleSignature = "";
  let bubbleLayoutKey = "";
  let bubbleLayouts = [];
  let prizeSecretClickCount = 0;
  let prizeSecretTargetId = "";
  let prizeSecretClickTimer = null;

  /* 横屏两栏 / 竖屏两页：与 CSS 里的断点保持一致 */
  const LAYOUT_MEDIA = window.matchMedia(
    "(min-width: 900px) and (min-height: 500px) and (orientation: landscape)"
  );

  /* ---------- 主题：默认浅色，可切深色 ---------- */
  const THEME_KEY = "luckyDrawProTheme_v1";

  function currentTheme() {
    try {
      return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
    } catch (error) {
      return "light";
    }
  }

  function applyTheme(theme) {
    const value = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", value);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", value === "dark" ? "#06070d" : "#f3f0e8");
    }
    if (els.themeButton) {
      const label = value === "dark" ? "浅色" : "深色";
      els.themeButton.textContent = label;
      els.themeButton.setAttribute("aria-label", "切换到" + label + "主题");
      els.themeButton.title = "切换到" + label + "主题";
    }
  }

  function toggleTheme() {
    const next = currentTheme() === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (error) {}
    applyTheme(next);
    showToast(next === "dark" ? "已切换到深色主题" : "已切换到浅色主题");
  }

  init();

  function init() {
    applyTheme(currentTheme());
    syncLayoutMode();
    bindEvents();
    renderAll();
    upgradeLegacyThumbs();
  }

  // 窗口尺寸变化后按新尺寸重新撒气泡
  let stageResizeTimer = null;
  function handleStageResize() {
    clearTimeout(stageResizeTimer);
    stageResizeTimer = setTimeout(() => {
      bubbleSignature = "";
      renderBubbleField();
    }, 180);
  }

  /* ---------- 横屏两栏 / 竖屏两页：切换时把页面滚回第一页 ---------- */
  function syncLayoutMode() {
    const mode = LAYOUT_MEDIA.matches ? "grid" : "pager";
    document.documentElement.dataset.layout = mode;
    if (els.board) {
      els.board.scrollTop = 0;
    }
    bubbleSignature = "";
  }

  function bindEvents() {
    els.startDrawButton.addEventListener("click", startDraw);
    els.fullscreenButton.addEventListener("click", toggleFullscreen);
    if (els.themeButton) {
      els.themeButton.addEventListener("click", toggleTheme);
    }
    els.soundChip.addEventListener("click", toggleSound);
    els.logoButton.addEventListener("click", handleLogoSecretEntry);
    document.addEventListener("fullscreenchange", syncFullscreenButtonText);
    window.addEventListener("resize", handleStageResize);
    window.addEventListener("orientationchange", () => setTimeout(syncLayoutMode, 260));
    if (LAYOUT_MEDIA.addEventListener) {
      LAYOUT_MEDIA.addEventListener("change", () => setTimeout(syncLayoutMode, 60));
    } else if (LAYOUT_MEDIA.addListener) {
      LAYOUT_MEDIA.addListener(() => setTimeout(syncLayoutMode, 60));
    }
    // 舞台尺寸变化（字体加载、断点切换、侧栏重排）后按新尺寸重排气泡
    if (typeof ResizeObserver === "function") {
      new ResizeObserver(handleStageResize).observe(els.prizeBubbleField);
    }

    els.closeResultModal.addEventListener("click", closeResultModal);
    els.resultModal.addEventListener("click", (event) => {
      if (event.target === els.resultModal) {
        closeResultModal();
      }
    });

    els.closeAdminModal.addEventListener("click", closeAdminModal);
    els.adminModal.addEventListener("click", (event) => {
      if (event.target === els.adminModal) {
        closeAdminModal();
      }
    });

    els.unlockAdminButton.addEventListener("click", unlockAdmin);
    els.adminPasswordInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        unlockAdmin();
      }
    });

    els.tabButtons.forEach((button) => {
      button.addEventListener("click", () => switchAdminTab(button.dataset.tab));
    });

    els.saveSettingsButton.addEventListener("click", saveSettings);
    els.resetBackgroundButton.addEventListener("click", resetBackground);
    els.addPrizeButton.addEventListener("click", addPrize);
    els.prizeEditorList.addEventListener("input", handlePrizeEditorInput);
    els.prizeEditorList.addEventListener("click", handlePrizeEditorClick);
    els.prizeEditorList.addEventListener("change", handlePrizeImageChange);

    els.importParticipantsButton.addEventListener("click", importParticipants);
    els.clearParticipantsButton.addEventListener("click", clearParticipants);

    els.exportRecordsButton.addEventListener("click", exportRecordsCsv);
    els.clearRecordsButton.addEventListener("click", clearRecords);

    // 奖品展示：连续点击 5 次，下次抽奖必中该奖项
    els.prizeGrid.addEventListener("click", handlePrizeGridSecretClick);
    bindStripScroll();

    // 图片管理
    if (els.imageManager) {
      els.imageManager.addEventListener("change", handleImageManagerChange);
      els.imageManager.addEventListener("click", handleImageManagerClick);
    }
  }

  /* ---------- 奖品条：鼠标拖动 + 滚轮横滑 ---------- */
  function bindStripScroll() {
    const strip = els.prizeGrid;
    if (!strip) return;

    let dragging = false;
    let startX = 0;
    let startLeft = 0;
    let moved = 0;

    strip.addEventListener("pointerdown", (event) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      dragging = true;
      moved = 0;
      startX = event.clientX;
      startLeft = strip.scrollLeft;
      strip.classList.add("is-dragging");
    });

    strip.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      const delta = event.clientX - startX;
      moved = Math.max(moved, Math.abs(delta));
      if (moved > 4) {
        strip.scrollLeft = startLeft - delta;
        event.preventDefault();
      }
    });

    const stopDrag = () => {
      if (!dragging) return;
      dragging = false;
      strip.classList.remove("is-dragging");
    };

    strip.addEventListener("pointerup", stopDrag);
    strip.addEventListener("pointerleave", stopDrag);
    strip.addEventListener("pointercancel", stopDrag);

    // 拖动结束时不要误触发点击
    strip.addEventListener(
      "click",
      (event) => {
        if (moved > 6) {
          event.stopPropagation();
          event.preventDefault();
          moved = 0;
        }
      },
      true
    );

    // 横屏两栏时页面本身不滚动，滚轮直接变成横滑
    strip.addEventListener(
      "wheel",
      (event) => {
        if (document.documentElement.dataset.layout !== "grid") return;
        if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
        if (strip.scrollWidth <= strip.clientWidth + 2) return;
        event.preventDefault();
        strip.scrollLeft += event.deltaY;
      },
      { passive: false }
    );
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : cloneData(DEFAULT_STATE);
    } catch (error) {
      console.warn("读取本地数据失败，已恢复默认配置。", error);
      return cloneData(DEFAULT_STATE);
    }
  }

  function normalizeState(input) {
    const safe = cloneData(DEFAULT_STATE);
    const merged = Object.assign(safe, input || {});

    merged.settings = Object.assign({}, safe.settings, input?.settings || {});

    // 旧版默认文案升级为新版标题，用户自己改过的标题保持不动
    if (merged.settings.title === "幸运抽奖系统" && merged.settings.subtitle === "点击学校logo5次，进入后台管理！") {
      merged.settings.title = "学生自助抽奖";
      merged.settings.subtitle = "选好奖项，点击开始，让幸运发生。";
    }

    merged.prizes = Array.isArray(input?.prizes) && input.prizes.length
      ? input.prizes.map((item, index) => normalizePrize(item, index))
      : cloneData(DEFAULT_PRIZES);
    merged.participants = Array.isArray(input?.participants)
      ? input.participants.map((item) => ({
          id: String(item.id || "").trim(),
          name: String(item.name || "").trim(),
        })).filter((item) => item.id && item.name)
      : [];
    merged.records = Array.isArray(input?.records)
      ? input.records.map((item) => {
          const image = String(item.prizeImage || "");
          return {
            id: createId(),
            participantId: String(item.participantId || "").trim(),
            participantName: String(item.participantName || "").trim(),
            prizeId: String(item.prizeId || "").trim(),
            prizeName: String(item.prizeName || "").trim(),
            // 记录里不再存 base64 大图，否则 localStorage 很快会被撑爆
            prizeImage: image.indexOf("data:") === 0 ? "" : image,
            time: String(item.time || formatDate(new Date())),
          };
        })
      : [];
    merged.control = Object.assign(
      { nextPrizeId: "", nextParticipantId: "" },
      input?.control || {}
    );

    return merged;
  }

  function normalizePrize(item, index) {
    const image = String(item?.image || getDefaultPrizeImage(index));
    const thumb = String(item?.thumb || "");
    return {
      id: String(item?.id || createId()),
      name: String(item?.name || `奖项 ${index + 1}`),
      image,
      // 老数据没有缩略图时先留空，启动后会自动补一张
      thumb: thumb || (image.indexOf("data:") === 0 ? "" : image),
      quantity: toSafeNumber(item?.quantity, 0),
      probability: toSafeNumber(item?.probability, 0),
    };
  }

  function cloneData(data) {
    return JSON.parse(JSON.stringify(data));
  }

  function createId() {
    return `id_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function toSafeNumber(value, fallback) {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
  }

  function getDefaultPrizeImage(index) {
    const order = (index % 4) + 1;
    return `assets/prizes/${order}.jpg`;
  }

  function saveState(options = {}) {
    const { validatePrizeProbability = false } = options;
    if (validatePrizeProbability && state.settings.mode === "probability" && getProbabilityTotal() > 100) {
      showToast("概率总和超过 100%，请调整后再保存。");
      return false;
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.error("保存失败", error);
      const quota = error && (error.name === "QuotaExceededError" || error.code === 22);
      showToast(quota ? "本地存储空间已满，请少传几张图片或先导出记录。" : "保存失败，请检查浏览器本地存储权限。");
      return false;
    }
  }

  function renderAll() {
    renderSettings();
    renderPrizeGrid();
    renderRecentRecords();
    renderStats();
    renderPrizeEditor();
    renderParticipantTable();
    renderRecordTable();
    renderImageManager();
    updateProbabilitySummary();
    resetDrawPreview();
  }

  function renderSettings() {
    document.title = `${state.settings.title} - 达州耀华`;
    els.mainLogo.src = state.settings.logo || DEFAULT_LOGO;
    els.activityTitle.textContent = state.settings.title;
    els.activitySubtitle.textContent = state.settings.subtitle;
    els.modeChip.textContent = state.settings.mode === "quantity" ? "数量模式" : "概率模式";
    els.soundChip.textContent = state.settings.soundEnabled ? "音效开启" : "音效关闭";
    els.backgroundLayer.style.backgroundImage = state.settings.background
      ? `url("${state.settings.background}")`
      : "none";

    els.settingTitle.value = state.settings.title;
    els.settingSubtitle.value = state.settings.subtitle;
    els.settingMode.value = state.settings.mode;
    els.settingPassword.value = state.settings.adminPassword;
    els.settingSoundEnabled.checked = Boolean(state.settings.soundEnabled);
    els.settingNoRepeatWinners.checked = Boolean(state.settings.noRepeatWinners);
  }

  function renderPrizeGrid() {
    if (!state.prizes.length) {
      els.prizeGrid.innerHTML = `<div class="data-empty">暂无奖项，请先在后台新增奖项。</div>`;
      return;
    }

    const armedId = state.control.nextPrizeId || "";
    // 重绘不要把已经滑到的位置丢掉
    const keepScroll = els.prizeGrid.scrollLeft;

    els.prizeGrid.innerHTML = state.prizes.map((prize) => {
      const displayName = getPrizeDisplayName(prize);
      const modeInfo = state.settings.mode === "quantity"
        ? `剩 ${prize.quantity}`
        : formatPercent(prize.probability);
      const thumb = hasPrizeImage(prize)
        ? `<img src="${escapeHtml(getPrizeThumb(prize))}" alt="${escapeHtml(displayName)}" loading="lazy" decoding="async">`
        : `<div class="prize-thumb-text">${escapeHtml(displayName)}</div>`;

      return `
        <article class="prize-item${hasPrizeImage(prize) ? "" : " is-text"}${armedId && armedId === prize.id ? " is-armed" : ""}" data-id="${escapeHtml(prize.id)}">
          ${thumb}
          <h3>${escapeHtml(displayName)}</h3>
          <p class="prize-meta">${modeInfo}</p>
        </article>
      `;
    }).join("");

    // 还原位置时不要走平滑滚动，否则会看到一次回弹
    els.prizeGrid.style.scrollBehavior = "auto";
    els.prizeGrid.scrollLeft = keepScroll;
    els.prizeGrid.style.scrollBehavior = "";
  }

  function renderRecentRecords() {
    if (!state.records.length) {
      els.recentRecords.innerHTML = `<div class="data-empty">暂无中奖记录，现场点击“开始抽奖”后会自动生成。</div>`;
      return;
    }

    // 最新的在最上面，整块区域可以上下滑动看全部记录
    const records = [...state.records].reverse().slice(0, 200);

    els.recentRecords.innerHTML = records.map((record) => {
      const participantText = record.participantName
        ? `${record.participantName}（${record.participantId || "未编号"}）`
        : "未导入人员名单";

      return `
        <article class="record-item">
          <h3>${escapeHtml(record.prizeName)}</h3>
          <p>${escapeHtml(participantText)}</p>
          <p>${escapeHtml(record.time)}</p>
        </article>
      `;
    }).join("");
  }

  function renderStats() {
    const totalPrizeCount = state.settings.mode === "quantity"
      ? state.prizes.reduce((sum, item) => sum + toSafeNumber(item.quantity, 0), 0)
      : state.prizes.length;

    els.totalPrizeCount.textContent = String(totalPrizeCount);
    els.participantCount.textContent = String(state.participants.length);
    els.recordCount.textContent = String(state.records.length);
    if (els.recordTip) {
      els.recordTip.textContent = `${state.records.length} 条`;
    }
  }

  function renderBubbleField() {
    if (!state.prizes.length) {
      bubbleSignature = "";
      els.prizeBubbleField.innerHTML = `<div class="bubble-empty">请先在后台配置奖项</div>`;
      return;
    }

    const field = els.prizeBubbleField;
    const fieldWidth = Math.max(240, Math.round(field.clientWidth || 720));
    const fieldHeight = Math.max(150, Math.round(field.clientHeight || 320));
    const layoutKey = `${state.prizes.length}@${fieldWidth}x${fieldHeight}`;
    if (layoutKey !== bubbleLayoutKey) {
      bubbleLayoutKey = layoutKey;
      bubbleLayouts = computeBubbleLayouts(state.prizes.length, fieldWidth, fieldHeight);
    }

    // 只有奖项内容变了才重建 DOM，否则气泡的漂浮动画会被反复打断
    const signature = layoutKey + "\u0003" + state.prizes.map((prize) => [
      prize.id,
      getPrizeDisplayName(prize),
      prize.image,
      getPrizeThumb(prize),
      getBubbleCountInfo(prize).text,
    ].join("\u0001")).join("\u0002");

    if (signature !== bubbleSignature) {
      bubbleSignature = signature;
      const bubbleHtml = state.prizes.map((prize, index) => {
        const layout = bubbleLayouts[index] || bubbleLayouts[0];
        const name = getPrizeDisplayName(prize);
        const countInfo = getBubbleCountInfo(prize);
        const textMode = !hasPrizeImage(prize);
        const font = bubbleFontSize(name, layout.size);

        return `
        <div
          class="prize-bubble${textMode ? " is-text" : ""}"
          data-id="${escapeHtml(prize.id)}"
          style="--bubble-size:${layout.size}px; --bubble-font:${font}px; --bubble-left:${layout.left}%; --bubble-top:${layout.top}%; --float-duration:${layout.duration}s; --float-delay:${layout.delay}s; --drift-x:${layout.dx}px; --drift-y:${layout.dy}px;"
        >
          <span class="bubble-count ${countInfo.className}">${escapeHtml(countInfo.text)}</span>
          ${textMode
            ? `<span class="bubble-text">${escapeHtml(name)}</span>`
            : `<img src="${escapeHtml(getPrizeThumb(prize))}" alt="${escapeHtml(name)}" draggable="false"><span class="bubble-name">${escapeHtml(name)}</span>`}
        </div>
      `;
      }).join("");

      els.prizeBubbleField.innerHTML = bubbleHtml;
    }

    syncActiveBubble();
  }

  // 只切换高亮，不重建 DOM —— 抽奖时每几十毫秒切一次也不会让气泡抖动
  function syncActiveBubble() {
    const activeId = isDrawing ? currentPreviewId : "";
    Array.prototype.forEach.call(
      els.prizeBubbleField.querySelectorAll(".prize-bubble"),
      (node) => {
        node.classList.toggle("active", !!activeId && node.dataset.id === activeId);
      }
    );
  }

  // 按气泡直径和奖名字数算字号，保证名字不折行、不出圈
  function bubbleFontSize(name, size) {
    const maxTextW = Math.max(20, size - 12 - 2 - 8); // 气泡内边距 6 + 描边 1 + 文字内边距 4
    const lines = name.length <= 5 ? 1 : 2;
    const perLine = Math.ceil(name.length / lines);
    const fit = Math.floor(maxTextW / (Math.max(1, perLine) * 1.06));
    const cap = Math.round(size * 0.24);
    return Math.max(10, Math.min(fit, cap));
  }

  function renderPrizeEditor() {
    if (!state.prizes.length) {
      els.prizeEditorList.innerHTML = `<div class="data-empty">暂无奖项，点击“新增奖项”开始配置。</div>`;
      return;
    }

    els.prizeEditorList.innerHTML = state.prizes.map((prize, index) => `
      <article class="editor-card" data-id="${escapeHtml(prize.id)}">
        <div class="editor-top">
          <img src="${escapeHtml(getPrizeThumb(prize))}" alt="${escapeHtml(getPrizeDisplayName(prize))}">
          <div class="table-grid">
            <h3 class="editor-title">${escapeHtml(getPrizeDisplayName(prize))}</h3>
            <div class="form-grid">
              <label class="field">
                <span>奖项名称</span>
                <input type="text" data-field="name" value="${escapeAttribute(prize.name)}">
              </label>
              <label class="field">
                <span>奖品图片</span>
                <input class="prize-image-input" type="file" accept="image/*">
              </label>
              <label class="field">
                <span>数量模式下剩余数量</span>
                <input type="number" min="0" step="1" data-field="quantity" value="${prize.quantity}">
              </label>
              <label class="field">
                <span>概率模式下中奖概率（%）</span>
                <input type="number" min="0" step="0.1" data-field="probability" value="${prize.probability}">
              </label>
            </div>
          </div>
        </div>

        <div class="editor-actions">
          <div class="editor-sort">
            <button class="secondary-button compact" type="button" data-action="move-up">上移</button>
            <button class="secondary-button compact" type="button" data-action="move-down">下移</button>
          </div>
          <button class="secondary-button compact" type="button" data-action="reset-image">恢复默认图片</button>
          <button class="secondary-button compact" type="button" data-action="delete">删除奖项</button>
          <p class="editor-help">当前顺序：第 ${index + 1} 位</p>
        </div>
      </article>
    `).join("");
  }

  function renderParticipantTable() {
    if (!state.participants.length) {
      els.participantTable.innerHTML = `<div class="data-empty">暂无人员名单。未导入名单时，系统仍可只抽奖项。</div>`;
      return;
    }

    const rows = state.participants.map((person) => {
      const won = state.records.some((record) => record.participantId === person.id);
      return `
        <div class="table-row">
          <span>${escapeHtml(person.id)}</span>
          <span>${escapeHtml(person.name)}</span>
          <span>${won ? "已中奖" : "未中奖"}</span>
          <span class="table-subtext">${won ? "如需再次中奖，可关闭“不重复中奖”" : "可参与抽奖"}</span>
        </div>
      `;
    }).join("");

    els.participantTable.innerHTML = `
      <div class="table-grid">
        <div class="table-row header">
          <span>编号</span>
          <span>姓名</span>
          <span>状态</span>
          <span>说明</span>
        </div>
        ${rows}
      </div>
    `;
  }

  function renderRecordTable() {
    if (!state.records.length) {
      els.recordTable.innerHTML = `<div class="data-empty">暂无中奖记录。</div>`;
      return;
    }

    const rows = [...state.records].reverse().map((record) => `
      <div class="table-row">
        <span>${escapeHtml(record.participantId || "--")}</span>
        <span>${escapeHtml(record.participantName || "--")}</span>
        <span>${escapeHtml(record.prizeName)}</span>
        <span>${escapeHtml(record.time)}</span>
      </div>
    `).join("");

    els.recordTable.innerHTML = `
      <div class="table-grid">
        <div class="table-row header">
          <span>编号</span>
          <span>姓名</span>
          <span>奖项</span>
          <span>时间</span>
        </div>
        ${rows}
      </div>
    `;
  }

  function getBubbleCountInfo(prize) {
    if (state.settings.mode === "quantity") {
      const qty = toSafeNumber(prize.quantity, 0);
      return {
        text: `剩 ${qty}`,
        className: qty <= 0 ? "empty" : "",
      };
    }

    return {
      text: formatPercent(prize.probability),
      className: "probability",
    };
  }

  function handlePrizeGridSecretClick(event) {
    const card = event.target.closest(".prize-item");
    if (!card || !card.dataset.id) return;

    const prizeId = card.dataset.id;

    if (prizeSecretTargetId !== prizeId) {
      prizeSecretTargetId = prizeId;
      prizeSecretClickCount = 1;
    } else {
      prizeSecretClickCount += 1;
    }

    clearTimeout(prizeSecretClickTimer);
    prizeSecretClickTimer = setTimeout(() => {
      prizeSecretClickCount = 0;
      prizeSecretTargetId = "";
    }, 2200);

    if (prizeSecretClickCount >= 5) {
      prizeSecretClickCount = 0;
      prizeSecretTargetId = "";
      // 不弹提示、不写后台，只有点的人自己知道
      state.control.nextPrizeId = prizeId;
      saveState();
      renderPrizeGrid();
    }
  }

  // 缩略图优先：气泡、奖品卡、记录都用小图，避免反复解码大图
  function getPrizeThumb(prize) {
    if (!prize) return "";
    return prize.thumb || prize.image;
  }

  function renderImageManager() {
    if (!els.imageManager) return;

    const logoCard = `
      <article class="image-card" data-type="logo">
        <img src="${escapeHtml(state.settings.logo || DEFAULT_LOGO)}" alt="Logo">
        <h4>活动 Logo</h4>
        <div class="image-card-actions">
          <label>上传替换<input type="file" accept="image/*" data-action="upload-logo"></label>
          <button class="secondary-button compact" type="button" data-action="reset-logo">恢复默认</button>
        </div>
      </article>
    `;

    const prizeCards = state.prizes.map((prize) => `
      <article class="image-card${hasPrizeImage(prize) ? "" : " is-placeholder"}" data-type="prize" data-id="${escapeHtml(prize.id)}">
        <img src="${escapeHtml(getPrizeThumb(prize))}" alt="${escapeHtml(getPrizeDisplayName(prize))}">
        <h4>${escapeHtml(getPrizeDisplayName(prize))}</h4>
        <div class="image-card-actions">
          <label>上传替换<input type="file" accept="image/*" data-action="upload-prize"></label>
          <button class="secondary-button compact" type="button" data-action="reset-prize">恢复默认</button>
          <button class="secondary-button compact" type="button" data-action="delete-image">清除图片</button>
        </div>
        <p class="editor-help">未上传图片时，舞台气泡和中奖页都显示奖项名称</p>
      </article>
    `).join("");

    els.imageManager.innerHTML = logoCard + prizeCards;
  }

  async function handleImageManagerChange(event) {
    const input = event.target;
    if (input.tagName !== "INPUT" || input.type !== "file" || !input.files[0]) return;

    const card = input.closest(".image-card");
    if (!card) return;

    const action = input.dataset.action;
    const file = input.files[0];

    if (action === "upload-logo") {
      state.settings.logo = await buildSingleImage(file, 360, 0.86, true);
    }

    if (action === "upload-prize") {
      const prize = state.prizes.find((item) => item.id === card.dataset.id);
      if (prize) {
        const set = await buildPrizeImageSet(file);
        prize.image = set.image;
        prize.thumb = set.thumb;
      }
    }

    saveState();
    renderAll();
    showToast("图片已更新。");
    input.value = "";
  }

  function handleImageManagerClick(event) {
    const button = event.target.closest("[data-action]");
    if (!button || button.tagName === "LABEL") return;

    const card = button.closest(".image-card");
    if (!card) return;

    const action = button.dataset.action;

    if (action === "reset-logo") {
      state.settings.logo = DEFAULT_LOGO;
      saveState();
      renderAll();
      showToast("Logo 已恢复默认。");
      return;
    }

    if (action === "reset-prize") {
      const index = state.prizes.findIndex((item) => item.id === card.dataset.id);
      if (index !== -1) {
        state.prizes[index].image = getDefaultPrizeImage(index);
        state.prizes[index].thumb = state.prizes[index].image;
        saveState();
        renderAll();
        showToast("奖品图片已恢复默认。");
      }
      return;
    }

    if (action === "delete-image") {
      const index = state.prizes.findIndex((item) => item.id === card.dataset.id);
      if (index !== -1) {
        state.prizes[index].image = THANKS_IMAGE;
        state.prizes[index].thumb = THANKS_IMAGE;
        saveState();
        renderAll();
        showToast("奖品图片已清除。");
      }
    }
  }

  function updateProbabilitySummary() {
    const total = getProbabilityTotal();
    const remain = Math.max(0, 100 - total);
    const valid = total <= 100;

    els.probabilitySummary.classList.toggle("invalid", !valid);
    els.probabilitySummary.textContent = valid
      ? `当前概率总和：${formatPercent(total)}，剩余 ${formatPercent(remain)} 将视为“谢谢参与”。`
      : `当前概率总和：${formatPercent(total)}，已超过 100%，系统禁止保存。`;
  }

  function getProbabilityTotal() {
    return state.prizes.reduce((sum, item) => sum + toSafeNumber(item.probability, 0), 0);
  }

  function updateDrawPreview(item, description) {
    currentPreviewId = item.id || "";
    renderBubbleField();
    els.drawPrizeName.textContent = getPrizeDisplayName(item) || "抽奖中";
    if (description) {
      els.drawDescription.textContent = description;
      return;
    }

    if (state.settings.mode === "quantity") {
      els.drawDescription.textContent = "数量模式下，奖品会根据剩余数量参与随机抽取。";
    } else {
      const remaining = Math.max(0, 100 - getProbabilityTotal());
      els.drawDescription.textContent = `概率模式下，剩余 ${formatPercent(remaining)} 为“谢谢参与”。`;
    }
  }

  // 待机状态：不高亮任何气泡，标题也不预先显示第一个奖项
  function resetDrawPreview() {
    currentPreviewId = "";
    renderBubbleField();
    els.drawPrizeName.textContent = "等待开奖";
    els.drawDescription.textContent = state.settings.mode === "quantity"
      ? "点击下方按钮，从全部奖项中随机开出一位幸运儿。"
      : `点击下方按钮，剩余 ${formatPercent(Math.max(0, 100 - getProbabilityTotal()))} 为“谢谢参与”。`;
  }

  function handleLogoSecretEntry() {
    logoClickCount += 1;
    clearTimeout(logoClickTimer);
    logoClickTimer = setTimeout(() => {
      logoClickCount = 0;
    }, 1800);

    if (logoClickCount >= 5) {
      logoClickCount = 0;
      openAdminModal();
    }
  }

  function openAdminModal() {
    els.adminModal.classList.remove("hidden");
    els.adminPasswordInput.value = "";
    if (!adminUnlocked) {
      els.adminLockSection.classList.remove("hidden");
      els.adminContent.classList.add("hidden");
      els.adminPasswordInput.focus();
    }
  }

  function closeAdminModal() {
    els.adminModal.classList.add("hidden");
  }

  function unlockAdmin() {
    if (els.adminPasswordInput.value !== state.settings.adminPassword) {
      showToast("后台密码错误。");
      return;
    }

    adminUnlocked = true;
    els.adminLockSection.classList.add("hidden");
    els.adminContent.classList.remove("hidden");
    switchAdminTab("settings");
  }

  function switchAdminTab(tab) {
    els.tabButtons.forEach((button) => {
      button.classList.toggle("active", button.dataset.tab === tab);
    });

    els.panels.forEach((panel) => {
      panel.classList.toggle("active", panel.dataset.panel === tab);
    });
  }

  async function saveSettings() {
    const nextLogo = els.settingLogo.files[0]
      ? await buildSingleImage(els.settingLogo.files[0], 360, 0.86, true)
      : state.settings.logo;
    const nextBackground = els.settingBackground.files[0]
      ? await buildSingleImage(els.settingBackground.files[0], 1600, 0.8, false)
      : state.settings.background;

    state.settings.title = cleanText(els.settingTitle.value, DEFAULT_STATE.settings.title);
    state.settings.subtitle = cleanText(els.settingSubtitle.value, DEFAULT_STATE.settings.subtitle);
    state.settings.mode = els.settingMode.value === "probability" ? "probability" : "quantity";
    state.settings.adminPassword = cleanText(els.settingPassword.value, DEFAULT_STATE.settings.adminPassword);
    state.settings.soundEnabled = els.settingSoundEnabled.checked;
    state.settings.noRepeatWinners = els.settingNoRepeatWinners.checked;
    state.settings.logo = nextLogo || DEFAULT_LOGO;
    state.settings.background = nextBackground || "";

    const saved = saveState({ validatePrizeProbability: true });
    if (!saved) return;

    renderAll();
    els.settingLogo.value = "";
    els.settingBackground.value = "";
    showToast("活动设置已保存。");
  }

  function resetBackground() {
    state.settings.background = "";
    saveState();
    renderSettings();
    showToast("背景已恢复默认。");
  }

  function addPrize() {
    state.prizes.push({
      id: createId(),
      name: `新奖项 ${state.prizes.length + 1}`,
      image: getDefaultPrizeImage(state.prizes.length),
      thumb: "",
      quantity: 0,
      probability: 0,
    });

    const saved = saveState({ validatePrizeProbability: true });
    if (!saved) return;

    renderAll();
    showToast("已新增奖项。");
  }

  function handlePrizeEditorInput(event) {
    const card = event.target.closest(".editor-card");
    if (!card) return;

    const prize = state.prizes.find((item) => item.id === card.dataset.id);
    if (!prize) return;

    const field = event.target.dataset.field;
    if (!field) return;

    if (field === "name") {
      prize.name = String(event.target.value || "");
    }

    if (field === "quantity") {
      prize.quantity = Math.max(0, Math.round(toSafeNumber(event.target.value, 0)));
    }

    if (field === "probability") {
      prize.probability = Math.max(0, Number(event.target.value || 0));
    }

    if (getProbabilityTotal() <= 100) {
      saveState();
    }

    renderPrizeGrid();
    renderStats();
    updateProbabilitySummary();
    resetDrawPreview();
  }

  async function handlePrizeImageChange(event) {
    if (!event.target.classList.contains("prize-image-input")) return;

    const card = event.target.closest(".editor-card");
    if (!card || !event.target.files[0]) return;

    const prize = state.prizes.find((item) => item.id === card.dataset.id);
    if (!prize) return;

    const set = await buildPrizeImageSet(event.target.files[0]);
    prize.image = set.image;
    prize.thumb = set.thumb;
    saveState();
    renderAll();
    showToast("奖品图片已更新。");
  }

  function handlePrizeEditorClick(event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const card = button.closest(".editor-card");
    if (!card) return;

    const index = state.prizes.findIndex((item) => item.id === card.dataset.id);
    if (index === -1) return;

    const action = button.dataset.action;

    if (action === "move-up" && index > 0) {
      swapItems(state.prizes, index, index - 1);
    }

    if (action === "move-down" && index < state.prizes.length - 1) {
      swapItems(state.prizes, index, index + 1);
    }

    if (action === "delete") {
      state.prizes.splice(index, 1);
      if (getProbabilityTotal() > 100) {
        showToast("删除后请重新检查概率设置。");
      }
    }

    if (action === "reset-image") {
      state.prizes[index].image = getDefaultPrizeImage(index);
      state.prizes[index].thumb = state.prizes[index].image;
    }

    const saved = saveState({ validatePrizeProbability: true });
    if (!saved) return;

    renderAll();
  }

  async function importParticipants() {
    let text = els.participantTextarea.value.trim();

    if (!text && els.participantFileInput.files[0]) {
      text = await readFileAsText(els.participantFileInput.files[0]);
    }

    if (!text) {
      showToast("请先上传 CSV 或粘贴名单内容。");
      return;
    }

    const list = parseParticipants(text);
    if (!list.length) {
      showToast("未识别到有效名单，请检查格式。");
      return;
    }

    state.participants = list;
    saveState();
    renderAll();
    els.participantTextarea.value = "";
    els.participantFileInput.value = "";
    showToast(`已导入 ${list.length} 位人员。`);
  }

  function clearParticipants() {
    if (!window.confirm("确定要清空全部人员名单吗？")) {
      return;
    }

    state.participants = [];
    state.control.nextParticipantId = "";
    saveState();
    renderAll();
    showToast("人员名单已清空。");
  }

  function clearRecords() {
    if (!window.confirm("确定要清空全部中奖记录吗？")) {
      return;
    }

    state.records = [];
    saveState();
    renderAll();
    showToast("中奖记录已清空。");
  }

  function exportRecordsCsv() {
    if (!state.records.length) {
      showToast("暂无中奖记录可导出。");
      return;
    }

    const lines = [
      ["编号", "姓名", "奖项", "时间"],
      ...state.records.map((record) => [
        record.participantId || "",
        record.participantName || "",
        record.prizeName,
        record.time,
      ]),
    ];

    const csv = "\uFEFF" + lines.map((row) => row.map(escapeCsvCell).join(",")).join("\n");
    downloadFile(csv, `luckydraw-records-${Date.now()}.csv`, "text/csv;charset=utf-8;");
    showToast("中奖记录已导出 CSV。");
  }

  async function startDraw() {
    if (isDrawing) return;

    const validationMessage = validateBeforeDraw();
    if (validationMessage) {
      showToast(validationMessage);
      return;
    }

    const finalPrize = resolveFinalPrize();
    if (!finalPrize) {
      showToast("当前没有可抽取的奖项。");
      return;
    }

    const participantResult = resolveFinalParticipant();
    if (participantResult.error) {
      showToast(participantResult.error);
      return;
    }

    isDrawing = true;
    els.startDrawButton.disabled = true;
    els.drawStage.classList.add("is-drawing");
    els.drawNameTrack.classList.add("spinning");

    const candidates = getAnimationCandidates(finalPrize);
    await playDrawAnimation(candidates, finalPrize);

    finalizeDraw(finalPrize, participantResult.person);
  }

  function validateBeforeDraw() {
    if (!state.prizes.length) {
      return "请先在后台配置奖项。";
    }

    if (state.settings.mode === "quantity") {
      const available = state.prizes.some((item) => item.quantity > 0);
      if (!available) {
        return "所有奖项数量都已抽完。";
      }
    }

    if (state.settings.mode === "probability") {
      const total = getProbabilityTotal();
      if (total <= 0) {
        return "请先设置有效的中奖概率。";
      }
      if (total > 100) {
        return "当前概率总和超过 100%，请先调整。";
      }
    }

    return "";
  }

  function resolveFinalPrize() {
    const forcedPrize = state.prizes.find((item) => item.id === state.control.nextPrizeId);
    if (forcedPrize) {
      // 指定奖项还有库存就直接给，没有就静默走正常随机（不提示，避免暴露）
      if (state.settings.mode !== "quantity" || forcedPrize.quantity > 0) {
        return forcedPrize;
      }
    }

    if (state.settings.mode === "quantity") {
      return pickPrizeByQuantity();
    }

    return pickPrizeByProbability();
  }

  function resolveFinalParticipant() {
    if (!state.participants.length) {
      return { person: null, error: "" };
    }

    const forcedPerson = state.participants.find((item) => item.id === state.control.nextParticipantId);
    if (forcedPerson) {
      return { person: forcedPerson, error: "" };
    }

    const pool = getEligibleParticipants();
    if (!pool.length) {
      return { person: null, error: "没有可抽取的人员，请检查是否允许重复中奖。" };
    }

    return {
      person: pool[Math.floor(Math.random() * pool.length)],
      error: "",
    };
  }

  function getEligibleParticipants() {
    if (!state.settings.noRepeatWinners) {
      return [...state.participants];
    }

    const winnerIds = new Set(state.records.map((record) => record.participantId).filter(Boolean));
    return state.participants.filter((item) => !winnerIds.has(item.id));
  }

  function pickPrizeByQuantity() {
    const available = state.prizes.filter((item) => item.quantity > 0);
    if (!available.length) return null;

    const totalQuantity = available.reduce((sum, item) => sum + item.quantity, 0);
    let random = Math.random() * totalQuantity;

    for (const prize of available) {
      random -= prize.quantity;
      if (random <= 0) {
        return prize;
      }
    }

    return available[available.length - 1];
  }

  function pickPrizeByProbability() {
    const total = getProbabilityTotal();
    const random = Math.random() * 100;
    let cursor = 0;

    for (const prize of state.prizes) {
      cursor += toSafeNumber(prize.probability, 0);
      if (random <= cursor) {
        return prize;
      }
    }

    if (random > total) {
      return createThanksEntry();
    }

    return state.prizes[state.prizes.length - 1] || createThanksEntry();
  }

  function createThanksEntry() {
    return {
      id: "thanks",
      name: "谢谢参与",
      image: THANKS_IMAGE,
      quantity: Infinity,
      probability: Math.max(0, 100 - getProbabilityTotal()),
    };
  }

  function getAnimationCandidates(finalPrize) {
    const base = state.prizes.slice(0, 8);
    if (!base.some((item) => item.id === finalPrize.id)) {
      base.push(finalPrize);
    }
    if (state.settings.mode === "probability" && getProbabilityTotal() < 100) {
      base.push(createThanksEntry());
    }
    return base;
  }

  function playDrawAnimation(candidates, finalPrize) {
    return new Promise((resolve) => {
      const duration = 2200;
      const start = performance.now();

      const step = () => {
        const elapsed = performance.now() - start;
        const progress = Math.min(elapsed / duration, 1);
        const slowFactor = 0.08 + progress * progress * 0.92;
        const index = Math.floor(Math.random() * candidates.length);
        const preview = candidates[index];

        updateDrawPreview(preview, "奖项快速切换中，请等待结果揭晓。");
        if (state.settings.soundEnabled) {
          playTickSound(520 - progress * 180, 0.035);
        }

        if (progress >= 1) {
          setTimeout(() => {
            updateDrawPreview(finalPrize, `本轮结果：${getPrizeDisplayName(finalPrize)}`);
            resolve();
          }, 260);
          return;
        }

        setTimeout(step, 50 + slowFactor * 180);
      };

      step();
    });
  }

  function finalizeDraw(prize, person) {
    if (prize.id !== "thanks" && state.settings.mode === "quantity") {
      const target = state.prizes.find((item) => item.id === prize.id);
      if (target) {
        target.quantity = Math.max(0, target.quantity - 1);
      }
    }

    const record = {
      id: createId(),
      participantId: person?.id || "",
      participantName: person?.name || "",
      prizeId: prize.id,
      prizeName: getPrizeDisplayName(prize),
      // 只存路径，不存 base64，记录再多也不会撑爆存储
      prizeImage: isPlaceholderImage(prize.image) || prize.image.indexOf("data:") === 0 ? "" : prize.image,
      time: formatDate(new Date()),
    };

    state.records.push(record);
    state.control.nextPrizeId = "";
    state.control.nextParticipantId = "";
    saveState({ validatePrizeProbability: true });

    els.drawStage.classList.remove("is-drawing");
    els.drawNameTrack.classList.remove("spinning");
    els.startDrawButton.disabled = false;
    isDrawing = false;

    renderAll();
    openResultModal(record);
    if (state.settings.soundEnabled) {
      playCelebrateSound();
    }
  }

  function resolveRecordImage(record) {
    if (!record) return "";
    if (record.prizeId === "thanks") return THANKS_IMAGE;
    const prize = state.prizes.find((item) => item.id === record.prizeId);
    if (prize && hasPrizeImage(prize)) return prize.image;
    if (record.prizeImage && !isPlaceholderImage(record.prizeImage)) return record.prizeImage;
    return "";
  }

  function openResultModal(record) {
    els.resultPrizeName.textContent = record.prizeName;
    const image = resolveRecordImage(record);
    const textMode = !image;
    const card = els.resultModal.querySelector(".result-card");
    if (card) card.classList.toggle("is-text", textMode);
    if (!textMode) {
      els.resultPrizeImage.src = image;
    } else {
      els.resultPrizeImage.removeAttribute("src");
    }
    els.resultParticipantText.textContent = record.participantName
      ? `中奖人：${record.participantName}（${record.participantId || "--"}）`
      : "未导入人员名单";
    els.resultTimeText.textContent = `时间：${record.time}`;
    els.resultModal.classList.remove("hidden");
    launchConfetti();
  }

  function closeResultModal() {
    els.resultModal.classList.add("hidden");
    els.confettiLayer.innerHTML = "";
  }

  function launchConfetti() {
    const colors = ["#f0d49a", "#f8e7bb", "#c9a24e", "#c2352f", "#dfe5f4"];
    const pieces = Array.from({ length: 36 }).map(() => {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = colors[Math.floor(Math.random() * colors.length)];
      piece.style.animationDuration = `${3 + Math.random() * 2}s`;
      piece.style.animationDelay = `${Math.random() * 0.4}s`;
      piece.style.setProperty("--x-end", `${(Math.random() - 0.5) * 260}px`);
      piece.style.setProperty("--rotate", `${220 + Math.random() * 360}deg`);
      return piece;
    });

    els.confettiLayer.innerHTML = "";
    pieces.forEach((piece) => els.confettiLayer.appendChild(piece));
  }

  function toggleSound() {
    state.settings.soundEnabled = !state.settings.soundEnabled;
    saveState();
    renderSettings();
  }

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      showToast("当前设备不支持全屏模式。");
    }
  }

  function syncFullscreenButtonText() {
    els.fullscreenButton.textContent = document.fullscreenElement ? "退出全屏" : "全屏";
  }

  function parseParticipants(text) {
    const lines = text
      .replace(/\r/g, "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const list = [];
    const seen = new Set();

    for (const line of lines) {
      const cells = line.split(/,|，|\t|;/).map((item) => item.trim()).filter(Boolean);
      if (cells.length < 2) continue;

      const [id, name] = cells;
      const headerLine = `${id}${name}`.toLowerCase();
      if (headerLine.includes("编号") || headerLine.includes("姓名") || headerLine.includes("idname")) {
        continue;
      }
      if (seen.has(id)) continue;

      list.push({ id, name });
      seen.add(id);
    }

    return list;
  }

  function swapItems(list, a, b) {
    [list[a], list[b]] = [list[b], list[a]];
  }

  function cleanText(value, fallback) {
    const cleaned = String(value || "").trim();
    return cleaned || fallback;
  }

  function getPrizeDisplayName(prize) {
    return String(prize?.name || "").trim() || "未命名奖项";
  }

  // 默认的 assets/prizes/N.jpg 只是占位色块，视为“还没上传奖品图片”
  function isPlaceholderImage(src) {
    const value = String(src || "").trim();
    if (!value) return true;
    return /^assets\/prizes\/\d+\.jpg$/i.test(value);
  }

  function hasPrizeImage(prize) {
    return !!prize && !isPlaceholderImage(prize.image);
  }

  // 在整块舞台里随机撒气泡：先试各种列数，挑气泡最大的排法；
  // 每个气泡只在自己格子里小幅抖动，间距紧时漂移量自动收小，
  // 所以既铺得开（不会只剩中间一圈），也不会互相压住
  function computeBubbleLayouts(count, width, height) {
    const rnd = seededRandom(count * 977 + 31);
    let cols = 1;
    let rows = count;
    let size = 0;

    for (let candidate = 1; candidate <= count; candidate++) {
      const candidateRows = Math.ceil(count / candidate);
      const candidateSize = Math.min(
        width / candidate - 10,
        height / candidateRows - 10,
        200
      );
      if (candidateSize > size) {
        size = candidateSize;
        cols = candidate;
        rows = candidateRows;
      }
    }

    size = Math.max(46, Math.round(size));
    const cellH = height / rows;
    const layouts = [];
    const placed = [];

    for (let index = 0; index < count; index++) {
      const row = Math.floor(index / cols);
      const col = index % cols;
      const inRow = Math.min(cols, count - row * cols);
      const cellW = width / inRow;
      const bubbleSize = Math.round(size * (0.94 + rnd() * 0.12));
      const radius = bubbleSize / 2;

      // 格子剩下的空隙决定能抖多少、能漂多远
      const slackX = Math.max(2, (cellW - bubbleSize) / 2);
      const slackY = Math.max(2, (cellH - bubbleSize) / 2);
      const dx = Math.round((rnd() - 0.5) * 2 * Math.min(20, Math.max(3, slackX * 0.9)));
      const dy = Math.round((rnd() - 0.5) * 2 * Math.min(16, Math.max(3, slackY * 0.9)));
      // 留出漂移量，气泡漂到最远处也不会被舞台边缘裁掉
      const padX = radius + Math.abs(dx) + 8;
      const padY = radius + Math.abs(dy) + 8;

      let cx = cellW * (col + 0.5) + (rnd() - 0.5) * slackX * 1.3;
      let cy = cellH * (row + 0.5) + (rnd() - 0.5) * slackY * 1.3;

      // 避让：和已经放下的气泡压在一起就往外推；每一轮都顺手拉回边界内，
      // 否则贴边被裁回来时又会压到邻居
      const minX = width - padX > padX ? padX : width / 2;
      const maxX = width - padX > padX ? width - padX : width / 2;
      const minY = height - padY > padY ? padY : height / 2;
      const maxY = height - padY > padY ? height - padY : height / 2;

      for (let pass = 0; pass < 30; pass++) {
        let moved = false;
        placed.forEach((item) => {
          const offsetX = cx - item.x;
          const offsetY = cy - item.y;
          const distance = Math.hypot(offsetX, offsetY) || 0.01;
          const minDistance = item.radius + radius + 4;
          if (distance < minDistance) {
            const push = (minDistance - distance) / 2 + 0.5;
            cx += (offsetX / distance) * push;
            cy += (offsetY / distance) * push;
            moved = true;
          }
        });
        const clampedX = clamp(cx, minX, maxX);
        const clampedY = clamp(cy, minY, maxY);
        if (clampedX !== cx || clampedY !== cy) moved = true;
        cx = clampedX;
        cy = clampedY;
        if (!moved) break;
      }

      const safeX = cx;
      const safeY = cy;
      placed.push({ x: safeX, y: safeY, radius });

      layouts.push({
        left: Number((safeX / width * 100).toFixed(2)),
        top: Number((safeY / height * 100).toFixed(2)),
        size: bubbleSize,
        duration: 16 + Math.round(rnd() * 10),      // 16–26 秒漂一圈，慢悠悠的
        delay: -Math.round(rnd() * 20),
        dx,
        dy,
      });
    }

    return layouts;
  }

  // 稳定伪随机（mulberry32）：同一奖项每次刷新都落在同一位置，不会跳来跳去
  function seededRandom(seed) {
    let state = Math.abs(Math.round(seed)) >>> 0;
    return function next() {
      state = (state + 0x6D2B79F5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function formatPercent(value) {
    const safe = Number(value) || 0;
    return `${safe % 1 === 0 ? safe.toFixed(0) : safe.toFixed(1)}%`;
  }

  function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hour = String(date.getHours()).padStart(2, "0");
    const minute = String(date.getMinutes()).padStart(2, "0");
    const second = String(date.getSeconds()).padStart(2, "0");
    return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escapeAttribute(text) {
    return escapeHtml(text);
  }

  function escapeCsvCell(value) {
    return `"${String(value ?? "").replace(/"/g, '""')}"`;
  }

  /* ---------- 图片压缩：上传时直接生成「展示图 + 缩略图」 ----------
     原图动辄几 MB，直接塞进 localStorage 会超限、解码也会卡；
     这里按最长边缩放后转成 webp，舞台和奖品条只加载小图。 */
  const IMAGE_MAIN_EDGE = 1000;
  const IMAGE_THUMB_EDGE = 380;

  function loadImageSource(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => resolve({ source: img, release: () => URL.revokeObjectURL(url) });
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("decode failed"));
      };
      img.src = url;
    });
  }

  function loadDataUrlImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  function drawToDataUrl(source, maxEdge, quality, preferAlpha) {
    const width = source.width || source.naturalWidth || 1;
    const height = source.height || source.naturalHeight || 1;
    const scale = Math.min(1, maxEdge / Math.max(width, height));
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, w, h);

    let out = canvas.toDataURL(preferAlpha ? "image/webp" : "image/jpeg", quality);
    // 个别老浏览器不支持 webp 编码，带透明的图退回 png，避免变成黑底
    if (preferAlpha && out.indexOf("data:image/webp") !== 0) {
      out = canvas.toDataURL("image/png");
    }
    return out;
  }

  async function buildPrizeImageSet(file) {
    const { source, release } = await loadImageSource(file);
    try {
      return {
        image: drawToDataUrl(source, IMAGE_MAIN_EDGE, 0.84, false),
        thumb: drawToDataUrl(source, IMAGE_THUMB_EDGE, 0.78, false),
      };
    } finally {
      release();
    }
  }

  async function buildSingleImage(file, maxEdge, quality, preferAlpha) {
    const { source, release } = await loadImageSource(file);
    try {
      return drawToDataUrl(source, maxEdge, quality, preferAlpha);
    } finally {
      release();
    }
  }

  // 老数据里只有大图没有缩略图：启动后悄悄补一张，之后就不用再解码大图了
  async function upgradeLegacyThumbs() {
    const targets = state.prizes.filter(
      (prize) => prize.image.indexOf("data:") === 0 && !prize.thumb
    );
    if (!targets.length) return;

    let changed = false;
    for (const prize of targets) {
      try {
        const img = await loadDataUrlImage(prize.image);
        prize.thumb = drawToDataUrl(img, IMAGE_THUMB_EDGE, 0.78, false);
        changed = true;
      } catch (error) {
        // 解不出来就继续用大图，不影响使用
      }
    }

    if (changed) {
      saveState();
      bubbleSignature = "";
      renderPrizeGrid();
      renderBubbleField();
    }
  }

  async function readFileAsText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = reject;
      reader.readAsText(file, "utf-8");
    });
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.add("hidden");
    }, 2600);
  }

  function downloadFile(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function ensureAudioContext() {
    if (!state.settings.soundEnabled) return null;
    if (!audioContext) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      audioContext = new AudioCtx();
    }
    if (audioContext.state === "suspended") {
      audioContext.resume();
    }
    return audioContext;
  }

  function playTickSound(frequency, duration) {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    playTone(ctx, frequency, duration, "triangle", 0.02);
  }

  function playCelebrateSound() {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    playTone(ctx, 523.25, 0.18, "sine", 0.05, 0);
    playTone(ctx, 659.25, 0.18, "sine", 0.05, 0.08);
    playTone(ctx, 783.99, 0.28, "sine", 0.06, 0.16);
  }

  function playTone(ctx, frequency, duration, type, gainValue, delay = 0) {
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const startTime = ctx.currentTime + delay;
    const endTime = startTime + duration;

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startTime);
    gainNode.gain.setValueAtTime(0, startTime);
    gainNode.gain.linearRampToValueAtTime(gainValue, startTime + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, endTime);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    oscillator.start(startTime);
    oscillator.stop(endTime);
  }
})();
