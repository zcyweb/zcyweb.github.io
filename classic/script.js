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

  // 默认四个奖项：三等奖 45 / 二等奖 30 / 一等奖 20 / 特等奖 5
  const DEFAULT_PRIZES = [
    { id: createId(), name: "三等奖", image: "assets/prizes/1.jpg", thumb: "", quantity: 45, probability: 45 },
    { id: createId(), name: "二等奖", image: "assets/prizes/2.jpg", thumb: "", quantity: 30, probability: 30 },
    { id: createId(), name: "一等奖", image: "assets/prizes/3.jpg", thumb: "", quantity: 20, probability: 20 },
    { id: createId(), name: "特等奖", image: "assets/prizes/4.jpg", thumb: "", quantity: 5, probability: 5 },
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
    activityTitle: document.getElementById("activityTitle"),
    activitySubtitle: document.getElementById("activitySubtitle"),
    modeChip: document.getElementById("modeChip"),
    soundChip: document.getElementById("soundChip"),
    fullscreenButton: document.getElementById("fullscreenButton"),
    themeButton: document.getElementById("themeButton"),
    adminButton: document.getElementById("adminButton"),
    board: document.getElementById("board"),
    boardPageDraw: document.getElementById("boardPageDraw"),
    boardPageSide: document.getElementById("boardPageSide"),
    pageHint: document.getElementById("pageHint"),
    pagerRail: document.getElementById("pagerRail"),
    pagerDots: Array.from(document.querySelectorAll(".pager-dot")),
    drawStage: document.getElementById("drawStage"),
    prizeBubbleField: document.getElementById("prizeBubbleField"),
    startDrawButton: document.getElementById("startDrawButton"),
    startDrawLabel: document.getElementById("startDrawLabel"),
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
    clearAllCacheButton: document.getElementById("clearAllCacheButton"),
    prizeEditorList: document.getElementById("prizeEditorList"),
    addPrizeButton: document.getElementById("addPrizeButton"),
    restoreDefaultPrizesButton: document.getElementById("restoreDefaultPrizesButton"),
    prizeFolderButton: document.getElementById("prizeFolderButton"),
    prizeFolderInput: document.getElementById("prizeFolderInput"),
    probabilitySummary: document.getElementById("probabilitySummary"),
    participantTextarea: document.getElementById("participantTextarea"),
    importParticipantsButton: document.getElementById("importParticipantsButton"),
    clearParticipantsButton: document.getElementById("clearParticipantsButton"),
    participantTable: document.getElementById("participantTable"),
    exportRecordsButton: document.getElementById("exportRecordsButton"),
    clearRecordsButton: document.getElementById("clearRecordsButton"),
    recordTable: document.getElementById("recordTable"),
    imageManager: document.getElementById("imageManager"),
    confirmLayer: document.getElementById("confirmLayer"),
    confirmTitle: document.getElementById("confirmTitle"),
    confirmText: document.getElementById("confirmText"),
    confirmActions: document.getElementById("confirmActions"),
    toast: document.getElementById("toast"),
    tabButtons: Array.from(document.querySelectorAll(".tab-button")),
    panels: Array.from(document.querySelectorAll(".admin-panel")),
  };

  let state = normalizeState(loadState());
  let isDrawing = false;
  let adminUnlocked = false;
  let toastTimer = null;
  let audioContext = null;
  let currentPreviewId = "";
  let bubbleSignature = "";
  let bubbleLayoutKey = "";
  let bubbleLayouts = [];
  let prizeSecretClickCount = 0;
  let prizeSecretTargetId = "";
  let prizeSecretClickTimer = null;
  let pagerTicking = false;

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
      syncPrizeCardWidth();
      updatePager();
    }, 180);
  }

  /* 奖品卡宽度 = 每一排的高度 × 0.82；奖项少的时候把列宽撑开填满，不留大片空白 */
  function syncPrizeCardWidth() {
    const strip = els.prizeGrid;
    if (!strip) return;
    const height = strip.clientHeight;
    if (!height) return;

    const style = getComputedStyle(strip);
    const gap = parseFloat(style.rowGap) || 8;
    const rowHeight = Math.max(52, (height - gap - 8) / 2);
    let width = rowHeight * 0.82;

    const columns = Math.max(1, Math.ceil(state.prizes.length / 2));
    const available = strip.clientWidth - 4;
    if (columns * (width + gap) - gap < available) {
      width = (available - gap * (columns - 1)) / columns;
    }

    // 撑开也别太扁，最多到高度的一半再多一点
    width = Math.min(width, rowHeight * 1.45);
    width = Math.round(Math.min(260, Math.max(78, width)));
    strip.style.setProperty("--card-w", `${width}px`);
  }

  /* ---------- 横屏两栏 / 竖屏两页：切换时把页面滚回第一页 ---------- */
  function syncLayoutMode() {
    const mode = LAYOUT_MEDIA.matches ? "grid" : "pager";
    document.documentElement.dataset.layout = mode;
    if (els.board) {
      els.board.style.scrollBehavior = "auto";
      els.board.scrollTop = 0;
      els.board.style.scrollBehavior = "";
    }
    bubbleSignature = "";
    syncPrizeCardWidth();
    updatePager();
  }

  /* ---------- 翻页：右侧指示点 + 底部提示 + 键盘 ---------- */
  function isPagerMode() {
    return document.documentElement.dataset.layout !== "grid";
  }

  function currentPage() {
    if (!isPagerMode()) return 0;
    const board = els.board;
    if (!board) return 0;
    return board.scrollTop > board.clientHeight * 0.5 ? 1 : 0;
  }

  function goToPage(index) {
    if (!isPagerMode() || !els.board) return;
    const target = Math.max(0, Math.min(1, index)) * els.board.clientHeight;
    els.board.scrollTo({ top: target, behavior: "smooth" });
  }

  function requestPagerSync() {
    if (pagerTicking) return;
    pagerTicking = true;
    requestAnimationFrame(() => {
      pagerTicking = false;
      updatePager();
    });
  }

  // 滑动过程中先暂停气泡漂浮，手指离开再恢复：翻页更跟手
  let scrollIdleTimer = null;
  function handleBoardScroll() {
    if (els.board) {
      els.board.classList.add("is-scrolling");
      clearTimeout(scrollIdleTimer);
      scrollIdleTimer = setTimeout(() => els.board.classList.remove("is-scrolling"), 150);
    }
    requestPagerSync();
  }

  function updatePager() {
    const page = currentPage();
    els.pagerDots.forEach((dot, index) => {
      dot.classList.toggle("is-active", index === page);
      dot.setAttribute("aria-current", index === page ? "true" : "false");
    });
    if (els.boardPageDraw) {
      els.boardPageDraw.classList.toggle("is-offscreen", page === 1);
    }
  }

  function isTypingTarget(node) {
    if (!node || node.nodeType !== 1) return false;
    const tag = node.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || node.isContentEditable;
  }

  // 空格：待机时抽奖；结果出来后先回抽奖界面，绝不连着抽下一位（防误触）
  function handleGlobalKeydown(event) {
    if (event.defaultPrevented || isTypingTarget(event.target)) return;
    // 确认层开着的时候，空格和方向键都不该去动抽奖
    if (isConfirmOpen()) return;

    const resultOpen = !els.resultModal.classList.contains("hidden");
    const adminOpen = !els.adminModal.classList.contains("hidden");

    if (adminOpen) {
      if (event.key === "Escape") closeAdminModal();
      return;
    }

    if (event.key === "Escape") {
      if (resultOpen) {
        event.preventDefault();
        closeResultModal();
      }
      return;
    }

    if (event.code === "Space" || event.key === " ") {
      if (event.repeat) return;
      event.preventDefault();
      if (resultOpen) {
        closeResultModal();
        return;
      }
      if (isDrawing) return;
      startDraw();
      return;
    }

    if (resultOpen || !isPagerMode()) return;

    if (event.key === "ArrowDown" || event.key === "PageDown") {
      event.preventDefault();
      goToPage(1);
    } else if (event.key === "ArrowUp" || event.key === "PageUp") {
      event.preventDefault();
      goToPage(0);
    }
  }

  function bindEvents() {
    els.startDrawButton.addEventListener("click", () => {
      // 点完就交还焦点，避免空格键同时触发按钮点击
      els.startDrawButton.blur();
      startDraw();
    });
    els.fullscreenButton.addEventListener("click", toggleFullscreen);
    if (els.themeButton) {
      els.themeButton.addEventListener("click", toggleTheme);
    }
    els.soundChip.addEventListener("click", toggleSound);
    if (els.adminButton) {
      els.adminButton.addEventListener("click", openAdminModal);
    }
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
      // 奖品框高度一变，卡片宽度跟着重算，两排卡永远填满框
      new ResizeObserver(syncPrizeCardWidth).observe(els.prizeGrid);
    }

    // 竖屏翻页：右侧指示点、底部提示、滚动位置
    els.pagerDots.forEach((dot) => {
      dot.addEventListener("click", () => goToPage(Number(dot.dataset.page) || 0));
    });
    if (els.pageHint) {
      els.pageHint.addEventListener("click", () => goToPage(1));
    }
    els.board.addEventListener("scroll", handleBoardScroll, { passive: true });

    document.addEventListener("keydown", handleGlobalKeydown);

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
    if (els.clearAllCacheButton) {
      els.clearAllCacheButton.addEventListener("click", clearAllCache);
    }
    els.addPrizeButton.addEventListener("click", addPrize);
    if (els.restoreDefaultPrizesButton) {
      els.restoreDefaultPrizesButton.addEventListener("click", restoreDefaultPrizes);
    }
    if (els.prizeFolderButton) {
      els.prizeFolderButton.addEventListener("click", handlePrizeFolderButton);
    }
    if (els.prizeFolderInput) {
      els.prizeFolderInput.addEventListener("change", handlePrizeFolderChange);
    }
    els.prizeEditorList.addEventListener("input", handlePrizeEditorInput);
    els.prizeEditorList.addEventListener("click", handlePrizeEditorClick);
    els.prizeEditorList.addEventListener("change", handlePrizeImageChange);

    els.importParticipantsButton.addEventListener("click", importParticipants);
    els.clearParticipantsButton.addEventListener("click", clearParticipants);
    els.participantTable.addEventListener("click", handleParticipantTableClick);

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
    // 先留一份干净的默认值：下面的 Object.assign 会把 safe 改掉
    const defaults = cloneData(DEFAULT_STATE);
    const merged = Object.assign({}, defaults, input || {});

    merged.settings = Object.assign({}, defaults.settings, input?.settings || {});

    // 旧版默认文案升级为新版标题，用户自己改过的标题保持不动
    if (merged.settings.title === "幸运抽奖系统" && merged.settings.subtitle === "点击学校logo5次，进入后台管理！") {
      merged.settings.title = "学生自助抽奖";
      merged.settings.subtitle = "选好奖项，点击开始，让幸运发生。";
    }

    merged.prizes = Array.isArray(input?.prizes) && input.prizes.length
      ? input.prizes.map((item, index) => normalizePrize(item, index))
      : cloneData(DEFAULT_PRIZES);
    // 旧版默认奖项（一等奖 5 / 二等奖 10 / 三等奖 20 / 四等奖 50）升级成新版默认
    if (!(input?.records || []).length) {
      merged.prizes = upgradeLegacyDefaultPrizes(merged.prizes);
    }
    merged.participants = Array.isArray(input?.participants)
      ? input.participants.map((item) => {
          const name = String(item?.name || "").trim();
          if (!name) return null;
          return { id: String(item?.id || "").trim() || createId(), name };
        }).filter(Boolean)
      : [];
    merged.records = Array.isArray(input?.records)
      ? input.records.map((item) => {
          const image = String(item.prizeImage || "");
          return {
            id: createId(),
            participantId: String(item.participantId || "").trim(),
            participantNo: toSafeNumber(item.participantNo, 0),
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

  // 识别“旧版默认奖项”，原地升级为新版默认（用户自己改过的奖项不动）
  function upgradeLegacyDefaultPrizes(prizes) {
    const legacyNames = ["一等奖", "二等奖", "三等奖", "四等奖"];
    const legacyQuantities = [5, 10, 20, 50];
    const isLegacy = prizes.length === 4 && prizes.every((prize, index) => (
      prize.name === legacyNames[index]
      && toSafeNumber(prize.quantity, -1) === legacyQuantities[index]
      && isPlaceholderImage(prize.image)
    ));
    return isLegacy ? cloneData(DEFAULT_PRIZES) : prizes;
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
    // 后台没打开时不必重绘后台那几张长列表：省主线程，前台滑动更跟手
    if (isAdminVisible()) {
      renderAdminPanels();
    }
    renderDrawButton();
    updatePager();
    resetDrawPreview();
  }

  function isAdminVisible() {
    return adminUnlocked && !els.adminModal.classList.contains("hidden");
  }

  function renderAdminPanels() {
    renderPrizeEditor();
    renderParticipantTable();
    renderRecordTable();
    renderImageManager();
    updateProbabilitySummary();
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
    // 先定卡片宽度，再填内容，避免先按默认宽度闪一下
    syncPrizeCardWidth();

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
        ? `<img src="${escapeHtml(imageSrc(getPrizeThumb(prize)))}" alt="${escapeHtml(displayName)}" decoding="async">`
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
    warmImages(els.prizeGrid);
  }

  function renderRecentRecords() {
    if (!state.records.length) {
      els.recentRecords.innerHTML = `<div class="data-empty">暂无中奖记录，现场点击“开始抽奖”后会自动生成。</div>`;
      return;
    }

    // 最新的在最上面，整块区域可以上下滑动看全部记录
    const records = [...state.records].reverse().slice(0, 200);

    els.recentRecords.innerHTML = records.map((record) => {
      // 没导入名单时只显示奖项和时间，不显示“未导入人员名单”这种提示
      const serial = recordSerial(record);
      const person = record.participantName
        ? `<p class="record-person">${escapeHtml(record.participantName)}${serial ? `（${escapeHtml(serial)}）` : ""}</p>`
        : "";

      return `
        <article class="record-item">
          <h3>${escapeHtml(record.prizeName)}</h3>
          ${person}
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

  /* ---------- 名单轮转：按钮上直接写“下一位同学 请抽奖” ---------- */
  // 按导入顺序一个一个来；开了“不重复中奖”就跳过已经中过的人
  function getNextParticipant() {
    const list = state.participants;
    if (!list.length) return null;

    const forced = list.find((item) => item.id === state.control.nextParticipantId);
    if (forced) return forced;

    if (state.settings.noRepeatWinners) {
      const winnerIds = new Set(state.records.map((record) => record.participantId).filter(Boolean));
      return list.find((item) => !winnerIds.has(item.id)) || null;
    }

    return list[state.records.length % list.length] || null;
  }

  function renderDrawButton() {
    if (!els.startDrawLabel) return;

    // 没导入名单：还是普通的“开始抽奖”，只抽奖项
    if (!state.participants.length) {
      els.startDrawLabel.textContent = "开始抽奖";
      els.startDrawButton.disabled = false;
      els.startDrawButton.removeAttribute("title");
      return;
    }

    const person = getNextParticipant();
    if (!person) {
      els.startDrawLabel.textContent = "全部同学已抽完";
      els.startDrawButton.disabled = true;
      els.startDrawButton.title = "名单里的同学都已经中过奖了，可在后台关闭“人员默认不重复中奖”";
      return;
    }

    els.startDrawLabel.textContent = `${person.name} 请抽奖`;
    els.startDrawButton.disabled = false;
    els.startDrawButton.title =
      `第 ${state.participants.indexOf(person) + 1} 位 / 共 ${state.participants.length} 位`;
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
            : `<img src="${escapeHtml(imageSrc(getPrizeThumb(prize)))}" alt="${escapeHtml(name)}" draggable="false" decoding="async"><span class="bubble-name">${escapeHtml(name)}</span>`}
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

    els.prizeEditorList.innerHTML = state.prizes.map((prize, index) => {
      // 没图时不写 src，避免浏览器把空地址当成当前页面去请求、显示成破图
      const thumbSrc = hasPrizeImage(prize) ? imageSrc(getPrizeThumb(prize)) : "";

      return `
      <article class="editor-card" data-id="${escapeHtml(prize.id)}">
        <div class="editor-top">
          <img${thumbSrc ? ` src="${escapeHtml(thumbSrc)}" alt="${escapeHtml(getPrizeDisplayName(prize))}"` : ' alt="" aria-hidden="true"'} decoding="async">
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
    `;
    }).join("");
    warmImages(els.prizeEditorList);
  }

  function renderParticipantTable() {
    if (!state.participants.length) {
      els.participantTable.innerHTML = `<div class="data-empty">暂无人员名单。未导入名单时，系统仍可只抽奖项。</div>`;
      return;
    }

    const total = state.participants.length;
    // 序号就是名单里的位置：上下移动只换名字，序号始终 1、2、3… 从小到大
    const rows = state.participants.map((person, index) => `
      <div class="table-row" data-id="${escapeHtml(person.id)}">
        <span class="row-no">${index + 1}</span>
        <span class="row-name">${escapeHtml(person.name)}</span>
        <span class="row-sort">
          <button class="row-icon" type="button" data-action="move-up" title="上移" aria-label="上移"${index === 0 ? " disabled" : ""}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>
          </button>
          <button class="row-icon" type="button" data-action="move-down" title="下移" aria-label="下移"${index === total - 1 ? " disabled" : ""}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
          </button>
        </span>
        <span class="row-ops">
          <button class="row-delete" type="button" data-action="remove" title="删除">删除</button>
        </span>
      </div>
    `).join("");

    els.participantTable.innerHTML = `
      <div class="table-grid participant-grid">
        <div class="table-row header">
          <span>序号</span>
          <span>名字</span>
          <span>排序</span>
          <span>删除</span>
        </div>
        ${rows}
      </div>
    `;
  }

  function handleParticipantTableClick(event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const row = button.closest(".table-row[data-id]");
    if (!row) return;

    const id = row.dataset.id;
    const index = state.participants.findIndex((item) => item.id === id);
    if (index === -1) return;

    const action = button.dataset.action;

    if (action === "move-up" && index > 0) {
      swapItems(state.participants, index, index - 1);
      saveState();
      renderParticipantTable();
      // 抽奖顺序变了，按钮上的“下一位”要跟着变
      renderDrawButton();
      return;
    }

    if (action === "move-down" && index < state.participants.length - 1) {
      swapItems(state.participants, index, index + 1);
      saveState();
      renderParticipantTable();
      renderDrawButton();
      return;
    }

    if (action === "remove") {
      const target = state.participants[index];
      // 第一次点变“确认？”，再点一次才真的删；不用网页弹窗
      armButton(button, "确认？", () => {
        state.participants.splice(index, 1);
        if (state.control.nextParticipantId === id) {
          state.control.nextParticipantId = "";
        }
        saveState();
        renderAll();
        showToast(`已删除 ${target ? target.name : "该同学"}，需要时可重新导入。`);
      }, { tone: "danger", timeout: 3000 });
    }
  }

  function renderRecordTable() {
    if (!state.records.length) {
      els.recordTable.innerHTML = `<div class="data-empty">暂无中奖记录。</div>`;
      return;
    }

    const rows = [...state.records].reverse().map((record) => `
      <div class="table-row">
        <span>${escapeHtml(recordSerial(record) || "--")}</span>
        <span>${escapeHtml(record.participantName || "--")}</span>
        <span>${escapeHtml(record.prizeName)}</span>
        <span>${escapeHtml(record.time)}</span>
      </div>
    `).join("");

    els.recordTable.innerHTML = `
      <div class="table-grid">
        <div class="table-row header">
          <span>序号</span>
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

  /* ---------- 图片地址缓存 ----------
     state 里的图都是 data URL，每次重绘 innerHTML 浏览器都要重新做一遍
     base64 解码，十几张就会让后台列表滚出空白。这里把同一张图只转一次
     Blob，之后所有 <img> 共用同一个 blob: 地址，解码结果直接进内存缓存。 */
  const imageUrlCache = new Map();
  const IMAGE_CACHE_LIMIT = 400;

  function dataUrlToBlob(dataUrl) {
    const comma = dataUrl.indexOf(",");
    if (comma < 0) return null;
    const head = dataUrl.slice(0, comma);
    const body = dataUrl.slice(comma + 1);
    const type = (head.match(/^data:([^;,]+)/) || [])[1] || "image/jpeg";

    try {
      if (!/;base64/i.test(head)) {
        return new Blob([decodeURIComponent(body)], { type });
      }
      const binary = atob(body);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new Blob([bytes], { type });
    } catch (error) {
      return null;
    }
  }

  function imageSrc(url) {
    if (!url) return "";
    if (url.indexOf("data:") !== 0) return url;

    const cached = imageUrlCache.get(url);
    if (cached) return cached;

    const blob = dataUrlToBlob(url);
    if (!blob) return url;

    // 超量时只丢掉最早的一批 key（不 revoke，避免正在显示的图突然变破图）
    if (imageUrlCache.size >= IMAGE_CACHE_LIMIT) {
      const stale = Array.from(imageUrlCache.keys()).slice(0, Math.floor(IMAGE_CACHE_LIMIT / 4));
      stale.forEach((key) => imageUrlCache.delete(key));
    }

    const objectUrl = URL.createObjectURL(blob);
    imageUrlCache.set(url, objectUrl);
    return objectUrl;
  }

  function clearImageUrlCache() {
    imageUrlCache.forEach((value) => URL.revokeObjectURL(value));
    imageUrlCache.clear();
  }

  // 重绘后主动让浏览器先解码，滚到那一屏时图已经准备好了
  function warmImages(root) {
    if (!root) return;
    const images = root.querySelectorAll("img");
    if (!images.length) return;

    const run = () => {
      images.forEach((img) => {
        if (img.complete && img.naturalWidth) return;
        if (typeof img.decode === "function") {
          img.decode().catch(() => {});
        }
      });
    };

    if (typeof requestIdleCallback === "function") {
      requestIdleCallback(run, { timeout: 600 });
    } else {
      setTimeout(run, 60);
    }
  }

  function renderImageManager() {
    if (!els.imageManager) return;

    const logoCard = `
      <article class="image-card" data-type="logo">
        <img src="${escapeHtml(imageSrc(state.settings.logo || DEFAULT_LOGO))}" alt="Logo" decoding="async">
        <h4>活动 Logo</h4>
        <div class="image-card-actions">
          <label>上传替换<input type="file" accept="image/*" data-action="upload-logo"></label>
          <button class="secondary-button compact" type="button" data-action="reset-logo">恢复默认</button>
        </div>
      </article>
    `;

    const prizeCards = state.prizes.map((prize) => {
      const thumbSrc = hasPrizeImage(prize) ? imageSrc(getPrizeThumb(prize)) : "";

      return `
      <article class="image-card${hasPrizeImage(prize) ? "" : " is-placeholder"}" data-type="prize" data-id="${escapeHtml(prize.id)}">
        <img${thumbSrc ? ` src="${escapeHtml(thumbSrc)}" alt="${escapeHtml(getPrizeDisplayName(prize))}"` : ' alt="" aria-hidden="true"'} decoding="async">
        <h4>${escapeHtml(getPrizeDisplayName(prize))}</h4>
        <div class="image-card-actions">
          <label>上传替换<input type="file" accept="image/*" data-action="upload-prize"></label>
          <button class="secondary-button compact" type="button" data-action="reset-prize">恢复默认</button>
          <button class="secondary-button compact" type="button" data-action="delete-image">清除图片</button>
        </div>
        <p class="editor-help">未上传图片时，舞台气泡和中奖页都显示奖项名称</p>
      </article>
    `;
    }).join("");

    els.imageManager.innerHTML = logoCard + prizeCards;
    warmImages(els.imageManager);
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

  // 舞台上只有气泡：抽奖时靠高亮逐个点亮，不再有文字跑马灯
  function updateDrawPreview(item) {
    currentPreviewId = item && item.id ? item.id : "";
    renderBubbleField();
  }

  // 待机状态：不高亮任何气泡
  function resetDrawPreview() {
    currentPreviewId = "";
    renderBubbleField();
  }

  function openAdminModal() {
    els.adminModal.classList.remove("hidden");
    els.adminPasswordInput.value = "";
    if (!adminUnlocked) {
      els.adminLockSection.classList.remove("hidden");
      els.adminContent.classList.add("hidden");
      els.adminPasswordInput.focus();
      return;
    }
    // 打开时再画一次后台列表，保证是最新数据
    renderAdminPanels();
  }

  function closeAdminModal() {
    els.adminModal.classList.add("hidden");
    // 关掉后台时把“确认上传请再次点击”的状态复位，免得下次点一下就弹窗口
    resetFolderButton();
  }

  function unlockAdmin() {
    if (els.adminPasswordInput.value !== state.settings.adminPassword) {
      showToast("后台密码错误。");
      return;
    }

    adminUnlocked = true;
    els.adminLockSection.classList.add("hidden");
    els.adminContent.classList.remove("hidden");
    renderAdminPanels();
    switchAdminTab("settings");
  }

  function switchAdminTab(tab) {
    els.tabButtons.forEach((button) => {
      button.classList.toggle("active", button.dataset.tab === tab);
    });

    els.panels.forEach((panel) => {
      panel.classList.toggle("active", panel.dataset.panel === tab);
    });

    // 切过去先把这一屏的图片解码好，滚动时不会一块块空白
    const activePanel = els.panels.find((panel) => panel.dataset.panel === tab);
    if (activePanel) warmImages(activePanel);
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

  // 恢复成出厂的四等奖项（三等奖 45 / 二等奖 30 / 一等奖 20 / 特等奖 5）
  function restoreDefaultPrizes() {
    armButton(els.restoreDefaultPrizesButton, "确认恢复？", () => {
      state.prizes = DEFAULT_PRIZES.map((prize) => Object.assign({}, prize, {
        id: createId(),
        thumb: prize.thumb || "",
      }));
      state.control.nextPrizeId = "";
      bubbleSignature = "";
      bubbleLayoutKey = "";

      saveState();
      renderAll();
      showToast("已恢复默认的 4 个奖项。");
    }, { timeout: 3600 });
  }

  /* ---------- 批量选文件夹：一次把整批奖品照片读进来 ----------
     点一下变成“确认上传请再次点击”，再点才打开文件夹选择框，
     避免手滑直接弹系统窗口。 */
  const FOLDER_PRIZE_QUANTITY = 10;

  function handlePrizeFolderButton() {
    if (!els.prizeFolderInput) return;

    armButton(els.prizeFolderButton, "确认上传请再次点击", () => {
      // 清空 value，同一个文件夹选第二次也能触发 change
      els.prizeFolderInput.value = "";
      els.prizeFolderInput.click();
    }, { timeout: 5000 });
  }

  function resetFolderButton() {
    resetArmedButton(els.prizeFolderButton);
  }

  function pickImageFiles(fileList) {
    return Array.from(fileList || [])
      .filter((file) => file && (
        (file.type && file.type.indexOf("image/") === 0)
        || /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(file.name)
      ))
      .sort((a, b) => a.name.localeCompare(b.name, "zh-Hans-CN", {
        numeric: true,
        sensitivity: "base",
      }));
  }

  // 用文件名当奖项名：去掉扩展名和开头的编号（01-、2.、3_ 之类）
  function prizeNameFromFile(fileName) {
    const base = String(fileName || "").replace(/\.[^.]+$/, "").trim();
    const cleaned = base
      .replace(/^[\s\d._-]+(?=\D)/, "")
      .replace(/^\d+\s*[.．、:：)）]\s*(?=\D)/, "")
      .trim();
    return cleaned || base || "奖项";
  }

  async function buildPrizeEntries(files, options = {}) {
    const {
      mainEdge = IMAGE_MAIN_EDGE,
      mainQuality = 0.84,
      thumbEdge = IMAGE_THUMB_EDGE,
      thumbQuality = 0.78,
    } = options;

    const entries = [];
    for (let index = 0; index < files.length; index++) {
      showToast(`正在生成缩略图 ${index + 1}/${files.length}…`, 60000);
      try {
        const set = await buildPrizeImageSet(files[index], {
          mainEdge,
          mainQuality,
          thumbEdge,
          thumbQuality,
        });
        entries.push({
          name: prizeNameFromFile(files[index].name),
          image: set.image,
          thumb: set.thumb,
        });
      } catch (error) {
        // 解不出来的图直接跳过，不影响其它照片
      }
    }
    return entries;
  }

  function buildPrizesFromEntries(entries) {
    const count = entries.length;
    const base = Math.floor(100 / count);
    const remainder = 100 - base * count;

    return entries.map((entry, index) => ({
      id: createId(),
      name: entry.name,
      image: entry.image,
      thumb: entry.thumb,
      quantity: FOLDER_PRIZE_QUANTITY,
      probability: base + (index === count - 1 ? remainder : 0),
    }));
  }

  // 追加奖项后概率可能超过 100%，超过就按数量平均重分一次
  function rebalanceProbabilities() {
    if (!state.prizes.length) return;
    const total = state.prizes.reduce((sum, prize) => sum + toSafeNumber(prize.probability, 0), 0);
    if (total <= 100) return;

    const count = state.prizes.length;
    const base = Math.floor(100 / count);
    const remainder = 100 - base * count;
    state.prizes.forEach((prize, index) => {
      prize.probability = base + (index === count - 1 ? remainder : 0);
    });
  }

  async function handlePrizeFolderChange(event) {
    const files = pickImageFiles(event.target.files);
    event.target.value = "";

    if (!files.length) {
      showToast("这个文件夹里没有找到图片。");
      return;
    }

    const replace = (await askChoice({
      title: `已读取 ${files.length} 张图片`,
      text: "要清空之前的奖项重新生成，还是把新图片追加在后面？",
      buttons: [
        { label: "保留并追加", value: false },
        { label: "清空重建", value: true, primary: true },
      ],
    })) === true;

    const keptPrizes = replace ? [] : state.prizes.slice();

    let entries = await buildPrizeEntries(files);
    if (!entries.length) {
      showToast("这些图片都读取失败了，请换一组试试。");
      return;
    }

    state.prizes = keptPrizes.concat(buildPrizesFromEntries(entries));
    state.control.nextPrizeId = "";
    rebalanceProbabilities();

    // 图片多时 localStorage 可能放不下：自动再压小一档重来
    if (!saveState()) {
      showToast("图片偏多，正在压得更小一些…", 60000);
      entries = await buildPrizeEntries(files, {
        mainEdge: 720,
        mainQuality: 0.7,
        thumbEdge: 300,
        thumbQuality: 0.7,
      });
      state.prizes = keptPrizes.concat(buildPrizesFromEntries(entries));
      rebalanceProbabilities();
      saveState();
    }

    renderAll();
    showToast(`已${replace ? "生成" : "追加"} ${entries.length} 个奖项。`);

    const goSettings = (await askChoice({
      title: `已${replace ? "生成" : "追加"} ${entries.length} 个奖项`,
      text: "现在去后台设置奖品名称和数量吗？每个奖项默认 10 个，名称取文件名。",
      buttons: [
        { label: "保持默认", value: false },
        { label: "去设置", value: true, primary: true },
      ],
    })) === true;
    if (!goSettings) return;

    switchAdminTab("prizes");
    const firstInput = els.prizeEditorList.querySelector('input[data-field="name"]');
    if (firstInput) {
      firstInput.scrollIntoView({ block: "center", behavior: "smooth" });
      firstInput.focus({ preventScroll: true });
    }
  }

  /* ---------- 清理全部缓存：记录 + 所有上传图片（含奖项管理里的图） ---------- */
  function clearAllCache() {
    armButton(els.clearAllCacheButton, "再点一次确认清理", () => {
      state.records = [];
      state.control = { nextPrizeId: "", nextParticipantId: "" };

      // 奖项的展示图和缩略图一起清掉，奖项管理里也不会再残留旧图
      state.prizes.forEach((prize) => {
        prize.image = "";
        prize.thumb = "";
      });
      state.settings.logo = DEFAULT_LOGO;
      state.settings.background = "";

      clearImageUrlCache();
      bubbleSignature = "";
      bubbleLayoutKey = "";

      saveState();
      renderAll();
      showToast("缓存已清理：中奖记录和所有上传的图片都已清空。");
    }, { tone: "danger", timeout: 4000 });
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

  /* ---------- 人员名单：一行一个或逗号分隔，导入自动编号，可追加 ---------- */
  function importParticipants() {
    const names = parseParticipantNames(els.participantTextarea.value);
    if (!names.length) {
      showToast("请先粘贴名单：一行一个名字，或用逗号分隔。");
      return;
    }

    const existing = new Set(state.participants.map((person) => person.name));
    let added = 0;
    let skipped = 0;

    names.forEach((name) => {
      if (existing.has(name)) {
        skipped += 1;
        return;
      }
      existing.add(name);
      // 序号在渲染时按位置生成，这里只存名字
      state.participants.push({ id: createId(), name });
      added += 1;
    });

    if (!added) {
      showToast(`这 ${skipped} 个名字都已经在名单里了。`);
      return;
    }

    saveState();
    renderAll();
    els.participantTextarea.value = "";
    showToast(`已导入 ${added} 位同学${skipped ? `，跳过 ${skipped} 个重复名字` : ""}。`);
  }

  // 支持换行 / 逗号 / 顿号 / 分号 / Tab 分隔；纯数字（旧编号）自动忽略
  function parseParticipantNames(text) {
    return String(text || "")
      .replace(/\r/g, "")
      .split(/[\n,，、;；\t]+/)
      .map((item) => item.trim())
      .filter((item) => item && !/^\d+$/.test(item))
      .map((item) => item.replace(/^\d+\s*[.．、:：)）]\s*(?=\D)/, "").trim())
      .filter(Boolean);
  }

  function clearParticipants() {
    armButton(els.clearParticipantsButton, "确认清空名单？", () => {
      state.participants = [];
      state.control.nextParticipantId = "";
      saveState();
      renderAll();
      showToast("人员名单已清空。");
    }, { tone: "danger" });
  }

  function clearRecords() {
    armButton(els.clearRecordsButton, "确认清空记录？", () => {
      state.records = [];
      saveState();
      renderAll();
      showToast("中奖记录已清空。");
    }, { tone: "danger" });
  }

  function exportRecordsCsv() {
    if (!state.records.length) {
      showToast("暂无中奖记录可导出。");
      return;
    }

    const lines = [
      ["序号", "姓名", "奖项", "时间"],
      ...state.records.map((record) => [
        recordSerial(record),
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

  // 名单模式下，中奖的就是按钮上写的那位同学，按导入顺序一个一个来
  function resolveFinalParticipant() {
    if (!state.participants.length) {
      return { person: null, error: "" };
    }

    const person = getNextParticipant();
    if (!person) {
      return { person: null, error: "名单里的同学都已经抽过了。" };
    }

    return { person, error: "" };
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
      let lastIndex = -1;

      const step = () => {
        const elapsed = performance.now() - start;
        const progress = Math.min(elapsed / duration, 1);
        const slowFactor = 0.08 + progress * progress * 0.92;

        let index = Math.floor(Math.random() * candidates.length);
        if (candidates.length > 1 && index === lastIndex) {
          index = (index + 1) % candidates.length;
        }
        lastIndex = index;

        updateDrawPreview(candidates[index]);
        if (state.settings.soundEnabled) {
          playTickSound(520 - progress * 180, 0.035);
        }

        if (progress >= 1) {
          // 停在最终奖项上多亮一下再弹结果，手感更实
          updateDrawPreview(finalPrize);
          if (state.settings.soundEnabled) {
            playTickSound(760, 0.1);
          }
          setTimeout(resolve, 420);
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
      // 记下抽奖当时在名单里的序号（第几位）
      participantNo: person ? state.participants.indexOf(person) + 1 : 0,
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
      els.resultPrizeImage.src = imageSrc(image);
    } else {
      els.resultPrizeImage.removeAttribute("src");
    }
    // 没导入名单就整行不显示，别让学生看到“未导入人员名单”这种提示
    if (record.participantName) {
      const serial = recordSerial(record);
      els.resultParticipantText.textContent =
        `中奖人：${record.participantName}${serial ? `（${serial}）` : ""}`;
      els.resultParticipantText.hidden = false;
    } else {
      els.resultParticipantText.textContent = "";
      els.resultParticipantText.hidden = true;
    }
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

  // 记录里的序号：新记录直接用 participantNo，老记录退回纯数字编号
  function recordSerial(record) {
    if (!record) return "";
    if (record.participantNo) return String(record.participantNo);
    const id = String(record.participantId || "");
    return /^\d+$/.test(id) ? id : "";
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
        340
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
      const bubbleSize = Math.round(size * (0.90 + rnd() * 0.16));
      const radius = bubbleSize / 2;

      // 格子剩下的空隙决定能抖多少、能漂多远
      const slackX = Math.max(2, (cellW - bubbleSize) / 2);
      const slackY = Math.max(2, (cellH - bubbleSize) / 2);
      const dx = Math.round((rnd() - 0.5) * 2 * Math.min(30, Math.max(4, slackX * 0.95)));
      const dy = Math.round((rnd() - 0.5) * 2 * Math.min(24, Math.max(4, slackY * 0.95)));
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
        duration: 12 + Math.round(rnd() * 9),       // 12–21 秒漂一圈，慢慢悠悠
        delay: -Math.round(rnd() * 21),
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

  async function buildPrizeImageSet(file, options = {}) {
    const {
      mainEdge = IMAGE_MAIN_EDGE,
      mainQuality = 0.84,
      thumbEdge = IMAGE_THUMB_EDGE,
      thumbQuality = 0.78,
    } = options;

    const { source, release } = await loadImageSource(file);
    try {
      return {
        image: drawToDataUrl(source, mainEdge, mainQuality, false),
        thumb: drawToDataUrl(source, thumbEdge, thumbQuality, false),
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

  function showToast(message, duration = 2600) {
    els.toast.textContent = message;
    els.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.add("hidden");
    }, duration);
  }

  /* ---------- 就地二次确认 ----------
     不弹浏览器对话框：第一次点按钮变文案并闪烁，再点一次才真的执行。
     3 秒内不点会自动恢复，误触也不会出事。 */
  const armedButtons = new WeakMap();

  function armButton(button, armedLabel, onConfirm, options = {}) {
    if (!button) return;

    const { tone = "", timeout = 3200 } = options;
    const entry = armedButtons.get(button);

    if (entry) {
      clearTimeout(entry.timer);
      armedButtons.delete(button);
      button.classList.remove("is-arming");
      button.removeAttribute("data-tone");
      button.textContent = entry.original;
      onConfirm();
      return;
    }

    const original = button.textContent;
    button.textContent = armedLabel;
    button.classList.add("is-arming");
    if (tone) button.setAttribute("data-tone", tone);

    const timer = setTimeout(() => {
      armedButtons.delete(button);
      button.classList.remove("is-arming");
      button.removeAttribute("data-tone");
      button.textContent = original;
    }, timeout);

    armedButtons.set(button, { timer, original });
  }

  function resetArmedButton(button) {
    if (!button) return;
    const entry = armedButtons.get(button);
    if (!entry) return;

    clearTimeout(entry.timer);
    armedButtons.delete(button);
    button.classList.remove("is-arming");
    button.removeAttribute("data-tone");
    button.textContent = entry.original;
  }

  /* ---------- 自定义选择层：替代 window.confirm 的两三选一 ---------- */
  let confirmCloser = null;

  function askChoice(options) {
    const { title, text = "", buttons } = options;

    return new Promise((resolve) => {
      if (confirmCloser) confirmCloser(null);

      els.confirmTitle.textContent = title;
      els.confirmText.textContent = text;
      els.confirmText.hidden = !text;
      els.confirmActions.innerHTML = "";

      const settle = (value) => {
        if (confirmCloser !== settle) return;
        confirmCloser = null;
        els.confirmLayer.classList.add("hidden");
        document.removeEventListener("keydown", handleConfirmKey, true);
        resolve(value);
      };

      const handleConfirmKey = (event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          settle(null);
        }
      };

      buttons.forEach((item) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = item.primary ? "primary-button compact" : "secondary-button compact";
        if (item.tone === "danger") button.classList.add("danger");
        button.textContent = item.label;
        button.addEventListener("click", () => settle(item.value));
        els.confirmActions.appendChild(button);
      });

      els.confirmLayer.onclick = (event) => {
        if (event.target === els.confirmLayer) settle(null);
      };

      confirmCloser = settle;
      els.confirmLayer.classList.remove("hidden");
      document.addEventListener("keydown", handleConfirmKey, true);
      const first = els.confirmActions.querySelector("button");
      if (first) first.focus({ preventScroll: true });
    });
  }

  function isConfirmOpen() {
    return !els.confirmLayer.classList.contains("hidden");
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

  // 放在最后启动：此时所有 const / let 都已初始化，不会有暂时性死区
  init();
})();
