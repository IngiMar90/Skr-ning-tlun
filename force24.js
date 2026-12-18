(() => {
  const ids = ["lessonFrom", "lessonTo"];

  function valid24(value) {
    return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
  }

  function formatDigits(raw) {
    const digits = String(raw || "")
      .replace(/\D/g, "")
      .slice(0, 4);
    if (digits.length <= 2) return digits;
    return digits.slice(0, 2) + ":" + digits.slice(2);
  }

  function sortItems(items) {
    if (!Array.isArray(items)) return [];
    return items
      .map((item, index) => ({ item, index }))
      .sort((a, b) => {
        const aPersonal = a.item.scope === "student" ? 1 : 0;
        const bPersonal = b.item.scope === "student" ? 1 : 0;
        return aPersonal - bPersonal || a.index - b.index;
      })
      .map((x) => x.item)
      .map((item, index) => {
        items[index] = item;
        return item;
      });
  }

  function normalizeItemOrder() {
    Object.values(db.schedule || {})
      .flat()
      .forEach((lesson) => {
        if (lesson && lesson.items) sortItems(lesson.items);
      });
  }

  function injectTabletStyles() {
    if (document.getElementById("tabletTouchStyles")) return;

    const viewport = document.querySelector('meta[name="viewport"]');
    if (viewport)
      viewport.setAttribute(
        "content",
        "width=device-width,initial-scale=1,viewport-fit=cover",
      );

    const style = document.createElement("style");
    style.id = "tabletTouchStyles";
    style.textContent = `
      html { -webkit-text-size-adjust: 100%; }
      body { overscroll-behavior-y: contain; }
      button, .btn, .day, .back, input, select, label.btn {
        min-height: 46px;
      }
      button, .btn, .day, .back, label.btn {
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
        user-select: none;
      }
      input, select, textarea { font-size: 16px; }
      .check { width: 34px !important; height: 34px !important; cursor: pointer; }
      .shell {
        width: 100%;
        max-width: 1600px;
        padding-left: max(18px, env(safe-area-inset-left));
        padding-right: max(18px, env(safe-area-inset-right));
        padding-top: max(18px, env(safe-area-inset-top));
        padding-bottom: max(18px, env(safe-area-inset-bottom));
      }
      .home-card { min-height: 150px; touch-action: manipulation; }
      .home-card:active, .btn:active, .day:active, .back:active { transform: scale(.985); }
      .date-nav { row-gap: 10px; }
      .date-nav .btn, .date-nav .text { min-height: 48px; }
      .days { gap: 9px; }
      .day { padding: 10px 14px; }
      .lesson-tools .btn, .task .btn { min-width: 48px; }
      .lesson-nav .arrow {
        width: auto !important;
        min-width: 140px !important;
        min-height: 52px !important;
        padding: 10px 14px !important;
      }
      .table-wrap, .schedule-wrap {
        -webkit-overflow-scrolling: touch;
        overscroll-behavior-x: contain;
        scrollbar-gutter: stable;
      }
      .table-wrap { touch-action: pan-x pan-y; }
      .tbl th, .tbl td { min-height: 52px; padding: 12px 14px; }
      .tbl th:not(:first-child), .tbl td:not(:first-child) { min-width: 150px; }
      .tbl th:first-child, .tbl td:first-child {
        min-width: 170px;
        z-index: 2;
        box-shadow: 4px 0 8px rgba(16,24,40,.05);
      }
      .tbl thead th { position: sticky; top: 0; z-index: 3; }
      .tbl thead th:first-child { z-index: 4; }
      .week-grid { min-width: 0 !important; }

      @media (min-width: 1200px) {
        .home-grid { grid-template-columns: repeat(5, 1fr); }
      }

      @media (min-width: 900px) and (max-width: 1199px) {
        .home-grid { grid-template-columns: repeat(3, 1fr) !important; }
        .grid2 { grid-template-columns: minmax(260px,.75fr) minmax(0,1.25fr) !important; }
        .week-grid { grid-template-columns: repeat(4, minmax(0,1fr)) !important; }
        .lesson-form { grid-template-columns: minmax(220px,1.3fr) minmax(120px,.6fr) minmax(120px,.6fr) auto !important; }
        .item-form { grid-template-columns: minmax(180px,1.2fr) minmax(150px,.7fr) minmax(180px,1fr) auto !important; }
      }

      @media (max-width: 899px) {
        .shell { padding: 14px; }
        .topbar { gap: 12px; flex-wrap: wrap; margin-bottom: 16px; }
        .brand h1 { font-size: 21px; }
        .brand p { font-size: 13px; }
        .panel { padding: 16px; }
        .home-grid { grid-template-columns: repeat(2, minmax(0,1fr)) !important; gap: 12px; }
        .home-card { min-height: 135px; padding: 18px; }
        .grid2, .export-grid { grid-template-columns: 1fr !important; }
        .week-grid { grid-template-columns: repeat(2, minmax(0,1fr)) !important; gap: 10px; }
        .lesson-form, .item-form { grid-template-columns: 1fr 1fr !important; }
        .lesson-form .btn, .item-form .btn { grid-column: span 2; }
        .view-head { align-items: stretch; }
        .view-head > .date-nav { width: 100%; }
        .date-nav { display: grid !important; grid-template-columns: 1fr 1fr 1fr; width: 100%; }
        .date-nav #date { grid-column: 1 / -1; width: 100%; }
        .lesson-head { gap: 12px; }
        .lesson-tools { justify-content: flex-end; }
        .summary { grid-template-columns: repeat(3,1fr) !important; }
      }

      @media (max-width: 620px) {
        .shell { padding: 10px; }
        .panel { padding: 12px; border-radius: 14px; }
        .topbar { margin-bottom: 12px; }
        .brand .logo { width: 40px; height: 40px; }
        .brand p { display: none; }
        .home-grid { grid-template-columns: 1fr !important; }
        .home-card { min-height: 112px; }
        .home-card h2 { font-size: 19px; }
        .view-head { gap: 10px; }
        .title { width: 100%; }
        .title h2 { font-size: 20px; }
        .date-nav { grid-template-columns: 1fr 1.1fr 1fr; }
        .date-nav .btn { padding-left: 8px; padding-right: 8px; }
        .lesson-form, .item-form { grid-template-columns: 1fr !important; }
        .lesson-form .btn, .item-form .btn { grid-column: auto; }
        .lesson-head { flex-direction: column; }
        .lesson-tools { width: 100%; }
        .lesson-tools .btn { flex: 1; }
        .task { flex-wrap: wrap; }
        .task .grow { flex-basis: 100%; }
        .lesson-nav {
          grid-template-columns: 1fr 1fr !important;
          grid-template-areas: 'center center' 'prev next';
          gap: 8px;
        }
        .lesson-nav-center { grid-area: center; }
        #prevLesson { grid-area: prev; }
        #nextLesson { grid-area: next; }
        .lesson-nav .arrow { min-width: 0 !important; width: 100% !important; }
        .tbl th:first-child, .tbl td:first-child { min-width: 130px; max-width: 150px; }
        .tbl th:not(:first-child), .tbl td:not(:first-child) { min-width: 140px; }
        .tbl th, .tbl td { padding: 10px; }
        .check { width: 36px !important; height: 36px !important; }
        .week-grid { grid-template-columns: 1fr !important; }
        .summary { grid-template-columns: 1fr !important; }
        .filters { align-items: stretch; }
        .filters .field, .filters .btn { width: 100%; }
        .add-student { grid-template-columns: 1fr !important; }
        .list-item { flex-wrap: wrap; }
      }

      @media (orientation: landscape) and (max-height: 600px) {
        .shell { padding-top: 10px; padding-bottom: 10px; }
        .topbar { margin-bottom: 10px; }
        .home-card { min-height: 110px; }
        .panel { padding-top: 12px; padding-bottom: 12px; }
        .view-head { margin-bottom: 10px; }
        .lesson-nav { margin-bottom: 8px; }
      }

      @media (pointer: coarse) {
        .btn, .day, .back, .home-card, label.btn { min-height: 48px; }
        .task { padding-top: 10px; padding-bottom: 10px; }
        .list-item { padding: 11px; }
      }
    `;
    document.head.appendChild(style);
  }

  function convert(id) {
    const old = document.getElementById(id);
    if (!old || old.dataset.clock24 === "true") return;

    const input = document.createElement("input");
    input.id = old.id;
    input.className = old.className;
    input.type = "text";
    input.inputMode = "numeric";
    input.autocomplete = "off";
    input.maxLength = 5;
    input.placeholder = id === "lessonFrom" ? "08:30" : "09:10";
    input.setAttribute(
      "aria-label",
      id === "lessonFrom"
        ? "Frá klukkan, 24 tíma snið"
        : "Til klukkan, 24 tíma snið",
    );
    input.dataset.clock24 = "true";
    input.value = formatDigits(old.value || "");

    input.addEventListener("input", () => {
      input.value = formatDigits(input.value);
      input.setCustomValidity("");
      requestAnimationFrame(() => {
        try {
          input.setSelectionRange(input.value.length, input.value.length);
        } catch {}
      });
    });

    input.addEventListener("blur", () => {
      if (!input.value) return;
      input.value = formatDigits(input.value);
      if (!valid24(input.value)) {
        input.setCustomValidity("Tími rangur.");
        input.reportValidity();
      } else {
        input.setCustomValidity("");
      }
    });

    old.replaceWith(input);
  }

  function updateDailyDayHeader() {
    const button = document.getElementById("todayBtn");
    const label = document.getElementById("dateLabel");
    if (label) label.style.display = "none";
    if (!button || !current) return;
    button.textContent = days[dayIndex(current)];
    const isToday = current === todayIso();
    button.classList.toggle("primary", isToday);
    button.setAttribute("aria-current", isToday ? "date" : "false");
  }

  function moveItemWithinScope(lessonId, itemId, direction) {
    const lesson = (db.schedule[selectedDay] || []).find(
      (x) => x.id === lessonId,
    );
    if (!lesson && lesson.items) return;
    sortItems(lesson.items);
    const index = lesson.items.findIndex((x) => x.id === itemId);
    if (index < 0) return;
    const item = lesson.items[index];
    const target = index + direction;
    if (target < 0 || target >= lesson.items.length) return;
    if (lesson.items[target].scope !== item.scope) return;
    [lesson.items[index], lesson.items[target]] = [
      lesson.items[target],
      lesson.items[index],
    ];
    save();
    renderLessons();
  }

  function enhanceItemOrdering() {
    const host = document.getElementById("lessons");
    if (!host) return;

    host.querySelectorAll(".task").forEach((task) => {
      if (task.dataset.orderReady === "true") return;
      const del = task.querySelector("[data-del-item]");
      if (!del) return;
      const [lessonId, itemId] = del.dataset.delItem.split("|");
      const lesson = (db.schedule[selectedDay] || []).find(
        (x) => x.id === lessonId,
      );
      const item =
        lesson && lesson.items
          ? lesson.items.find((x) => x.id === itemId)
          : null;
      if (!lesson || !item) return;

      sortItems(lesson.items);
      const sameScope = lesson.items.filter((x) => x.scope === item.scope);
      const pos = sameScope.findIndex((x) => x.id === itemId);

      const controls = document.createElement("span");
      controls.style.display = "inline-flex";
      controls.style.gap = "4px";

      const up = document.createElement("button");
      up.type = "button";
      up.className = "btn";
      up.textContent = "↑";
      up.title = "Færa upp";
      up.disabled = pos <= 0;
      up.onclick = () => moveItemWithinScope(lessonId, itemId, -1);

      const down = document.createElement("button");
      down.type = "button";
      down.className = "btn";
      down.textContent = "↓";
      down.title = "Færa niður";
      down.disabled = pos < 0 || pos >= sameScope.length - 1;
      down.onclick = () => moveItemWithinScope(lessonId, itemId, 1);

      controls.append(up, down);
      task.insertBefore(controls, del);
      task.dataset.orderReady = "true";
    });
  }

  function setupOrderingObserver() {
    const host = document.getElementById("lessons");
    if (!host) return;
    new MutationObserver(() => enhanceItemOrdering()).observe(host, {
      childList: true,
      subtree: true,
    });
    enhanceItemOrdering();
  }

  function wrapRenderers() {
    normalizeItemOrder();

    if (
      typeof renderToday === "function" &&
      !renderToday.__enhancedDailyHeader
    ) {
      const originalRenderToday = renderToday;
      renderToday = function () {
        normalizeItemOrder();
        const result = originalRenderToday.apply(this, arguments);
        updateDailyDayHeader();
        return result;
      };
      renderToday.__enhancedDailyHeader = true;
    }

    if (typeof renderLessons === "function" && !renderLessons.__sortedItems) {
      const originalRenderLessons = renderLessons;
      renderLessons = function () {
        normalizeItemOrder();
        const result = originalRenderLessons.apply(this, arguments);
        requestAnimationFrame(enhanceItemOrdering);
        return result;
      };
      renderLessons.__sortedItems = true;
    }

    if (typeof addItem === "function" && !addItem.__sortedItems) {
      const originalAddItem = addItem;
      addItem = function () {
        const result = originalAddItem.apply(this, arguments);
        normalizeItemOrder();
        save();
        renderLessons();
        return result;
      };
      addItem.__sortedItems = true;
    }
  }

  function setup() {
    ids.forEach(convert);
  }

  function apply() {
    injectTabletStyles();
    wrapRenderers();
    setup();

    setupOrderingObserver();
    updateDailyDayHeader();
    const settings = document.getElementById("settings");
    if (settings) {
      new MutationObserver(() => {
        if (!settings.classList.contains("hidden")) setup();
      }).observe(settings, { attributes: true, attributeFilter: ["class"] });
    }
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", apply);
  else apply();
})();
