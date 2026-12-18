(function () {
  if (window.schoolAttendanceLoaded) return;
  window.schoolAttendanceLoaded = true;
  if (typeof db === "undefined" || typeof days === "undefined") return;
  if (!db.attendanceConfig) db.attendanceConfig = {};
  days.forEach(function (_, i) {
    if (!db.attendanceConfig[i]) db.attendanceConfig[i] = { enabled: false };
  });
  if (!db.attendance) db.attendance = {};

  var style = document.createElement("style");
  style.textContent =
    "\n    .attendance-setting{display:flex;align-items:center;gap:12px;border:1px solid var(--line);border-radius:12px;padding:12px;margin:10px 0 14px;background:#f8fafc}\n    .attendance-setting input{width:22px;height:22px;accent-color:var(--accent)}\n    .day-lesson.attendance{border-color:var(--ok)}\n    .attendance .day-lesson-head{background:var(--oksoft)}\n    .att-check{width:25px;height:25px}.att-present{accent-color:var(--ok)}.att-leave{accent-color:var(--danger)}\n    .badge.leave{background:#fff1f0;color:var(--danger)}\n    .slot.attendance-slot{border-color:var(--ok);background:var(--oksoft)}\n  ";
  document.head.appendChild(style);

  function attendanceFor(date) {
    if (!db.attendance[date]) db.attendance[date] = {};
    return db.attendance[date];
  }
  function attendanceEnabled(date) {
    var cfg = db.attendanceConfig[dayIndex(date)];
    return !!(cfg && cfg.enabled);
  }
  function hasLeave(date, studentId) {
    return (
      attendanceEnabled(date) && attendanceFor(date)[studentId] === "leave"
    );
  }
  function studentsForLessons(date) {
    return activeStudents().filter(function (s) {
      return !hasLeave(date, s.id);
    });
  }
  function firstLessonStep() {
    return attendanceEnabled(current) ? 1 : 0;
  }
  function totalSteps(lessons) {
    return lessons.length + firstLessonStep();
  }

  function updateDayButton() {
    var button = document.getElementById("todayBtn");
    if (button && current) {
      button.textContent = days[dayIndex(current)];
      if (current === todayIso()) button.classList.add("primary");
      else button.classList.remove("primary");
    }
    var label = document.getElementById("dateLabel");
    if (label) label.textContent = pretty(current);
  }

  function ensureAttendanceSetting() {
    if (document.getElementById("attendanceSetting")) return;
    var daysEl = document.getElementById("days");
    if (!daysEl) return;
    var box = document.createElement("div");
    box.id = "attendanceSetting";
    daysEl.insertAdjacentElement("afterend", box);
  }
  function renderAttendanceSetting() {
    ensureAttendanceSetting();
    var host = document.getElementById("attendanceSetting");
    if (!host) return;
    var cfg = db.attendanceConfig[selectedDay] || { enabled: false };
    host.innerHTML =
      '<label class="attendance-setting"><input id="attendanceEnabled" type="checkbox" ' +
      (cfg.enabled ? "checked" : "") +
      '><span><strong>Mætingarskráning</strong><br><span class="help">Birtist á undan fyrsta tíma. Nemandi merktur „Leyfi“ hverfur úr skráningu það sem eftir er dags.</span></span></label>';
    document.getElementById("attendanceEnabled").onchange = function (e) {
      db.attendanceConfig[selectedDay] = { enabled: e.target.checked };
      save();
      renderAttendanceSetting();
    };
  }

  var originalRenderSettings = renderSettings;
  renderSettings = function () {
    originalRenderSettings();
    ensureAttendanceSetting();
    renderAttendanceSetting();
  };
  var originalRenderDays = renderDays;
  renderDays = function () {
    originalRenderDays();
    renderAttendanceSetting();
  };

  function defaultStep(lessons) {
    if (attendanceEnabled(current)) {
      var a = attendanceFor(current),
        all = activeStudents();
      if (
        all.some(function (s) {
          return !a[s.id];
        })
      )
        return 0;
    }
    if (!lessons.length) return 0;
    if (current === todayIso()) {
      var i = lessons.findIndex(function (l) {
        return isCurrentLesson(l, current);
      });
      if (i >= 0) return i + firstLessonStep();
      var now = currentTime(),
        next = lessons.findIndex(function (l) {
          return l.from > now;
        });
      if (next >= 0) return next + firstLessonStep();
      return lessons.length - 1 + firstLessonStep();
    }
    return firstLessonStep();
  }

  function navHtml(title, sub, step, total, cur) {
    return (
      '<div class="lesson-nav"><button id="prevLesson" class="btn arrow" ' +
      (step === 0 ? "disabled" : "") +
      '>← <span style="font-size:14px">Síðasti tími</span></button><div class="lesson-nav-center"><div class="lesson-name">' +
      title +
      "</div>" +
      (sub ? '<div class="lesson-time">' + sub + "</div>" : "") +
      (cur ? '<span class="badge">Núverandi tími</span>' : "") +
      '<div class="help">Skráning ' +
      (step + 1) +
      " af " +
      total +
      '</div></div><button id="nextLesson" class="btn arrow" ' +
      (step === total - 1 ? "disabled" : "") +
      '><span style="font-size:14px">Næsti tími</span> →</button></div>'
    );
  }

  function renderAttendanceStep(lessons) {
    var studs = activeStudents()
      .slice()
      .sort(function (a, b) {
        return a.name.localeCompare(b.name, "is", { sensitivity: "base" });
      });
    var a = attendanceFor(current),
      total = totalSteps(lessons);
    var h =
      '<div id="jump"></div>' +
      navHtml("Mæting", "Á undan fyrsta tíma", manualLessonIndex, total, false);
    h +=
      '<div class="day-lesson attendance"><div class="day-lesson-head"><div><strong>Mæting</strong><div class="lesson-time">Veldu annað hvort Mættur eða Leyfi</div></div></div><div class="table-wrap"><table class="tbl"><thead><tr><th>Nemandi</th><th>Mættur</th><th>Leyfi</th></tr></thead><tbody>';
    studs.forEach(function (s) {
      h +=
        "<tr><td><strong>" +
        esc(s.name) +
        "</strong>" +
        (a[s.id] === "leave"
          ? ' <span class="badge leave">Leyfi í dag</span>'
          : "") +
        '</td><td><input class="att-check att-present" type="checkbox" data-att="' +
        s.id +
        '|present" ' +
        (a[s.id] === "present" ? "checked" : "") +
        '></td><td><input class="att-check att-leave" type="checkbox" data-att="' +
        s.id +
        '|leave" ' +
        (a[s.id] === "leave" ? "checked" : "") +
        "></td></tr>";
    });
    h += "</tbody></table></div></div>";
    todayHost.innerHTML = h;
    bindLessonNav(total);
    var inputs = todayHost.querySelectorAll("[data-att]");
    Array.prototype.forEach.call(inputs, function (x) {
      x.onchange = function () {
        var parts = x.dataset.att.split("|"),
          sid = parts[0],
          status = parts[1],
          aa = attendanceFor(current);
        if (x.checked) aa[sid] = status;
        else if (aa[sid] === status) delete aa[sid];
        save();
        renderAttendanceStep(lessons);
      };
    });
  }

  attendancePanel = { defaultStep, renderAttendanceStep };
  window.addEventListener("DOMContentLoaded", function () {
    if (!document.getElementById("today").classList.contains("hidden")) {
      manualLessonIndex = null;
      renderToday();
    }
  });
  var originalTimetable = renderTimetable;
  renderTimetable = function () {
    originalTimetable();
    var cols = timetableHost.querySelectorAll(".day-col");
    Array.prototype.forEach.call(cols, function (col, i) {
      if (db.attendanceConfig[i] && db.attendanceConfig[i].enabled) {
        var body = col.querySelector(".day-body");
        if (body && !body.querySelector(".attendance-slot")) {
          var slot = document.createElement("div");
          slot.className = "slot attendance-slot";
          slot.innerHTML =
            '<div class="slot-name">✓ Mæting</div><div class="slot-time">Fyrir fyrsta tíma</div><div class="slot-items">Mættur / Leyfi</div>';
          body.insertBefore(slot, body.firstChild);
        }
      }
    });
  };

  if (!document.querySelector("script[data-daily-tools-loader]")) {
    var tools = document.createElement("script");
    tools.src = "./daily-tools.js?v=4";
    tools.defer = true;
    tools.setAttribute("data-daily-tools-loader", "1");
    document.head.appendChild(tools);
  }
})();
