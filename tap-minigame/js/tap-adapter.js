"use strict";

(function installTapAdapter(global) {
  const tapApi = global.tap;
  if (!tapApi || typeof tapApi.createCanvas !== "function") {
    throw new Error("TapTap 小游戏运行环境未找到：缺少全局 tap API");
  }

  const system = typeof tapApi.getSystemInfoSync === "function"
    ? tapApi.getSystemInfoSync() || {}
    : {};
  const screenWidth = Number(system.windowWidth || system.screenWidth || 960);
  const screenHeight = Number(system.windowHeight || system.screenHeight || 540);
  const logicalWidth = Math.max(720, screenWidth);
  const logicalHeight = Math.max(480, screenHeight);
  const canvas = tapApi.createCanvas();
  canvas.width = logicalWidth;
  canvas.height = logicalHeight;
  canvas.style = canvas.style || {};

  const eventRegistry = new Map();
  const elementRegistry = new Map();
  const classRegistry = new Map();
  const HUD_COLORS = {
    ink: "#28251f",
    paper: "#fff8dc",
    red: "#d94b3f",
    orange: "#f2763d",
    yellow: "#f4c84b",
    blue: "#4098a9",
    green: "#6da768",
    muted: "#8d826e",
  };

  function classListFor(element) {
    const values = new Set();
    return {
      add: (...names) => names.forEach((name) => values.add(name)),
      remove: (...names) => names.forEach((name) => values.delete(name)),
      toggle: (name, force) => {
        const enabled = force === undefined ? !values.has(name) : Boolean(force);
        if (enabled) values.add(name); else values.delete(name);
        return enabled;
      },
      contains: (name) => values.has(name),
      toString: () => Array.from(values).join(" "),
      _values: values,
      _element: element,
    };
  }

  class VirtualElement {
    constructor(id = "") {
      this.id = id;
      this.hidden = false;
      this.disabled = false;
      this.textContent = "";
      this._innerHTML = "";
      this.dataset = {};
      this.style = {};
      this.attributes = {};
      this.listeners = new Map();
      this.classList = classListFor(this);
    }

    get innerHTML() { return this._innerHTML; }
    set innerHTML(value) { this._innerHTML = String(value || ""); }
    setAttribute(name, value) { this.attributes[name] = String(value); }
    getAttribute(name) { return this.attributes[name]; }
    appendChild() { return null; }
    remove() {}
    focus() {}
    querySelector() { return null; }
    querySelectorAll() { return []; }

    addEventListener(type, handler) {
      if (!this.listeners.has(type)) this.listeners.set(type, []);
      this.listeners.get(type).push(handler);
    }

    removeEventListener(type, handler) {
      const handlers = this.listeners.get(type) || [];
      this.listeners.set(type, handlers.filter((item) => item !== handler));
    }

    dispatchEvent(event) {
      const normalized = event || {};
      normalized.type ||= "click";
      normalized.target ||= this;
      normalized.currentTarget = this;
      normalized.preventDefault ||= function preventDefault() {};
      (this.listeners.get(normalized.type) || []).forEach((handler) => handler(normalized));
      return true;
    }

    click() {
      if (!this.disabled) this.dispatchEvent({ type: "click" });
    }

    getBoundingClientRect() {
      return { left: 0, top: 0, right: logicalWidth, bottom: logicalHeight, width: logicalWidth, height: logicalHeight };
    }
  }

  function element(id) {
    if (id === "gameCanvas") return canvas;
    if (!elementRegistry.has(id)) elementRegistry.set(id, new VirtualElement(id));
    return elementRegistry.get(id);
  }

  canvas.addEventListener = function addEventListener(type, handler) {
    if (!eventRegistry.has(type)) eventRegistry.set(type, []);
    eventRegistry.get(type).push(handler);
  };
  canvas.removeEventListener = function removeEventListener(type, handler) {
    const handlers = eventRegistry.get(type) || [];
    eventRegistry.set(type, handlers.filter((item) => item !== handler));
  };
  canvas.getBoundingClientRect = function getBoundingClientRect() {
    return { left: 0, top: 0, right: logicalWidth, bottom: logicalHeight, width: logicalWidth, height: logicalHeight };
  };

  const documentShim = {
    getElementById: element,
    createElement: (tagName) => new VirtualElement(String(tagName || "element")),
    querySelector(selector) {
      if (!classRegistry.has(selector)) classRegistry.set(selector, new VirtualElement(selector));
      return classRegistry.get(selector);
    },
    querySelectorAll() { return []; },
    addEventListener() {},
    removeEventListener() {},
    body: new VirtualElement("body"),
    documentElement: new VirtualElement("html"),
  };

  const saveFile = `${tapApi.env && tapApi.env.USER_DATA_PATH ? tapApi.env.USER_DATA_PATH : "tapfile://usr"}/word-guard-save.json`;
  let storageData = {};
  try {
    const fs = tapApi.getFileSystemManager && tapApi.getFileSystemManager();
    const raw = fs && fs.readFileSync ? fs.readFileSync(saveFile, "utf8") : "";
    if (raw) storageData = JSON.parse(raw);
  } catch (_) {
    storageData = {};
  }

  function flushStorage() {
    try {
      const fs = tapApi.getFileSystemManager && tapApi.getFileSystemManager();
      if (fs && fs.writeFileSync) fs.writeFileSync(saveFile, JSON.stringify(storageData), "utf8");
    } catch (error) {
      console.warn("TapTap 本地存档写入失败", error);
    }
  }

  const localStorageShim = {
    getItem(key) { return Object.prototype.hasOwnProperty.call(storageData, key) ? storageData[key] : null; },
    setItem(key, value) { storageData[key] = String(value); flushStorage(); },
    removeItem(key) { delete storageData[key]; flushStorage(); },
    clear() { storageData = {}; flushStorage(); },
    key(index) { return Object.keys(storageData)[index] || null; },
    get length() { return Object.keys(storageData).length; },
  };

  class SilentAudioContext {
    constructor() {
      this.currentTime = 0;
      this.destination = {};
    }
    createOscillator() {
      return { type: "sine", frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} };
    }
    createGain() {
      return { gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} };
    }
    resume() { return Promise.resolve(); }
  }

  const windowShim = {
    devicePixelRatio: 1,
    innerWidth: logicalWidth,
    innerHeight: logicalHeight,
    AudioContext: SilentAudioContext,
    webkitAudioContext: SilentAudioContext,
    addEventListener(type, handler) {
      if (!eventRegistry.has(`window:${type}`)) eventRegistry.set(`window:${type}`, []);
      eventRegistry.get(`window:${type}`).push(handler);
    },
    removeEventListener() {},
    dispatchEvent(event) {
      (eventRegistry.get(`window:${event.type}`) || []).forEach((handler) => handler(event));
    },
    setTimeout: global.setTimeout,
    clearTimeout: global.clearTimeout,
    requestAnimationFrame: global.requestAnimationFrame,
    cancelAnimationFrame: global.cancelAnimationFrame,
  };
  windowShim.window = windowShim;
  windowShim.document = documentShim;
  windowShim.localStorage = localStorageShim;

  global.window = windowShim;
  global.document = documentShim;
  global.localStorage = localStorageShim;
  global.performance ||= { now: () => Date.now() };

  const adapter = {
    canvas,
    system,
    screenWidth,
    screenHeight,
    logicalWidth,
    logicalHeight,
    hud: {
      progress: 0,
      health: 4,
      diamonds: 0,
      wave: 0,
      totalWaves: 4,
      chapter: "字阵守卫",
      gameState: "loading",
      weaponNames: [],
      chestCount: 0,
      toast: "",
    },
    loginState: "pending",
    loginCode: "",
    setHud(nextState) { this.hud = { ...this.hud, ...(nextState || {}) }; },
    getElement: element,
    dispatch(id, type) {
      const target = element(id);
      target.dispatchEvent({ type, target, currentTarget: target, preventDefault() {} });
    },
    login() {
      if (typeof tapApi.login !== "function") {
        this.loginState = "unsupported";
        return;
      }
      tapApi.login({
        success: (result) => {
          this.loginCode = result && result.code ? result.code : "";
          this.loginState = "ready";
          console.log("TapTap 登录成功");
        },
        fail: (error) => {
          this.loginState = "failed";
          console.warn("TapTap 登录失败", error);
        },
      });
    },
    boot() {
      this.login();
      global.setTimeout(() => {
        element("startButton").click();
        global.setTimeout(() => element("enterBattleButton").click(), 40);
      }, 60);
    },
    drawHud(ctx, width, height) {
      const state = this.hud;
      const scaleX = width / logicalWidth;
      const scaleY = height / logicalHeight;
      ctx.save();
      ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

      ctx.fillStyle = "rgba(255,248,220,.94)";
      ctx.strokeStyle = HUD_COLORS.ink;
      ctx.lineWidth = 3;
      roundedRect(ctx, 16, 14, logicalWidth - 32, 70, 10);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = HUD_COLORS.red;
      ctx.fillRect(28, 27, 10, 43);
      ctx.fillStyle = HUD_COLORS.ink;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = "900 12px sans-serif";
      ctx.fillText(`当前战场 · ${state.chapter}`, 50, 34);
      ctx.font = "900 20px sans-serif";
      ctx.fillText(`第 ${state.wave}/${state.totalWaves} 波`, 50, 59);

      const barX = Math.max(250, logicalWidth * .33);
      const barW = Math.max(210, logicalWidth * .31);
      ctx.fillStyle = "#e7d9b5";
      ctx.fillRect(barX, 34, barW, 20);
      ctx.strokeRect(barX, 34, barW, 20);
      ctx.fillStyle = HUD_COLORS.orange;
      ctx.fillRect(barX + 3, 37, Math.max(0, (barW - 6) * Math.min(100, state.progress) / 100), 14);
      ctx.fillStyle = HUD_COLORS.ink;
      ctx.textAlign = "center";
      ctx.font = "900 12px sans-serif";
      ctx.fillText(`清场 ${Math.round(state.progress)}%`, barX + barW / 2, 67);

      ctx.textAlign = "right";
      ctx.font = "900 15px sans-serif";
      ctx.fillStyle = HUD_COLORS.red;
      ctx.fillText(`命 ${state.health}`, logicalWidth - 116, 38);
      ctx.fillStyle = HUD_COLORS.blue;
      ctx.fillText(`钻 ${state.diamonds}`, logicalWidth - 32, 38);
      ctx.fillStyle = HUD_COLORS.ink;
      ctx.font = "800 11px sans-serif";
      ctx.fillText((state.weaponNames || []).join(" · ") || "木字弩", logicalWidth - 32, 63);

      drawControl(ctx, 78, logicalHeight - 68, 48, "左", HUD_COLORS.blue);
      drawControl(ctx, 184, logicalHeight - 68, 48, "右", HUD_COLORS.green);
      drawControl(ctx, logicalWidth - 82, logicalHeight - 72, 56, "弹", HUD_COLORS.red);

      if (this.loginState !== "ready") {
        ctx.fillStyle = "rgba(40,37,31,.78)";
        roundedRect(ctx, logicalWidth - 212, 92, 180, 28, 7);
        ctx.fill();
        ctx.fillStyle = HUD_COLORS.paper;
        ctx.textAlign = "center";
        ctx.font = "800 11px sans-serif";
        ctx.fillText(this.loginState === "failed" ? "TapTap 登录失败，可继续单机游玩" : "正在连接 TapTap…", logicalWidth - 122, 106);
      }

      ctx.restore();
    },
  };

  function roundedRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  function drawControl(ctx, x, y, radius, label, color) {
    ctx.fillStyle = `${color}cc`;
    ctx.strokeStyle = HUD_COLORS.ink;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = HUD_COLORS.paper;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `900 ${label === "弹" ? 28 : 18}px sans-serif`;
    ctx.fillText(label, x, y + 1);
  }

  function touchPoint(event) {
    const touch = event && ((event.touches && event.touches[0]) || (event.changedTouches && event.changedTouches[0]));
    if (!touch) return null;
    return { x: Number(touch.clientX || touch.pageX || touch.x || 0), y: Number(touch.clientY || touch.pageY || touch.y || 0) };
  }

  function releaseControls() {
    ["leftButton", "rightButton", "shootButton"].forEach((id) => adapter.dispatch(id, "pointerup"));
  }

  function applyTouch(event) {
    const point = touchPoint(event);
    if (!point) return;
    releaseControls();
    if (adapter.hud.gameState === "levelclear") {
      adapter.dispatch("nextLevelButton", "click");
      return;
    }
    if (adapter.hud.gameState === "gameover") {
      adapter.dispatch("restartButton", "click");
      return;
    }
    const x = point.x / screenWidth * logicalWidth;
    const y = point.y / screenHeight * logicalHeight;
    if (y < logicalHeight * .62) {
      adapter.dispatch("shootButton", "pointerdown");
    } else if (x < logicalWidth * .3) {
      adapter.dispatch(x < logicalWidth * .15 ? "leftButton" : "rightButton", "pointerdown");
    } else {
      adapter.dispatch("shootButton", "pointerdown");
    }
  }

  if (typeof tapApi.onTouchStart === "function") tapApi.onTouchStart(applyTouch);
  if (typeof tapApi.onTouchMove === "function") tapApi.onTouchMove(applyTouch);
  if (typeof tapApi.onTouchEnd === "function") tapApi.onTouchEnd(releaseControls);
  if (typeof tapApi.onTouchCancel === "function") tapApi.onTouchCancel(releaseControls);
  if (typeof tapApi.onHide === "function") tapApi.onHide(() => { releaseControls(); flushStorage(); });
  if (typeof tapApi.onShow === "function") tapApi.onShow(() => releaseControls());

  global.TapAdapter = adapter;
})(globalThis);
