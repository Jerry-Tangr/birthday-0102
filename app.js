(() => {
  "use strict";

  const defaults = {
    recipient: "特别的你",
    birthdayMonth: 1,
    birthdayDay: 2,
    mainWish: "有些日子，因为是你，才值得期待。",
    question: "是谁要过生日了呢？",
    giggle: "嘻嘻",
    guess: "你猜",
    revealCaption: "今天的主角，当然是你。"
  };

  const config = { ...defaults, ...(window.BIRTHDAY_CONFIG || {}) };
  const DAY_MS = 86400000;
  const monthNames = ["一月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"];
  const monthNamesEnglish = [
    "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
    "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"
  ];

  const dom = {
    recipientName: document.querySelector("#recipientName"),
    mainWish: document.querySelector("#mainWish"),
    countdown: document.querySelector(".countdown"),
    countdownLabel: document.querySelector("#countdownLabel"),
    countdownDays: document.querySelector("#countdownDays"),
    countdownStatus: document.querySelector("#countdownStatus"),
    targetDate: document.querySelector("#targetDate"),
    calendarCard: document.querySelector("#calendarCard"),
    calendarFlip: document.querySelector("#calendarFlip"),
    calendarGrid: document.querySelector("#calendarGrid"),
    monthEnglish: document.querySelector("#monthEnglish"),
    monthName: document.querySelector("#monthName"),
    previousMonth: document.querySelector("#previousMonth"),
    nextMonth: document.querySelector("#nextMonth"),
    dots: [...document.querySelectorAll("[data-dot]")],
    homeScreen: document.querySelector("#homeScreen"),
    openSurprise: document.querySelector("#openSurprise"),
    cinema: document.querySelector("#cinema"),
    cinemaStatus: document.querySelector("#cinemaStatus"),
    closeCinema: document.querySelector("#closeCinema"),
    sceneQuestion: document.querySelector("#sceneQuestion"),
    sceneGuess: document.querySelector("#sceneGuess"),
    sceneReveal: document.querySelector("#sceneReveal"),
    questionText: document.querySelector("#questionText"),
    giggleText: document.querySelector("#giggleText"),
    guessText: document.querySelector("#guessText"),
    revealCaption: document.querySelector("#revealCaption"),
    revealPhoto: document.querySelector("#revealPhoto"),
    revealActions: document.querySelector("#revealActions"),
    replayCinema: document.querySelector("#replayCinema"),
    backToCalendar: document.querySelector("#backToCalendar"),
    confettiLayer: document.querySelector("#confettiLayer"),
    sandCanvas: document.querySelector("#sandCanvas")
  };

  let calendarState = {
    targetYear: new Date().getFullYear(),
    targetMonthIndex: 0,
    targetDay: 2,
    targetSerial: 0,
    daysLeft: 0,
    isBirthday: false
  };
  let calendarOffset = 0;
  let midnightTimer = 0;
  let lastRefreshSerial = -1;
  let calendarFlipTimer = 0;

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function dateSerial(date) {
    return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);
  }

  function buildDate(year, monthIndex, day) {
    return new Date(year, monthIndex, day, 12, 0, 0, 0);
  }

  function getBirthdayState(now = new Date()) {
    const birthdayMonthIndex = Math.max(0, Math.min(11, Number(config.birthdayMonth) - 1));
    const birthdayDay = Math.max(1, Math.min(31, Number(config.birthdayDay)));
    const todaySerial = dateSerial(now);
    let targetYear = now.getFullYear();
    let target = buildDate(targetYear, birthdayMonthIndex, birthdayDay);

    if (todaySerial > dateSerial(target)) {
      targetYear += 1;
      target = buildDate(targetYear, birthdayMonthIndex, birthdayDay);
    }

    const targetSerial = dateSerial(target);
    const daysLeft = Math.max(0, targetSerial - todaySerial);

    return {
      targetYear,
      targetMonthIndex: birthdayMonthIndex,
      targetDay: birthdayDay,
      targetSerial,
      daysLeft,
      isBirthday: daysLeft === 0
    };
  }

  function updateCountdown(now) {
    calendarState = getBirthdayState(now);
    const { targetYear, targetMonthIndex, targetDay, daysLeft, isBirthday } = calendarState;
    const targetIso = `${targetYear}-${pad(targetMonthIndex + 1)}-${pad(targetDay)}`;

    dom.countdownDays.textContent = pad(daysLeft);
    dom.countdownLabel.textContent = isBirthday ? "今天就是生日" : "距离生日还有";
    dom.countdownStatus.textContent = isBirthday ? "生日快乐" : "正在期待";
    dom.countdown.classList.toggle("is-birthday", isBirthday);
    dom.targetDate.dateTime = targetIso;
    dom.targetDate.textContent = `${targetYear}.${pad(targetMonthIndex + 1)}.${pad(targetDay)}`;
  }

  function createCrown() {
    return `
      <span class="birthday-crown" aria-hidden="true">
        <svg viewBox="0 0 24 18">
          <path d="M2.5 16 1 5.4l5.6 3.2L12 1l5.4 7.6L23 5.4 21.5 16h-19Z"/>
          <circle cx="1.8" cy="4.5" r="1.5"/>
          <circle cx="12" cy="1.2" r="1.4"/>
          <circle cx="22.2" cy="4.5" r="1.5"/>
        </svg>
      </span>`;
  }

  function renderCalendar(animationDirection = 0) {
    const { targetYear, targetMonthIndex, targetDay } = calendarState;
    const isDecemberPage = calendarOffset === 0;
    const year = isDecemberPage ? targetYear - 1 : targetYear;
    const monthIndex = isDecemberPage ? 11 : targetMonthIndex;
    const firstWeekday = new Date(year, monthIndex, 1, 12).getDay();
    const daysInMonth = new Date(year, monthIndex + 1, 0, 12).getDate();
    const now = new Date();
    const todaySerial = dateSerial(now);
    const fragment = document.createDocumentFragment();

    dom.monthEnglish.textContent = `${monthNamesEnglish[monthIndex]} · ${year}`;
    dom.monthName.textContent = monthNames[monthIndex];
    dom.calendarGrid.setAttribute("aria-label", `${year}年${monthIndex + 1}月`);

    for (let cellIndex = 0; cellIndex < 42; cellIndex += 1) {
      const dayNumber = cellIndex - firstWeekday + 1;
      const cell = document.createElement("div");
      cell.className = "day";
      cell.setAttribute("role", "gridcell");

      if (dayNumber < 1 || dayNumber > daysInMonth) {
        cell.classList.add("day--empty");
        cell.setAttribute("aria-hidden", "true");
        fragment.appendChild(cell);
        continue;
      }

      const date = buildDate(year, monthIndex, dayNumber);
      const serial = dateSerial(date);
      const column = cellIndex % 7;
      const isBirthday = year === targetYear
        && monthIndex === targetMonthIndex
        && dayNumber === targetDay;
      const isToday = serial === todaySerial;

      if (column === 0 || column === 6) cell.classList.add("day--weekend");
      if (isToday) cell.classList.add("day--today");
      if (isBirthday) cell.classList.add("day--birthday");

      cell.setAttribute(
        "aria-label",
        `${year}年${monthIndex + 1}月${dayNumber}日${isBirthday ? "，生日" : isToday ? "，今天" : ""}`
      );
      cell.innerHTML = `
        ${isBirthday ? createCrown() : ""}
        <span class="day__number">${dayNumber}</span>
        ${isBirthday ? '<span class="birthday-label" aria-hidden="true">生日</span>' : ""}
      `;
      fragment.appendChild(cell);
    }

    dom.calendarGrid.replaceChildren(fragment);
    dom.previousMonth.disabled = calendarOffset === 0;
    dom.nextMonth.disabled = calendarOffset === 1;
    dom.dots.forEach((dot) => {
      dot.classList.toggle("is-active", Number(dot.dataset.dot) === calendarOffset);
    });

    if (animationDirection !== 0) {
      window.clearTimeout(calendarFlipTimer);
      dom.calendarFlip.classList.remove("is-turning-next", "is-turning-prev");
      void dom.calendarFlip.offsetWidth;
      dom.calendarFlip.classList.add(animationDirection > 0 ? "is-turning-next" : "is-turning-prev");
      calendarFlipTimer = window.setTimeout(() => {
        dom.calendarFlip.classList.remove("is-turning-next", "is-turning-prev");
      }, 520);
    }
  }

  function changeMonth(nextOffset) {
    const clampedOffset = Math.max(0, Math.min(1, nextOffset));
    if (clampedOffset === calendarOffset) return;
    const direction = clampedOffset > calendarOffset ? 1 : -1;
    calendarOffset = clampedOffset;
    renderCalendar(direction);
  }

  function refreshDateState(animateDirection = 0) {
    const now = new Date();
    const todaySerial = dateSerial(now);
    const targetYearBefore = calendarState.targetYear;
    updateCountdown(now);
    let autoDirection = animateDirection;

    if (calendarState.targetYear !== targetYearBefore) {
      calendarOffset = 0;
      autoDirection = 0;
    } else if (
      now.getFullYear() === calendarState.targetYear
      && now.getMonth() === calendarState.targetMonthIndex
      && calendarOffset !== 1
    ) {
      // At midnight on January 1, move the calendar onto the birthday month automatically.
      calendarOffset = 1;
      autoDirection = 1;
    }

    lastRefreshSerial = todaySerial;
    renderCalendar(autoDirection);
  }

  function scheduleMidnightRefresh() {
    window.clearTimeout(midnightTimer);
    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 120);
    midnightTimer = window.setTimeout(() => {
      refreshDateState();
      scheduleMidnightRefresh();
    }, Math.max(1000, nextMidnight.getTime() - now.getTime()));
  }

  function initializePageCopy() {
    dom.recipientName.textContent = config.recipient;
    dom.mainWish.textContent = config.mainWish;
    dom.questionText.textContent = config.question;
    dom.giggleText.textContent = config.giggle;
    dom.guessText.textContent = config.guess;
    dom.revealCaption.textContent = config.revealCaption;
    document.title = `${config.birthdayMonth}月${config.birthdayDay}日 · 生日快乐`;
  }

  function initializeCalendar() {
    const now = new Date();
    updateCountdown(now);
    const isTodayOrBirthdayMonth = now.getFullYear() === calendarState.targetYear
      && now.getMonth() === calendarState.targetMonthIndex;
    calendarOffset = isTodayOrBirthdayMonth ? 1 : 0;
    lastRefreshSerial = dateSerial(now);
    renderCalendar();

    dom.previousMonth.addEventListener("click", () => changeMonth(calendarOffset - 1));
    dom.nextMonth.addEventListener("click", () => changeMonth(calendarOffset + 1));

    dom.calendarCard.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        changeMonth(calendarOffset - 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        changeMonth(calendarOffset + 1);
      }
    });

    let pointerStart = null;
    dom.calendarCard.addEventListener("pointerdown", (event) => {
      if (event.target.closest("button")) return;
      pointerStart = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
    });
    dom.calendarCard.addEventListener("pointerup", (event) => {
      if (!pointerStart || event.pointerId !== pointerStart.pointerId) return;
      const deltaX = event.clientX - pointerStart.x;
      const deltaY = event.clientY - pointerStart.y;
      pointerStart = null;
      if (Math.abs(deltaX) < 44 || Math.abs(deltaX) < Math.abs(deltaY) * 1.15) return;
      changeMonth(calendarOffset + (deltaX < 0 ? 1 : -1));
    });
    dom.calendarCard.addEventListener("pointercancel", () => {
      pointerStart = null;
    });

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && dateSerial(new Date()) !== lastRefreshSerial) {
        refreshDateState();
      }
    });
    window.addEventListener("pageshow", scheduleMidnightRefresh);
    scheduleMidnightRefresh();
  }

  class SandPainter {
    constructor(canvas) {
      this.canvas = canvas;
      this.context = canvas.getContext("2d", { alpha: true });
      this.particles = [];
      this.animationFrame = 0;
      this.startedAt = 0;
      this.duration = 2800;
      this.width = 0;
      this.height = 0;
      this.dpr = 1;
      this.fadeTimer = 0;
      this.running = false;
    }

    colorAt(position, alpha = 1) {
      const stops = [
        [0, [255, 222, 144]],
        [0.24, [255, 158, 190]],
        [0.5, [202, 174, 255]],
        [0.76, [134, 221, 255]],
        [1, [255, 230, 172]]
      ];
      const clamped = Math.max(0, Math.min(1, position));
      let left = stops[0];
      let right = stops[stops.length - 1];
      for (let index = 0; index < stops.length - 1; index += 1) {
        if (clamped >= stops[index][0] && clamped <= stops[index + 1][0]) {
          left = stops[index];
          right = stops[index + 1];
          break;
        }
      }
      const span = right[0] - left[0] || 1;
      const mix = (clamped - left[0]) / span;
      const rgb = left[1].map((value, index) => Math.round(value + (right[1][index] - value) * mix));
      return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
    }

    prepare(text) {
      const bounds = this.canvas.getBoundingClientRect();
      this.width = Math.max(1, Math.round(bounds.width));
      this.height = Math.max(1, Math.round(bounds.height));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.context.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.context.clearRect(0, 0, this.width, this.height);

      const targetCanvas = document.createElement("canvas");
      targetCanvas.width = this.width;
      targetCanvas.height = this.height;
      const targetContext = targetCanvas.getContext("2d", { willReadFrequently: true });
      const characterCount = [...text].length;
      const maxByWidth = (this.width * 0.88) / (characterCount + 0.32);
      const preferred = this.width < 600 ? this.width * 0.085 : 86;
      const fontSize = Math.max(27, Math.min(preferred, maxByWidth));
      const targetY = this.height * (this.width < 600 ? 0.46 : 0.47);

      targetContext.clearRect(0, 0, this.width, this.height);
      targetContext.fillStyle = "#ffffff";
      targetContext.font = `600 ${fontSize}px "STKaiti", "KaiTi", "Songti SC", serif`;
      targetContext.textAlign = "center";
      targetContext.textBaseline = "middle";
      targetContext.fillText(text, this.width / 2, targetY);

      const pixels = targetContext.getImageData(0, 0, this.width, this.height).data;
      const step = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 7
        : fontSize > 56 ? 5 : 4;
      const particles = [];
      const random = (min, max) => min + Math.random() * (max - min);

      for (let y = 0; y < this.height; y += step) {
        for (let x = 0; x < this.width; x += step) {
          const alpha = pixels[(y * this.width + x) * 4 + 3];
          if (alpha < 115) continue;

          const spread = (Math.random() - 0.5) * step * 0.75;
          const targetX = x + spread;
          const translatedY = y + spread;
          const fromBottom = Math.random() < 0.84;
          const startX = fromBottom
            ? targetX + random(-this.width * 0.22, this.width * 0.22)
            : (Math.random() < 0.5 ? -28 : this.width + 28);
          const startY = fromBottom
            ? this.height + random(18, Math.max(80, this.height * 0.34))
            : translatedY + random(-90, 90);
          const colorPosition = (targetX / this.width) * 0.66
            + (translatedY / this.height) * 0.26
            + random(-0.1, 0.1);

          particles.push({
            targetX,
            targetY: translatedY,
            startX,
            startY,
            arcX: (targetX - startX) * random(-0.22, 0.22),
            delay: (targetX / this.width) * 0.25 + Math.random() * 0.09,
            flight: random(0.53, 0.66),
            size: random(1.15, 2.35) * (step <= 4 ? 0.92 : 1),
            color: this.colorAt(colorPosition),
            phase: Math.random() * Math.PI * 2,
            drift: random(0, Math.PI * 2)
          });
        }
      }

      // A sparse halo of extra grains makes the phrase feel closer to falling sand.
      const haloCount = Math.min(130, Math.round(particles.length * 0.1));
      for (let index = 0; index < haloCount; index += 1) {
        const source = particles[Math.floor(Math.random() * particles.length)];
        if (!source) break;
        const targetX = source.targetX + random(-19, 19);
        const targetY = source.targetY + random(-15, 15);
        particles.push({
          targetX,
          targetY,
          startX: targetX + random(-120, 120),
          startY: this.height + random(30, this.height * 0.3),
          arcX: random(-24, 24),
          delay: random(0.03, 0.36),
          flight: random(0.5, 0.67),
          size: random(0.65, 1.25),
          color: this.colorAt(targetX / this.width, 0.72),
          phase: Math.random() * Math.PI * 2,
          drift: random(0, Math.PI * 2)
        });
      }

      this.particles = particles;
    }

    draw(now) {
      if (!this.running) return;
      const elapsed = (now - this.startedAt) / this.duration;
      const context = this.context;
      context.clearRect(0, 0, this.width, this.height);
      context.globalCompositeOperation = "lighter";

      for (let index = 0; index < this.particles.length; index += 1) {
        const particle = this.particles[index];
        const progress = Math.max(0, Math.min(1, (elapsed - particle.delay) / particle.flight));
        if (progress <= 0) continue;

        const eased = 1 - Math.pow(1 - progress, 3);
        const arc = Math.sin(eased * Math.PI) * particle.arcX;
        const settle = Math.max(0, 1 - progress);
        let x = particle.startX + (particle.targetX - particle.startX) * eased + arc;
        let y = particle.startY + (particle.targetY - particle.startY) * eased
          + Math.sin(eased * Math.PI) * (particle.targetY - particle.startY) * 0.035;

        if (progress < 1) {
          x += Math.sin(elapsed * 34 + particle.drift) * 2.4 * settle;
          y += Math.cos(elapsed * 29 + particle.drift) * 2.1 * settle;
        } else {
          x += Math.sin(now * 0.0011 + particle.phase) * 0.28;
          y += Math.cos(now * 0.0009 + particle.phase) * 0.22;
        }

        const appear = Math.min(1, progress * 5);
        const twinkle = progress >= 1
          ? 0.8 + Math.sin(now * 0.0021 + particle.phase) * 0.16
          : 1;
        context.globalAlpha = appear * twinkle;
        context.fillStyle = particle.color;

        if (particle.size > 2.05) {
          context.beginPath();
          context.arc(x, y, particle.size * 0.72, 0, Math.PI * 2);
          context.fill();
        } else {
          context.fillRect(x - particle.size * 0.55, y - particle.size * 0.55, particle.size, particle.size);
        }
      }

      context.globalAlpha = 1;
      context.globalCompositeOperation = "source-over";
      this.animationFrame = window.requestAnimationFrame((time) => this.draw(time));
    }

    start(text, duration = 2800) {
      this.stop();
      this.duration = duration;
      this.prepare(text);
      this.running = true;
      this.startedAt = performance.now();
      this.canvas.classList.add("is-active");
      this.animationFrame = window.requestAnimationFrame((time) => this.draw(time));
    }

    fadeOut() {
      this.canvas.classList.remove("is-active");
      window.clearTimeout(this.fadeTimer);
      this.fadeTimer = window.setTimeout(() => this.stop(), 760);
    }

    stop() {
      this.running = false;
      window.cancelAnimationFrame(this.animationFrame);
      window.clearTimeout(this.fadeTimer);
      this.canvas.classList.remove("is-active");
      if (this.context) {
        this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
      }
    }
  }

  const sandPainter = new SandPainter(dom.sandCanvas);
  let cinemaRunId = 0;
  let cinemaIsOpen = false;
  let cinemaIsRunning = false;
  let lastFocusedElement = null;
  let confettiTimer = 0;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function pause(milliseconds) {
    return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
  }

  async function continueCinema(runId) {
    return cinemaIsOpen && cinemaIsRunning && runId === cinemaRunId;
  }

  function clearCinemaVisuals() {
    dom.sceneQuestion.classList.remove("is-visible");
    dom.sceneGuess.classList.remove("is-visible");
    dom.giggleText.classList.remove("is-visible");
    dom.guessText.classList.remove("is-visible");
    dom.sceneReveal.classList.remove("is-visible");
    dom.confettiLayer.replaceChildren();
    window.clearTimeout(confettiTimer);
    sandPainter.stop();
  }

  function createConfetti() {
    if (reduceMotion) return;
    dom.confettiLayer.replaceChildren();
    const colors = ["#ffcf78", "#ff9db9", "#c7adff", "#88dcff", "#fff1d0", "#ff7f9e"];
    const fragment = document.createDocumentFragment();

    for (let index = 0; index < 64; index += 1) {
      const piece = document.createElement("i");
      const isRound = Math.random() > 0.7;
      const width = isRound ? 6 + Math.random() * 4 : 5 + Math.random() * 6;
      piece.className = "confetti";
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.setProperty("--w", `${width}px`);
      piece.style.setProperty("--h", `${isRound ? width : 9 + Math.random() * 10}px`);
      piece.style.setProperty("--radius", isRound ? "50%" : Math.random() > 0.5 ? "2px" : "8px");
      piece.style.setProperty("--color", colors[Math.floor(Math.random() * colors.length)]);
      piece.style.setProperty("--duration", `${3.2 + Math.random() * 2.5}s`);
      piece.style.setProperty("--delay", `${Math.random() * 0.75}s`);
      piece.style.setProperty("--drift", `${-120 + Math.random() * 240}px`);
      piece.style.setProperty("--spin", `${360 + Math.random() * 900}deg`);
      piece.style.setProperty("--rotate", `${Math.random() * 180}deg`);
      fragment.appendChild(piece);
    }

    dom.confettiLayer.appendChild(fragment);
    confettiTimer = window.setTimeout(() => dom.confettiLayer.replaceChildren(), 7000);
  }

  async function playCinema(runId) {
    // 1. 开场黑幕，渐变沙画聚成第一句话。
    await pause(420);
    if (!continueCinema(runId)) return;
    dom.cinemaStatus.textContent = config.question;
    sandPainter.start(config.question, reduceMotion ? 1450 : 2800);

    await pause(reduceMotion ? 520 : 1500);
    if (!continueCinema(runId)) return;
    dom.sceneQuestion.classList.add("is-visible");

    await pause(reduceMotion ? 1450 : 2050);
    if (!continueCinema(runId)) return;
    dom.sceneQuestion.classList.remove("is-visible");
    sandPainter.fadeOut();

    // 2. 再次回到黑幕，完整停留约 3 秒。
    await pause(650);
    if (!continueCinema(runId)) return;
    await pause(3000);
    if (!continueCinema(runId)) return;

    // 3. “嘻嘻” → 0.5 秒后“你猜” → 1 秒后揭晓图3。
    dom.cinemaStatus.textContent = config.giggle;
    dom.sceneGuess.classList.add("is-visible");
    dom.giggleText.classList.add("is-visible");
    await pause(500);
    if (!continueCinema(runId)) return;
    dom.cinemaStatus.textContent = `${config.giggle}，${config.guess}`;
    dom.guessText.classList.add("is-visible");

    await pause(1000);
    if (!continueCinema(runId)) return;
    dom.cinemaStatus.textContent = config.revealCaption;
    dom.sceneReveal.classList.add("is-visible");
    createConfetti();
    cinemaIsRunning = false;
    dom.replayCinema.focus({ preventScroll: true });
  }

  function openCinema() {
    if (cinemaIsOpen) return;
    lastFocusedElement = document.activeElement;
    cinemaIsOpen = true;
    cinemaRunId += 1;
    const runId = cinemaRunId;
    clearCinemaVisuals();
    dom.cinema.classList.remove("is-playing");
    void dom.cinema.offsetWidth;
    dom.cinema.classList.add("is-open", "is-playing");
    dom.cinema.inert = false;
    dom.homeScreen.inert = true;
    dom.cinema.setAttribute("aria-hidden", "false");
    document.body.classList.add("cinema-open");
    cinemaIsRunning = true;
    dom.cinemaStatus.textContent = "";
    dom.closeCinema.focus({ preventScroll: true });
    playCinema(runId);
  }

  function closeCinema() {
    if (!cinemaIsOpen) return;
    cinemaRunId += 1;
    cinemaIsOpen = false;
    cinemaIsRunning = false;
    sandPainter.stop();
    dom.cinema.classList.remove("is-open", "is-playing");
    const previousFocus = lastFocusedElement && document.contains(lastFocusedElement)
      ? lastFocusedElement
      : dom.openSurprise;
    dom.closeCinema.blur();
    dom.cinema.inert = true;
    dom.homeScreen.inert = false;
    dom.cinema.setAttribute("aria-hidden", "true");
    document.body.classList.remove("cinema-open");
    previousFocus.focus({ preventScroll: true });
    window.setTimeout(() => {
      if (!cinemaIsOpen) {
        clearCinemaVisuals();
      }
    }, 460);
  }

  function replayCinema() {
    if (!cinemaIsOpen) return;
    cinemaRunId += 1;
    const runId = cinemaRunId;
    clearCinemaVisuals();
    dom.cinema.classList.remove("is-playing");
    dom.cinemaStatus.textContent = "";
    void dom.cinema.offsetWidth;
    dom.cinema.classList.add("is-playing");
    cinemaIsRunning = true;
    dom.closeCinema.focus({ preventScroll: true });
    playCinema(runId);
  }

  function initializeCinema() {
    dom.openSurprise.addEventListener("click", openCinema);
    dom.closeCinema.addEventListener("click", closeCinema);
    dom.backToCalendar.addEventListener("click", closeCinema);
    dom.replayCinema.addEventListener("click", replayCinema);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && cinemaIsOpen) closeCinema();
    });

    // Load the hidden final picture before it is needed by the sequence.
    if (dom.revealPhoto.decode) {
      dom.revealPhoto.decode().catch(() => {});
    }
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator) || !/^https?:$/.test(window.location.protocol)) return;
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {
        // Offline caching is an enhancement; the page still works without it.
      });
    });
  }

  initializePageCopy();
  initializeCalendar();
  initializeCinema();
  registerServiceWorker();
})();
