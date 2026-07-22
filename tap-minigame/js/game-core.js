(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const canvas = $("gameCanvas");
  const ctx = canvas.getContext("2d");
  const stage = $("stage");
  const startPanel = $("startPanel");
  const levelPanel = $("levelPanel");
  const gameOverPanel = $("gameOverPanel");
  const armoryPanel = $("armoryPanel");
  const progressTrack = document.querySelector(".progress-track");
  const TAU = Math.PI * 2;
  const keys = { left: false, right: false, shoot: false };

  const palette = {
    ink: "#28251f", paper: "#fff8dc", red: "#d94b3f", orange: "#f2763d",
    yellow: "#f4c84b", blue: "#4098a9", green: "#6da768", purple: "#836797",
  };

  const chapters = [
    {
      id: "chibi", name: "赤壁", boss: "赤焰都督", bossGlyph: "焰", skill: "fireRain",
      bg: "#bd6b3e", field: "#e9b768", dark: "#7b392d", accent: "#f4c84b", mark: "火",
    },
    {
      id: "yunmeng", name: "云梦泽", boss: "泽国妖王", bossGlyph: "泽", skill: "summon",
      bg: "#427f87", field: "#9cc8ae", dark: "#28525b", accent: "#d8efca", mark: "水",
    },
    {
      id: "hulao", name: "虎牢关", boss: "无双战神", bossGlyph: "吕", skill: "charge",
      bg: "#75604c", field: "#c9b27c", dark: "#3d342d", accent: "#d94b3f", mark: "关",
    },
  ];

  chapters.push(
    { id: "changban", name: "长坂坡", boss: "白马将军", bossGlyph: "赵", skill: "charge", bg: "#6c8066", field: "#c7d39d", dark: "#344b3b", accent: "#f1d27a", mark: "坂", enemyPool: ["grunt", "elite", "charger", "archer"] },
    { id: "wuzhang", name: "五丈原", boss: "天火军师", bossGlyph: "诸", skill: "fireRain", bg: "#514b69", field: "#a79abf", dark: "#302b48", accent: "#e5c8f0", mark: "星", enemyPool: ["grunt", "elite", "fireling", "archer"] },
    { id: "luoyang", name: "洛阳夜战", boss: "玄甲魔将", bossGlyph: "甲", skill: "summon", bg: "#493e43", field: "#9c7f76", dark: "#2e272c", accent: "#e5a36f", mark: "夜", enemyPool: ["grunt", "elite", "shield", "swamp"] },
  );
  chapters.forEach((chapter, index) => {
    chapter.enemyPool ||= [
      ["grunt", "elite", "fireling", "shield"],
      ["grunt", "elite", "swamp", "summoned"],
      ["grunt", "elite", "shield", "charger"],
    ][index % 3];
  });

  const weaponBook = [
    { id: "wood", name: "木字弩", glyph: "弩", color: "#9f6d3e", damage: 1, rate: 0.48, shots: 1, spread: 0, element: "wood", note: "稳健单发" },
    { id: "repeat", name: "连字弩", glyph: "连", color: "#4098a9", damage: 1, rate: 0.28, shots: 1, spread: 0, element: "water", note: "快速连射" },
    { id: "fire", name: "火字铳", glyph: "火", color: "#d94b3f", damage: 3, rate: 0.95, shots: 1, spread: 0, element: "fire", burn: 2, note: "灼烧目标" },
    { id: "scatter", name: "散字炮", glyph: "散", color: "#f2763d", damage: 1, rate: 1.15, shots: 3, spread: 0.13, element: "fire", note: "三弹扩散" },
    { id: "thunder", name: "雷字印", glyph: "雷", color: "#836797", damage: 4, rate: 1.35, shots: 1, spread: 0, element: "thunder", chain: true, note: "雷链伤害" },
    { id: "rain", name: "墨字雨", glyph: "墨", color: "#28251f", damage: 1, rate: 0.2, shots: 1, spread: 0, element: "ink", note: "极速墨雨" },
    { id: "frost", name: "冰字针", glyph: "冰", color: "#65aabd", damage: 1, rate: 0.42, shots: 1, spread: 0, element: "frost", slow: 0.78, note: "冰霜减速" },
    { id: "wind", name: "风字扇", glyph: "风", color: "#6da768", damage: 1, rate: 0.62, shots: 2, spread: 0.08, element: "wind", pierce: 1, note: "双风贯穿" },
    { id: "pierce", name: "穿字矛", glyph: "穿", color: "#b28655", damage: 3, rate: 0.88, shots: 1, spread: 0, element: "metal", pierce: 2, note: "贯穿三敌" },
    { id: "burst", name: "星字阵", glyph: "星", color: "#c97784", damage: 1, rate: 1.5, shots: 5, spread: 0.11, element: "star", note: "五星齐射" },
    { id: "spear", name: "破阵长矛", glyph: "矛", color: "#8e7656", damage: 5, rate: 1.25, shots: 1, spread: 0, element: "metal", mode: "spear", pierce: 3, note: "立体长矛贯穿" },
    { id: "mortar", name: "震天投炮", glyph: "炮", color: "#944d38", damage: 7, rate: 1.8, shots: 1, spread: 0, element: "fire", mode: "lob", blast: 85, note: "抛物线范围爆炸" },
    { id: "orbit", name: "护身星环", glyph: "环", color: "#b88bc1", damage: 2, rate: 2.6, shots: 3, spread: 0, element: "star", mode: "orbit", note: "子弹环绕守卫" },
    { id: "lance", name: "龙吟枪", glyph: "枪", color: "#447b75", damage: 4, rate: 0.78, shots: 1, spread: 0, element: "wind", mode: "lance", pierce: 2, note: "旋转枪影突进" },
  ];

  weaponBook.push(
    { id: "mace", name: "狼牙棒", glyph: "棒", color: "#66534b", damage: 8, rate: 1.65, shots: 1, spread: 0, element: "metal", mode: "spear", pierce: 4, quality: "blue", note: "重击破甲，专打精英" },
    { id: "qinggang", name: "青釭刀", glyph: "刀", color: "#4c78a8", damage: 6, rate: 0.72, shots: 2, spread: 0.06, element: "metal", mode: "lance", pierce: 2, quality: "purple", note: "双刃齐出，斩击迅疾" },
    { id: "fangtian", name: "方天画戟", glyph: "戟", color: "#a24d63", damage: 12, rate: 1.9, shots: 1, spread: 0, element: "wind", mode: "spear", pierce: 6, quality: "gold", note: "横扫一线，贯穿重甲" },
    { id: "yanyue", name: "青龙偃月刀", glyph: "偃", color: "#248276", damage: 10, rate: 1.42, shots: 1, spread: 0, element: "thunder", mode: "lance", pierce: 3, chain: true, quality: "gold", note: "青龙回斩，雷电追击" },
    { id: "shuangjian", name: "双股剑", glyph: "剑", color: "#b9c7d9", damage: 9, rate: 1.1, shots: 1, spread: 0, element: "metal", mode: "spear", pierce: 3, quality: "green", note: "双剑连斩，近身迅击" },
    { id: "snakeSpear", name: "丈八蛇矛", glyph: "矛", color: "#6f4d3c", damage: 14, rate: 1.7, shots: 1, spread: 0, element: "wind", mode: "spear", pierce: 5, quality: "red", note: "长矛突刺，横扫前方" },
    { id: "featherFan", name: "羽扇", glyph: "扇", color: "#e8e1c4", damage: 7, rate: 1.25, shots: 1, spread: 0, element: "fire", mode: "lance", burn: 4, quality: "gold", note: "风火借势，灼烧敌阵" },
    { id: "goldSpear", name: "虎头湛金枪", glyph: "枪", color: "#c89b45", damage: 16, rate: 1.55, shots: 1, spread: 0, element: "metal", mode: "spear", pierce: 6, quality: "red", note: "枪锋破阵，专克重甲" },
    { id: "longKnife", name: "长刀", glyph: "刀", color: "#8b8173", damage: 5, rate: 1.2, shots: 1, spread: 0, element: "metal", mode: "spear", quality: "white", generalOnly: true, repeatable: true, note: "常见武将兵器，可重复获得" },
    { id: "longBow", name: "长弓", glyph: "弓", color: "#8b6a45", damage: 6, rate: 1.45, shots: 1, spread: 0, element: "wood", mode: "lance", quality: "green", generalOnly: true, repeatable: true, note: "远近皆宜，可重复获得" },
    { id: "ironBow", name: "铁弓", glyph: "铁", color: "#65727b", damage: 8, rate: 1.65, shots: 1, spread: 0, element: "metal", mode: "lance", quality: "blue", generalOnly: true, repeatable: true, note: "厚重强弓，可重复获得" },
  );

  weaponBook.push(
    { id: "boomerang", name: "回旋刃", glyph: "◆", color: "#d08b4f", damage: 5, rate: 0.86, shots: 1, spread: 0, element: "wind", mode: "lance", pierce: 2, quality: "green", note: "飞出后回旋，贯穿前方敌群" },
    { id: "warDrum", name: "战鼓震波", glyph: "鼓", color: "#b95743", damage: 8, rate: 1.75, shots: 1, spread: 0, element: "thunder", mode: "drum", blast: 105, quality: "blue", note: "鼓面滚动前进，命中时扩散三圈震波" },
    { id: "meteorHammer", name: "陨星锤", glyph: "锤", color: "#765f78", damage: 15, rate: 2.1, shots: 1, spread: 0, element: "fire", mode: "lob", blast: 125, burn: 3, quality: "gold", note: "沉重投掷，砸出陨石火花" },
    { id: "chainWhip", name: "锁链鞭", glyph: "链", color: "#527d7c", damage: 7, rate: 1.05, shots: 1, spread: 0, element: "metal", mode: "lance", pierce: 4, quality: "blue", note: "长链横扫，命中多个目标" },
    { id: "jadeSeal", name: "镇妖玉印", glyph: "印", color: "#4e8d82", damage: 11, rate: 1.7, shots: 1, spread: 0, element: "frost", mode: "orbit", quality: "gold", note: "玉印环绕守护，并向外震击" },
    { id: "fireWheel", name: "火轮", glyph: "轮", color: "#df713d", damage: 9, rate: 1.28, shots: 2, spread: 0.12, element: "fire", mode: "orbit", burn: 5, quality: "red", note: "双轮旋转，附带持续灼烧" },
  );

  const chapterRewardIds = ["boomerang", "warDrum", "meteorHammer", "chainWhip", "jadeSeal", "fireWheel"];
  chapters.forEach((item, index) => { item.rewardWeaponId = chapterRewardIds[index]; });

  const qualityBook = {
    white: { label: "白", color: "#d9d2bd", multiplier: 1 }, green: { label: "绿", color: "#6da768", multiplier: 1.08 }, blue: { label: "蓝", color: "#5797c9", multiplier: 1.18 }, purple: { label: "紫", color: "#9a6fc2", multiplier: 1.32 }, gold: { label: "金", color: "#dcae3f", multiplier: 1.5 },
  };
  qualityBook.white.label = "灰"; qualityBook.white.color = "#8a8176";
  qualityBook.red = { label: "红", color: "#d04444", multiplier: 1.72 };
  delete qualityBook.purple;

  const generalBook = [
    { id: "zhaoyun", name: "赵云", glyph: "赵", weaponId: "qinggang", note: "青釭刀专武：伤害 +45%，攻击间隔 -18%" },
    { id: "guanyu", name: "关羽", glyph: "关", weaponId: "yanyue", note: "青龙偃月刀专武：伤害 +50%，贯穿 +2" },
    { id: "lvbu", name: "吕布", glyph: "吕", weaponId: "fangtian", note: "方天画戟专武：伤害 +55%，暴击 +15%" },
    { id: "zhangfei", name: "张飞", glyph: "张", weaponId: "mace", note: "狼牙棒专武：伤害 +38%，精英额外受击" },
    { id: "liubei", name: "刘备", glyph: "刘", weaponId: "shuangjian", note: "双股剑专武：连续斩击，近战伤害 +42%" },
    { id: "zhangfeiSpear", name: "张飞·蛇矛", glyph: "张", weaponId: "snakeSpear", note: "丈八蛇矛专武：突刺伤害 +58%，击退敌人" },
    { id: "zhugeliang", name: "诸葛亮", glyph: "诸", weaponId: "featherFan", note: "羽扇专武：火焰斩击，灼烧时间 +3 秒" },
    { id: "huoQubing", name: "霍去病", glyph: "霍", weaponId: "goldSpear", note: "虎头湛金枪专武：对精英和 Boss 伤害 +65%" },
  ];

  const starterWeaponIds = ["wood", "repeat", "fire", "frost"];
  const generalWeaponIds = new Set(generalBook.map((general) => general.weaponId));
  const isGeneralWeapon = (weapon) => Boolean(weapon.generalOnly || generalWeaponIds.has(weapon.id));

  const save = loadSave();
  let level = save.level;
  let selectedChapterIndex = clamp(Number(save.selectedChapterIndex) || 0, 0, chapters.length - 1);
  let unlockedChapters = Array.isArray(save.unlockedChapters) && save.unlockedChapters.length ? save.unlockedChapters : [0];
  let diamonds = save.diamonds;
  let sealedChests = save.sealedChests;
  let weaponState = save.weapons;
  let equippedId = save.equipped;
  let loadout = save.loadout;
  let unlockedGenerals = Array.isArray(save.unlockedGenerals) && save.unlockedGenerals.length ? save.unlockedGenerals : ["zhaoyun"];
  let activeGenerals = [Array.isArray(save.generals) && save.generals[0] && unlockedGenerals.includes(save.generals[0]) ? save.generals[0] : unlockedGenerals[0]];
  let generalEquipment = { ...(save.generalEquipment || {}) };
  generalBook.forEach((general) => { generalEquipment[general.id] ||= general.weaponId; });
  const occupiedUniqueWeapons = new Set();
  generalBook.forEach((general) => {
    const weaponId = generalEquipment[general.id];
    const weapon = weaponBook.find((item) => item.id === weaponId);
    if (!weapon || !weaponState[weaponId]?.owned) generalEquipment[general.id] = "wood";
    else if (!weapon.repeatable && occupiedUniqueWeapons.has(weaponId)) generalEquipment[general.id] = "wood";
    else if (!weapon.repeatable) occupiedUniqueWeapons.add(weaponId);
  });
  let daily = normalizeDaily(save.daily);
  let activeSlot = Math.max(0, loadout.indexOf(equippedId));
  let selectedWeaponId = loadout[0] || "wood";
  let health = 4;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let lastTime = 0;
  let gameState = "menu";
  let stateBeforeArmory = "menu";
  let totalWaves = 4;
  let currentWave = 0;
  let totalEnemies = 0;
  let defeatedEnemies = 0;
  let bossDefeated = false;
  let spawnQueue = [];
  let spawnTimer = 0;
  let waveTransition = false;
  let waveDelay = 0;
  let chestActive = false;
  let chestTimer = 120;
  let chestRespawnTimer = 0;
  let chestCycle = 0;
  let timedKills = 0;
  let shake = 0;
  let flash = 0;
  let soundEnabled = true;
  let audioContext = null;
  let toastTimer = null;
  let boss = null;
  let weaponCooldowns = {};
  let currentLootOptions = [];
  let dailyRefreshTimer = 0;
  let dailySaveTimer = 0;

  const player = { x: 0, y: 0, w: 56, h: 56, speed: 390, invincible: 0 };
  const bullets = [];
  const enemies = [];
  const battleChests = [];
  const drops = [];
  const generalActors = [];
  const particles = [];
  const floaters = [];
  const hazards = [];
  const lightningArcs = [];

  weaponBook.forEach((weapon) => {
    if (weapon.quality === "purple") weapon.quality = "red";
    weapon.quality ||= weapon.id === "wood" ? "white" : weapon.id.length % 4 === 0 ? "green" : "white";
    weaponState[weapon.id] ||= { owned: starterWeaponIds.includes(weapon.id), level: 1, fragments: 0 };
    weaponState[weapon.id].level = clamp(Number(weaponState[weapon.id].level) || 1, 1, 10);
    weaponState[weapon.id].fragments ||= 0;
    weaponState[weapon.id].copies ||= 0;
    weaponState[weapon.id].affixes = { rate: 0, damage: 0, size: 0, pierce: 0, extraShots: 0, speed: 0, crit: 0, burn: 0, blast: 0, chain: 0, execute: 0, focus: 0, momentum: 0, ward: 0, ...(weaponState[weapon.id].affixes || {}) };
  });

  function defaultSave() {
    const weapons = {};
    weaponBook.forEach((weapon) => weapons[weapon.id] = { owned: starterWeaponIds.includes(weapon.id), level: 1, fragments: 0, affixes: { rate: 0, damage: 0, size: 0, pierce: 0, extraShots: 0, speed: 0, crit: 0, burn: 0, blast: 0, chain: 0, execute: 0, focus: 0, momentum: 0, ward: 0 } });
    return { level: 1, selectedChapterIndex: 0, unlockedChapters: [0], diamonds: 4, sealedChests: 0, equipped: "wood", loadout: [starterWeaponIds[0]], generals: ["zhaoyun"], unlockedGenerals: ["zhaoyun"], daily: null, weapons };
  }

  function loadSave() {
    const fallback = defaultSave();
    try {
      const stored = JSON.parse(localStorage.getItem("wordGuardSaveV4") || "null");
      if (!stored) return fallback;
      return {
        ...fallback, ...stored,
        loadout: Array.isArray(stored.loadout) && stored.loadout.length ? stored.loadout.slice(0, 4).filter((id) => !isGeneralWeapon(weaponBook.find((weapon) => weapon.id === id))) : starterWeaponIds.slice(),
        generals: Array.isArray(stored.generals) ? stored.generals.slice(0, 1) : ["zhaoyun"],
        unlockedGenerals: Array.isArray(stored.unlockedGenerals) && stored.unlockedGenerals.length ? stored.unlockedGenerals : ["zhaoyun"],
        weapons: { ...fallback.weapons, ...(stored.weapons || {}) },
      };
    } catch {
      return fallback;
    }
  }

  function persist() {
    try {
    localStorage.setItem("wordGuardSaveV4", JSON.stringify({ level, selectedChapterIndex, unlockedChapters, diamonds, sealedChests, equipped: equippedId, loadout, generals: activeGenerals, unlockedGenerals, generalEquipment, daily, weapons: weaponState }));
    } catch {}
  }

  function todayKey() { return new Date().toISOString().slice(0, 10); }
  function normalizeDaily(stored) {
    const base = { date: todayKey(), streak: 0, signInDay: 0, checkedIn: false, onlineSeconds: 0, onlineClaimed: false, kills: 0, chests: 0, chapters: 0, claimedTasks: [] };
    if (!stored || stored.date !== base.date) return base;
    return { ...base, ...stored, claimedTasks: Array.isArray(stored.claimedTasks) ? stored.claimedTasks : [] };
  }

  const signInRewards = [
    { kind: "diamonds", amount: 2, label: "+2钻石" },
    { kind: "fragments", amount: 3, label: "+3武器碎片" },
    { kind: "weapon", weaponId: "boomerang", label: "回旋刃" },
    { kind: "diamonds", amount: 4, label: "+4钻石" },
    { kind: "weapon", weaponId: "chainWhip", label: "锁链鞭" },
    { kind: "fragments", amount: 6, label: "+6武器碎片" },
    { kind: "weapon", weaponId: "meteorHammer", label: "陨星锤" },
  ];

  function renderDaily() {
    const panel = $("dailyPanel");
    if (!panel) return;
    const minutes = Math.floor(daily.onlineSeconds / 60);
    const signInReward = signInRewards[daily.signInDay % signInRewards.length];
    const signInDayText = `第${daily.signInDay + 1}天 / 7天 · ${signInReward.label}`;
    $("checkinStreak").textContent = `连续签到 ${daily.streak} 天 · ${signInDayText}`;
    $("checkinButton").textContent = daily.checkedIn ? "今日已签到" : `领取今日签到 · ${signInReward.label}`;
    $("checkinButton").disabled = daily.checkedIn;
    $("checkinStreak").textContent = `连续签到 ${daily.streak} 天`;
    $("checkinButton").textContent = daily.checkedIn ? "今日已签到" : "领取今日签到 · +2钻石";
    $("checkinButton").disabled = daily.checkedIn;
    $("onlineTimeText").textContent = `今日在线 ${String(minutes).padStart(2, "0")}:${String(Math.floor(daily.onlineSeconds % 60)).padStart(2, "0")}`;
    $("onlineProgressFill").style.width = `${Math.min(100, daily.onlineSeconds / 300 * 100)}%`;
    $("checkinStreak").textContent = `连续签到 ${daily.streak} 天 · ${signInDayText}`;
    $("checkinButton").textContent = daily.checkedIn ? "今日已签到" : `领取今日签到 · ${signInReward.label}`;
    $("checkinButton").disabled = daily.checkedIn;
    $("onlineRewardButton").disabled = daily.onlineSeconds < 300 || daily.onlineClaimed;
    $("onlineRewardButton").textContent = daily.onlineClaimed ? "时长奖励已领取" : daily.onlineSeconds < 300 ? "再在线几分钟" : "领取 +3钻石";
    const tasks = [
      ["kills", "击败 20 名敌人", daily.kills, 20, "+2钻石"],
      ["chests", "击破 2 个宝箱", daily.chests, 2, "+1武器碎片"],
      ["chapters", "通关 1 个章节", daily.chapters, 1, "+4钻石"],
    ];
    $("dailyTaskList").innerHTML = tasks.map(([id, label, value, target, reward]) => {
      const done = value >= target, claimed = daily.claimedTasks.includes(id);
      return `<div class="daily-task"><div><b>${label}</b><small>${Math.min(value, target)}/${target} · ${reward}</small></div><span class="task-bar"><i style="width:${Math.min(100, value / target * 100)}%"></i></span><button data-task="${id}" type="button" ${!done || claimed ? "disabled" : ""}>${claimed ? "已领取" : done ? "领取" : "进行中"}</button></div>`;
    }).join("");
    document.querySelectorAll("[data-task]").forEach((button) => button.addEventListener("click", () => claimDailyTask(button.dataset.task)));
  }

  function claimDailyTask(id) {
    if (daily.claimedTasks.includes(id)) return;
    const targets = { kills: 20, chests: 2, chapters: 1 };
    if ((daily[id] || 0) < targets[id]) return;
    daily.claimedTasks.push(id);
    if (id === "chests") {
      const owned = weaponBook.find((weapon) => weaponState[weapon.id]?.owned);
      if (owned) weaponState[owned.id].fragments += 1;
    } else diamonds += id === "chapters" ? 4 : 2;
    persist(); renderDaily(); updateHud(); showToast("每日任务奖励已领取");
  }

  function chapter() {
    return chapters[selectedChapterIndex % chapters.length];
  }

  function currentWeapon() {
    return weaponBook.find((weapon) => weapon.id === equippedId) || weaponBook[0];
  }

  function weaponLevel(weapon) {
    return weaponState[weapon.id]?.level || 1;
  }

  function fragmentsNeeded(weapon) {
    return 5 + (weaponLevel(weapon) - 1) * 4;
  }

  function effectiveDamage(weapon) {
    const state = weaponState[weapon.id];
    const quality = qualityBook[weapon.quality] || qualityBook.white;
    const general = generalBook.find((item) => activeGenerals.includes(item.id) && item.weaponId === weapon.id);
    const generalBonus = general ? (weapon.id === "fangtian" ? 1.55 : weapon.id === "yanyue" ? 1.5 : weapon.id === "qinggang" ? 1.45 : 1.38) : (activeGenerals.length ? 1.06 : 1);
    return Math.round((weapon.damage + Math.floor((weaponLevel(weapon) - 1) / 2)) * quality.multiplier * generalBonus * (1 + (state.affixes?.damage || 0) + (state.affixes?.focus || 0)) * 10) / 10;
  }

  function effectiveRate(weapon) {
    const state = weaponState[weapon.id];
    const general = generalBook.find((item) => activeGenerals.includes(item.id) && item.weaponId === weapon.id);
    const generalRate = general?.weaponId === "qinggang" ? .18 : 0;
    return Math.max(0.12, weapon.rate * (1 - (weaponLevel(weapon) - 1) * 0.025 - (state.affixes?.rate || 0) - (state.affixes?.momentum || 0) - generalRate));
  }

  function traitForLevel(weapon, levelValue) {
    const common = ["基础形态", "伤害强化", "弹体扩大", "元素附着", "额外贯穿", "射速精通", "范围强化", "暴击印记", "终式蓄能", "奥义解放"];
    const specials = {
      lob: ["抛射轨迹", "落点震荡", "炮弹增重", "火场残留", "爆炸扩张", "装填优化", "二次冲击", "破甲弹头", "天降齐射", "陨星炮击"],
      orbit: ["三星环绕", "环体增伤", "轨道扩大", "星辉护体", "环数增幅", "旋转加速", "回旋追击", "碰撞回弹", "双层星环", "万象周天"],
      spear: ["长矛实体", "锋刃强化", "矛身加长", "破甲", "连续贯穿", "投掷加速", "回旋伤害", "弱点洞穿", "分裂矛影", "破阵无双"],
      lance: ["枪影突进", "枪尖强化", "旋转枪花", "风压", "贯穿强化", "突进加速", "龙卷尾迹", "回枪追击", "双龙出海", "龙吟九霄"],
    };
    return (specials[weapon.mode] || common)[levelValue - 1];
  }

  function chineseRank(value) {
    return ["零", "壹", "贰", "叁", "肆", "伍", "陆", "柒", "捌", "玖", "拾"][Math.min(value, 10)] || `${value}`;
  }

  function resize() {
    const rect = stage.getBoundingClientRect();
    width = Math.max(320, rect.width);
    height = Math.max(400, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    player.y = height - (matchMedia("(max-width:760px)").matches ? 112 : 74);
    player.x = clamp(player.x || width / 2, 38, width - 38);
  }

  function random(min, max) { return min + Math.random() * (max - min); }
  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function formatTime(seconds) {
    const safe = Math.max(0, Math.ceil(seconds));
    return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
  }
  function overlaps(a, b) {
    return a.x - a.w / 2 < b.x + b.w / 2 && a.x + a.w / 2 > b.x - b.w / 2 &&
      a.y - a.h / 2 < b.y + b.h / 2 && a.y + a.h / 2 > b.y - b.h / 2;
  }
  function roundedRect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); }

  function showToast(message) {
    $("toast").textContent = message;
    $("toast").classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $("toast").classList.remove("show"), 1800);
  }

  function sound(type) {
    if (!soundEnabled) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const now = audioContext.currentTime;
      const setting = {
        shoot: [270, 0.04, "square", 0.02], hit: [120, 0.06, "sawtooth", 0.03],
        coin: [720, 0.12, "sine", 0.05], hurt: [75, 0.18, "square", 0.06],
        clear: [520, 0.32, "triangle", 0.07], boss: [95, 0.45, "sawtooth", 0.08],
      }[type];
      if (!setting) return;
      oscillator.connect(gain); gain.connect(audioContext.destination);
      oscillator.type = setting[2];
      oscillator.frequency.setValueAtTime(setting[0], now);
      oscillator.frequency.exponentialRampToValueAtTime(setting[0] * 1.65, now + setting[1]);
      gain.gain.setValueAtTime(setting[3], now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + setting[1]);
      oscillator.start(now); oscillator.stop(now + setting[1]);
    } catch {}
  }

  function updateHud() {
    const normalTotal = Math.max(1, totalEnemies - 1);
    let progress = totalEnemies ? Math.min(85, defeatedEnemies / normalTotal * 85) : 0;
    if (boss) progress += (1 - clamp(boss.hp / boss.maxHp, 0, 1)) * 15;
    else if (bossDefeated && !enemies.length && !spawnQueue.length && !waveTransition) progress = 100;
    else if (totalEnemies > 0 && defeatedEnemies >= totalEnemies) progress = 100;
    progress = Math.min(100, Math.round(progress));
    $("progressFill").style.width = `${progress}%`;
    $("progressText").textContent = `${progress}%`;
    progressTrack.setAttribute("aria-valuenow", String(progress));
    $("levelValue").textContent = String(selectedChapterIndex + 1).padStart(2, "0");
    $("healthValue").textContent = health;
    $("diamondValue").textContent = diamonds;
    $("chestValue").textContent = battleChests.length;
    $("waveValue").textContent = currentWave;
    $("waveTotalValue").textContent = totalWaves;
    $("chapterName").textContent = chapter().name;
    const weapon = currentWeapon();
    $("equippedWeaponGlyph").textContent = weapon.glyph;
    $("equippedWeaponGlyph").style.background = weapon.color;
    $("equippedWeaponName").textContent = loadout.length > 1 ? `${loadout.length} 武器编队` : weapon.name;
    $("equippedWeaponLevel").textContent = `伤害 ${effectiveDamage(weapon)} · ${effectiveRate(weapon).toFixed(2)}秒`;
    if (chestActive) {
      $("chestTimerLabel").textContent = `限时击破 ${timedKills}`;
      $("chestTimerValue").textContent = formatTime(chestTimer);
      document.querySelector(".chest-timer").classList.remove("waiting");
    } else {
      $("chestTimerLabel").textContent = "宝箱重现";
      $("chestTimerValue").textContent = formatTime(chestRespawnTimer);
      document.querySelector(".chest-timer").classList.add("waiting");
    }
    if (boss) {
      $("bossBar").hidden = false;
      $("bossName").textContent = chapter().boss;
      const ratio = clamp(boss.hp / boss.maxHp, 0, 1);
      $("bossHpFill").style.width = `${ratio * 100}%`;
      $("bossHpText").textContent = `${Math.ceil(ratio * 100)}%`;
    } else {
      $("bossBar").hidden = true;
    }
    $("bossBar").hidden = true;
    if (globalThis.TapAdapter) {
      globalThis.TapAdapter.setHud({
        progress,
        health,
        diamonds,
        wave: currentWave,
        totalWaves,
        chapter: chapter().name,
        gameState,
        weaponNames: loadout.map((id) => weaponBook.find((item) => item.id === id)?.name).filter(Boolean),
        chestCount: battleChests.length,
      });
    }
    renderWeaponSlots();
  }

  function startGame() {
    health = 4; gameState = "playing"; setupChapter();
  }

  function openStartArmory() {
    switchArmoryPage("weapons");
    loadout = [starterWeaponIds[0]];
    equippedId = loadout[0];
    unlockedGenerals = ["zhaoyun", ...unlockedGenerals.filter((id) => id !== "zhaoyun")];
    activeGenerals = ["zhaoyun"];
    startPanel.hidden = true; levelPanel.hidden = true; gameOverPanel.hidden = true;
    stateBeforeArmory = "start"; gameState = "armoryStart"; armoryPanel.hidden = false;
    $("enterBattleButton").textContent = "确认编队，进入战场 →";
    renderWeapons(); updateHud();
  }

  function setupChapter() {
    bullets.length = 0; enemies.length = 0; battleChests.length = 0; drops.length = 0; particles.length = 0;
    floaters.length = 0; hazards.length = 0; lightningArcs.length = 0; spawnQueue = [];
    boss = null; bossDefeated = false; defeatedEnemies = 0; currentWave = 0; totalWaves = 4;
    loadout = loadout.filter((id) => weaponBook.some((weapon) => weapon.id === id) && !isGeneralWeapon(weaponBook.find((weapon) => weapon.id === id))).slice(0, 4);
    if (!loadout.length) loadout = [starterWeaponIds[0]];
    equippedId = loadout[0];
    activeGenerals = [activeGenerals[0] || unlockedGenerals[0] || "zhaoyun"];
    generalActors.length = 0;
    activeGenerals.forEach((id, index) => generalActors.push({ id, x: width / 2 + (index - .5) * 80, y: player.y - 76, cooldown: 1.2 + index * .4, hit: 0, swing: 0 }));
    const counts = Array.from({ length: totalWaves }, (_, index) => waveEnemyCount(index + 1));
    totalEnemies = counts.reduce((sum, count) => sum + count, 0) + 1;
    spawnTimer = 0; waveDelay = 0.75; waveTransition = true;
    chestActive = false; chestTimer = 120; chestRespawnTimer = 0; chestCycle = 0; timedKills = 0;
    weaponCooldowns = {}; loadout.forEach((id, index) => weaponCooldowns[`${id}-${index}`] = index * 0.11);
    player.x = width / 2; player.invincible = 0;
    updateHud();
    showToast(`第 ${level} 章 · ${chapter().name} · ${chapter().boss} 镇守`);
  }

  function waveEnemyCount(wave) {
    const base = [20, 27, 35, 30][wave - 1] || 26;
    return base + level * (wave === 3 ? 4 : 3) + Math.floor(level / 2);
  }

  function startWave() {
    currentWave += 1;
    waveTransition = false;
    const enemyCount = waveEnemyCount(currentWave);
    const toughChance = Math.min(0.3 + currentWave * 0.07 + level * 0.03, 0.76);
    for (let i = 0; i < enemyCount; i++) {
      const pool = chapter().enemyPool || ["grunt", "elite"];
      const pickedType = Math.random() < toughChance ? "elite" : pool[Math.floor(Math.random() * pool.length)];
      spawnQueue.push({
        type: pickedType,
        delay: random(0.12, Math.max(0.19, 0.31 - level * 0.008)),
      });
    }
    if (currentWave === totalWaves) spawnQueue.push({ type: "chapterBoss", delay: 1.2 });
    spawnTimer = 0.1;
    if (!battleChests.length) spawnWaveChests();
    updateHud();
    showToast(currentWave === totalWaves ? `终局波次 · ${chapter().boss} 即将登场` : `第 ${currentWave}/${totalWaves} 波 · 敌军密集来袭`);
  }

  function spawnWaveChests() {
    battleChests.length = 0; chestActive = true; chestTimer = 120; chestCycle += 1;
    const count = Math.min(5 + Math.floor(currentWave / 2) + Math.floor(level / 3), 6);
    const columnX = 72;
    const rows = count;
    const startY = random(92, 112);
    const campSafeY = Math.max(178, player.y - 120);
    const rowGap = Math.max(18, Math.min(54, (campSafeY - startY) / Math.max(1, rows - 1)));
    const leggedIndex = chestCycle > 1 ? Math.floor(Math.random() * count) : -1;
    const leggedWeapon = leggedIndex >= 0 ? chooseLeggedRewardWeapon() : null;
    for (let i = 0; i < count; i++) {
      const hp = 85 + level * 18 + currentWave * 14 + chestCycle * 10;
      battleChests.push({
        x: columnX, y: startY + i * rowGap,
        w: 88, h: 72, hp, maxHp: hp, hit: 0, legged: i === leggedIndex, speed: i === leggedIndex ? 28 + level * 2 : 0,
        rewardWeaponId: i === leggedIndex ? leggedWeapon?.id : null,
      });
    }
  }

  function chooseLeggedRewardWeapon() {
    const candidates = weaponBook.filter((weapon) => !isGeneralWeapon(weapon) && !weaponState[weapon.id]?.owned);
    if (candidates.length) return candidates[Math.floor(Math.random() * candidates.length)];
    return weaponBook.find((weapon) => !isGeneralWeapon(weapon) && weaponState[weapon.id]?.owned) || weaponBook[0];
  }

  function spawnEnemy() {
    const spec = spawnQueue.shift();
    if (!spec) return;
    if (spec.type === "chapterBoss") {
      const hp = (320 + level * 110 + level * level * 12) * 5;
      const bossY = clamp(height * .3, 190, 240);
      boss = {
        x: width / 2, y: bossY, w: 104, h: 104, hp, maxHp: hp, type: "chapterBoss",
        speed: 28 + level * 1.5, sway: 0, hit: 0, skillTimer: Math.max(1.45, 2.5 - level * .08), skillPhase: 0, charge: 0, homeY: bossY,
      };
      enemies.push(boss);
      sound("boss");
      showToast(`${chapter().boss}：此路不通！`);
    } else {
      const elite = spec.type === "elite";
      const hpScale = { shield: 1.8, swamp: 1.35, charger: 1.2, archer: .9, fireling: 1.1 }[spec.type] || 1;
      const hp = Math.ceil((elite ? 11 + level * 1.35 : 4 + Math.floor(level * .9)) * hpScale * 5);
      enemies.push({
        x: random(34, width - 34), y: -38, w: elite ? 52 : 40, h: elite ? 52 : 40,
        hp, maxHp: hp, speed: ((spec.type === "charger" ? 58 : spec.type === "swamp" ? 25 : elite ? 31 : 42) + level * 1.5), type: spec.type,
        glyph: { shield: "盾", swamp: "泽", charger: "骑", archer: "弓", fireling: "火" }[spec.type] || (elite ? "将" : "怪"),
        sway: random(0, TAU), swayAmount: random(6, 22), hit: 0, burn: 0, burnTick: 0,
      });
    }
    spawnTimer = spec.delay;
  }

  function fireReadyWeapons() {
    if (gameState !== "playing") return;
    const equipped = loadout.slice(0, 4).map((id) => weaponBook.find((w) => w.id === id)).filter((weapon) => weapon && !isGeneralWeapon(weapon));
    equipped.forEach((weapon, slot) => {
      const key = `${weapon.id}-${slot}`;
      if ((weaponCooldowns[key] || 0) > 0) return;
      const centerOffset = (slot - (equipped.length - 1) / 2) * 24;
      const levelValue = weaponLevel(weapon);
      const affixes = weaponState[weapon.id].affixes;
      const shotCount = weapon.shots + (levelValue >= 9 && weapon.shots < 3 ? 1 : 0) + (affixes.extraShots || 0);
      for (let shot = 0; shot < shotCount; shot++) {
        const shotOffset = (shot - (shotCount - 1) / 2) * 16;
        bullets.push({
          x: player.x + centerOffset + shotOffset, y: player.y - 39, w: 34, h: 36,
          speed: (500 + weaponLevel(weapon) * 9) * (1 + (affixes.speed || 0)),
          angle: shotCount > 1 ? (shot - (shotCount - 1) / 2) * (weapon.spread || 0.08) : 0,
          damage: effectiveDamage(weapon), color: weapon.color, element: weapon.element, glyph: weapon.glyph,
          slow: weapon.slow || 0, pierce: (weapon.pierce || 0) + (levelValue >= 5 ? 1 : 0) + (affixes.pierce || 0), chain: weapon.chain || affixes.chain,
          burn: (weapon.burn || 0) + (affixes.burn || 0), crit: affixes.crit || 0, execute: affixes.execute || 0, trail: 0, mode: weapon.mode || "glyph",
          size: 17 + (levelValue >= 3 ? 3 : 0) + (affixes.size || 0), life: weapon.mode === "orbit" ? 5.5 : 8,
          orbitAngle: shot / shotCount * TAU, orbitRadius: 62 + shot * 12,
          z: weapon.mode === "lob" ? 0 : 1, vz: weapon.mode === "lob" ? 460 : 0,
          blast: (weapon.blast || 0) + (affixes.blast || 0), spin: random(0, TAU), weaponId: weapon.id,
        });
      }
      weaponCooldowns[key] = effectiveRate(weapon);
      burst(player.x + centerOffset, player.y - 38, weapon.color, 3, 65);
      sound("shoot");
    });
  }

  function chainLightning(from, sourceEnemy, jumps = 1) {
    let current = from;
    const visited = new Set([sourceEnemy]);
    for (let jump = 0; jump < jumps; jump++) {
      const target = enemies.filter((enemy) => !visited.has(enemy) && enemy.hp > 0)
        .sort((a, b) => Math.hypot(a.x - current.x, a.y - current.y) - Math.hypot(b.x - current.x, b.y - current.y))[0];
      if (!target || Math.hypot(target.x - current.x, target.y - current.y) > 180) break;
      target.hp -= 2; target.hit = 0.12;
      lightningArcs.push({ x1: current.x, y1: current.y, x2: target.x, y2: target.y, life: 0.15 });
      visited.add(target); current = target;
    }
  }

  function damageEnemy(enemy, bullet) {
    const critical = bullet.crit && Math.random() < bullet.crit;
    const execute = bullet.execute && enemy.hp / enemy.maxHp <= .25 ? 1 + bullet.execute : 1;
    enemy.hp -= bullet.damage * (critical ? 1.75 : 1) * execute;
    if (critical) floaters.push({ x: enemy.x, y: enemy.y - 18, text: "暴击", life: .65, color: palette.yellow });
    enemy.hit = 0.12;
    if (bullet.slow && enemy.type !== "chapterBoss") enemy.speed *= bullet.slow;
    if (bullet.burn) { enemy.burn = Math.max(enemy.burn || 0, 2.6); enemy.burnTick = 0.35; }
    if (bullet.chain) chainLightning(enemy, enemy, Number(bullet.chain) || 1);
    burst(enemy.x, enemy.y, bullet.color, bullet.element === "thunder" ? 12 : 7, 120);
    sound("hit");
    if (enemy.hp <= 0) {
      if (enemy.type !== "summoned") defeatedEnemies += 1;
      if (enemy.type !== "summoned") daily.kills += 1;
      if (chestActive) timedKills += 1;
      burst(enemy.x, enemy.y, enemy.type === "chapterBoss" ? palette.yellow : palette.orange, enemy.type === "chapterBoss" ? 70 : 16, enemy.type === "chapterBoss" ? 360 : 180);
      floaters.push({ x: enemy.x, y: enemy.y, text: enemy.type === "chapterBoss" ? "首领击破" : "破", life: 1, color: palette.yellow });
      if (enemy.type === "chapterBoss") bossDefeated = true;
      if (enemy === boss) boss = null;
      updateHud();
      return true;
    }
    updateHud();
    return false;
  }

  function spawnWeaponDrop(x, y) {
    const locked = weaponBook.filter((weapon) => !weaponState[weapon.id].owned && weapon.id !== "wood");
    const weapon = locked.length ? locked[Math.floor(Math.random() * locked.length)] : weaponBook[Math.floor(Math.random() * weaponBook.length)];
    drops.push({ x, y, w: 32, h: 32, vy: 18, life: 14, weaponId: weapon.id, bob: random(0, TAU) });
    floaters.push({ x, y: y - 24, text: "武器掉落", life: .8, color: qualityBook[weapon.quality]?.color || palette.yellow });
  }

  function collectDrop(drop) {
    const weapon = weaponBook.find((item) => item.id === drop.weaponId);
    if (!weapon) return;
    const state = weaponState[weapon.id];
    if (!state.owned) {
      state.owned = true;
      let emptySlot = -1;
      for (let i = 0; i < 4; i++) if (!loadout[i]) { emptySlot = i; break; }
      if (emptySlot >= 0) loadout[emptySlot] = weapon.id;
      selectedWeaponId = weapon.id;
      showToast(`拾取${qualityBook[weapon.quality]?.label || "白"}品武器：${weapon.name}`);
    } else {
      state.fragments += 2;
      showToast(`${weapon.name} 已拥有，转化为武器碎片 ×2`);
    }
    burst(drop.x, drop.y, qualityBook[weapon.quality]?.color || palette.yellow, 18, 160);
    persist(); renderWeapons(); updateHud(); sound("coin");
  }

  function chooseChestWeapon(candidates) {
    const regular = candidates.filter((weapon) => !generalWeaponIds.has(weapon.id) && !weapon.generalOnly);
    const special = candidates.filter((weapon) => generalWeaponIds.has(weapon.id) && !weapon.generalOnly);
    if (special.length && (!regular.length || Math.random() < .12)) return special[Math.floor(Math.random() * special.length)];
    return (regular.length ? regular : candidates)[Math.floor(Math.random() * (regular.length ? regular.length : candidates.length))];
  }

  function damageChest(chest, bullet) {
    chest.hp -= bullet.damage; chest.hit = 0.12;
    burst(chest.x, chest.y, bullet.color, 5, 90);
    if (chest.hp > 0) return false;
    const lockedGenerals = generalBook.filter((general) => !unlockedGenerals.includes(general.id));
    const locked = weaponBook.filter((weapon) => !weaponState[weapon.id].owned || (isGeneralWeapon(weapon) && weapon.repeatable));
    daily.chests += 1;
    const equippedCount = loadout.filter(Boolean).length;
    const leggedReward = chest.legged && chest.rewardWeaponId ? weaponBook.find((weapon) => weapon.id === chest.rewardWeaponId) : null;
    if (leggedReward) {
      grantNewWeapon(leggedReward, chest);
      if (loadout.indexOf(leggedReward.id) > 0) {
        const rewardIndex = loadout.indexOf(leggedReward.id);
        [loadout[0], loadout[rewardIndex]] = [loadout[rewardIndex], loadout[0]];
        equippedId = loadout[0];
      }
      showToast(`长腿宝箱已击破，获得并装备：${leggedReward.name}`);
    } else if (lockedGenerals.length && Math.random() < .24) {
      grantGeneral(lockedGenerals[Math.floor(Math.random() * lockedGenerals.length)], chest);
    } else if (locked.length && (equippedCount < 4 || Math.random() < .3)) {
      grantNewWeapon(chooseChestWeapon(locked), chest);
    } else showBattleLootChoices();
    persist(); updateHud(); renderWeapons(); sound("coin");
    return true;
  }

  function grantGeneral(general, chest = null) {
    unlockedGenerals.push(general.id);
    if (!activeGenerals.length) activeGenerals = [general.id];
    showToast(`宝箱召唤武将：${general.name}！`);
    if (chest) floaters.push({ x: chest.x, y: chest.y, text: `${general.glyph} 武将`, life: 1.3, color: palette.red });
    persist(); renderWeapons(); updateHud(); sound("coin");
  }

  function grantNewWeapon(weapon, chest = null) {
    if (isGeneralWeapon(weapon) && weaponState[weapon.id].owned) {
      if (weapon.repeatable) weaponState[weapon.id].copies = (weaponState[weapon.id].copies || 0) + 1;
      else return void showToast(`${weapon.name} 是唯一专武，不能重复获得`);
    }
    weaponState[weapon.id].owned = true;
    let emptySlot = -1;
    for (let i = 0; i < 4; i++) if (!loadout[i]) { emptySlot = i; break; }
    if (emptySlot >= 0 && !isGeneralWeapon(weapon)) loadout[emptySlot] = weapon.id;
    selectedWeaponId = weapon.id;
    showToast(`封印宝箱直接开出：${weapon.name}！`);
    if (chest) floaters.push({ x: chest.x, y: chest.y, text: `${weapon.glyph} 新武器`, life: 1.3, color: weapon.color });
    persist(); renderWeapons(); updateHud();
  }

  function gradeConfig(grade) {
    return {
      top: { label: "上品", damage: .14, rate: .06, size: 5, pierce: 1, extraShots: 1, speed: .22, crit: .18, burn: 3, blast: 65, chain: 1 },
      middle: { label: "中品", damage: .09, rate: .04, size: 3, pierce: 1, extraShots: 1, speed: .14, crit: .11, burn: 2, blast: 42, chain: 1 },
      low: { label: "下品", damage: .05, rate: .022, size: 2, pierce: 1, extraShots: 1, speed: .08, crit: .06, burn: 1, blast: 25, chain: 1 },
    }[grade];
  }

  const affixCatalog = {
    damage: { name: "破军", describe: (value) => `伤害 +${Math.round(value * 100)}%` },
    rate: { name: "疾风手", describe: (value) => `攻击间隔 -${Math.round(value * 100)}%` },
    size: { name: "吞象", describe: (value) => `弹体尺寸 +${value}` },
    pierce: { name: "透阵", describe: (value) => `贯穿目标 +${value}` },
    extraShots: { name: "连珠", describe: (value) => `每轮额外弹体 +${value}` },
    speed: { name: "追光", describe: (value) => `弹道速度 +${Math.round(value * 100)}%` },
    crit: { name: "会心", describe: (value) => `暴击概率 +${Math.round(value * 100)}%` },
    burn: { name: "余烬", describe: (value) => `附加灼烧 ${value} 秒` },
    blast: { name: "震岳", describe: (value) => `爆炸范围 +${value}` },
    chain: { name: "引雷", describe: (value) => `雷链次数 +${value}` },
  };

  Object.assign(affixCatalog, {
    execute: { name: "斩杀", describe: (value) => `目标低于 ${Math.round(value * 100)}% 生命时伤害提升` },
    focus: { name: "定心", describe: (value) => `武器伤害额外 +${Math.round(value * 100)}%` },
    momentum: { name: "蓄势", describe: (value) => `连续攻击速度 +${Math.round(value * 100)}%` },
    ward: { name: "护阵", describe: (value) => `营地承伤降低 ${Math.round(value * 100)}%` },
  });
  const extraAffixValues = { execute: { top: .24, middle: .16, low: .1 }, focus: { top: .1, middle: .07, low: .04 }, momentum: { top: .12, middle: .08, low: .05 }, ward: { top: .12, middle: .08, low: .04 } };
  function affixValue(stat, grade, config) { return config[stat] ?? extraAffixValues[stat]?.[grade] ?? 0; }

  function shuffle(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [result[i], result[j]] = [result[j], result[i]]; }
    return result;
  }

  function makeLootOption(grade, weaponId, excludedStats = []) {
    const config = gradeConfig(grade);
    const available = Object.keys(affixCatalog).filter((stat) => !excludedStats.includes(stat));
    const stat = available[Math.floor(Math.random() * available.length)] || Object.keys(affixCatalog)[0];
    const value = affixValue(stat, grade, config);
    return { grade, gradeLabel: config.label, weaponId, stat, name: affixCatalog[stat].name, value: affixCatalog[stat].describe(value), rawValue: value };
  }

  function showBattleLootChoices() {
    const equipped = shuffle(loadout.filter(Boolean));
    while (equipped.length < 3) equipped.push(...shuffle(loadout.filter(Boolean)));
    const usedStats = [];
    currentLootOptions = ["top", "middle", "low"].map((grade, index) => {
      const option = makeLootOption(grade, equipped[index], usedStats);
      usedStats.push(option.stat);
      return option;
    });
    gameState = "lootChoice"; keys.shoot = false;
    $("lootChoicePanel").hidden = false;
    $("lootChoiceTitle").textContent = "选择一项局内词条";
    $("lootChoiceGrid").innerHTML = currentLootOptions.map((option, index) => {
      const weapon = weaponBook.find((item) => item.id === option.weaponId);
      return `<button class="loot-option ${option.grade}-grade" data-loot-index="${index}" type="button"><span>${option.gradeLabel}词条</span><b>${option.name}</b><strong>${option.value}</strong><small>应用武器：${weapon.name}<br>立即生效并永久保存</small></button>`;
    }).join("");
    document.querySelectorAll("[data-loot-index]").forEach((button) => button.addEventListener("click", () => applyBattleLoot(Number(button.dataset.lootIndex))));
  }

  function applyBattleLoot(index) {
    const option = currentLootOptions[index];
    if (!option) return;
    const state = weaponState[option.weaponId];
    const config = gradeConfig(option.grade);
    applyAffix(state, option.stat, option.rawValue ?? affixValue(option.stat, option.grade, config));
    $("lootChoicePanel").hidden = true; currentLootOptions = []; gameState = "playing";
    persist(); updateHud(); renderWeapons(); sound("coin"); showToast(`已选择「${option.gradeLabel}·${option.name}」`);
  }

  function applyAffix(state, stat, value) {
    const caps = { damage: .8, rate: .4, size: 18, pierce: 5, extraShots: 3, speed: .8, crit: .5, burn: 8, blast: 140, chain: 3, execute: .7, focus: .6, momentum: .6, ward: .5 };
    state.affixes[stat] = Math.min(caps[stat], (state.affixes[stat] || 0) + value);
  }

  function bossSkill(enemy) {
    const ch = chapter();
    if (ch.skill === "fireRain") {
      for (let i = 0; i < 6; i++) hazards.push({
        x: random(35, width - 35), y: -random(20, 240), w: 34, h: 34,
        vx: random(-12, 12), vy: random(120, 170), type: "fire", glyph: "火",
      });
      showToast("赤焰都督发动「火烧连营」");
    } else if (ch.skill === "summon") {
      for (let i = 0; i < 7; i++) enemies.push({
        x: clamp(enemy.x + random(-180, 180), 30, width - 30), y: enemy.y + random(40, 100),
        w: 38, h: 38, hp: 3 + Math.floor(level / 3), maxHp: 3 + Math.floor(level / 3),
        speed: 46, type: "summoned", sway: random(0, TAU), swayAmount: 16, hit: 0, burn: 0, burnTick: 0,
      });
      showToast("泽国妖王发动「水军召来」");
    } else {
      enemy.charge = 1.25;
      enemy.skillPhase = 1;
      showToast("无双战神发动「虎牢冲阵」");
    }
    sound("boss");
  }

  function hurtPlayer(message = "敌军突破防线") {
    if (player.invincible > 0 || gameState !== "playing") return;
    health -= 1; player.invincible = 1.25; shake = 12; flash = 0.24;
    burst(player.x, player.y, palette.red, 18, 210); sound("hurt"); updateHud();
    if (health <= 0) { gameState = "gameover"; gameOverPanel.hidden = false; }
    else showToast(message);
  }

  function completeChapter() {
    if (gameState !== "playing") return;
    gameState = "levelclear";
    const reward = 5 + Math.floor(level / 2) + Math.floor(timedKills / 15);
    diamonds += reward;
    if (!unlockedChapters.includes(selectedChapterIndex + 1) && selectedChapterIndex + 1 < chapters.length) unlockedChapters.push(selectedChapterIndex + 1);
    const rewardWeapon = weaponBook.find((item) => item.id === chapter().rewardWeaponId);
    const firstClearReward = rewardWeapon && !weaponState[rewardWeapon.id].owned;
    if (rewardWeapon) {
      weaponState[rewardWeapon.id].owned = true;
      if (firstClearReward) weaponState[rewardWeapon.id].copies = (weaponState[rewardWeapon.id].copies || 0) + 1;
      else weaponState[rewardWeapon.id].fragments += 3;
    }
    daily.chapters += 1;
    $("clearedLevel").textContent = selectedChapterIndex + 1;
    $("diamondReward").textContent = reward;
    $("unlockedWeapon").textContent = firstClearReward ? `新武器：${rewardWeapon.name}` : `${rewardWeapon?.name || "章节武器"}碎片 +3`;
    persist(); updateHud(); renderWeapons();
    levelPanel.hidden = false; sound("clear");
  }

  function nextChapter() {
    level += 1;
    selectedChapterIndex = Math.min(chapters.length - 1, selectedChapterIndex + 1);
    if (!unlockedChapters.includes(selectedChapterIndex)) unlockedChapters.push(selectedChapterIndex);
    persist();
    levelPanel.hidden = true; health = Math.min(5, health + 1); gameState = "playing"; setupChapter();
  }

  function updateGeneralActors(dt) {
    generalActors.forEach((actor) => {
      const general = generalBook.find((item) => item.id === actor.id);
      if (!general) return;
      actor.cooldown -= dt; actor.hit = Math.max(0, actor.hit - dt); actor.swing = Math.max(0, actor.swing - dt);
      if (!enemies.length) return;
      const target = enemies.filter((enemy) => enemy.hp > 0).sort((a, b) => Math.hypot(a.x - actor.x, a.y - actor.y) - Math.hypot(b.x - actor.x, b.y - actor.y))[0];
      if (!target) return;
      const equippedWeaponId = generalEquipment[general.id] || general.weaponId;
      const equippedWeapon = weaponBook.find((item) => item.id === equippedWeaponId);
      const weapon = weaponState[equippedWeaponId]?.owned ? equippedWeapon : weaponBook.find((item) => item.id === "wood");
      const dx = target.x - actor.x, dy = target.y - actor.y, distance = Math.hypot(dx, dy);
      if (distance > 62 || actor.cooldown > 0) {
        const stride = (150 + level * 5) * dt;
        actor.x += dx / distance * stride; actor.y += dy / distance * stride;
        actor.x = clamp(actor.x, 30, width - 30); actor.y = clamp(actor.y, 110, player.y - 45);
        return;
      }
      const ownWeaponBonus = equippedWeaponId === general.weaponId && weaponState[equippedWeaponId]?.owned ? 1.45 : 1.08;
      const damage = Math.round((weapon?.damage || 4) * ownWeaponBonus);
      damageEnemy(target, { damage, color: weapon?.color || palette.yellow, element: weapon?.element || "metal", pierce: 0, crit: 0, melee: true });
      actor.cooldown = general.id === "lvbu" || general.id === "huoQubing" ? 1.05 : 1.35;
      actor.hit = .16;
      actor.swing = .34;
      burst(actor.x, actor.y - 18, weapon?.color || palette.yellow, 8, 100);
    });
  }

  function spawnChestReplacementEnemies(chests) {
    chests.forEach((chest, index) => {
      const type = index % 2 ? "charger" : "shield";
      const hp = Math.ceil((7 + level * 1.6) * (type === "shield" ? 1.8 : 1.2) * 5);
      enemies.push({ x: chest.x, y: chest.y, w: 48, h: 48, hp, maxHp: hp, speed: 30 + level * 2, type, glyph: type === "shield" ? "盾" : "骑", sway: random(0, TAU), swayAmount: 12, hit: 0, burn: 0, burnTick: 0 });
    });
  }

  function update(dt) {
    daily.onlineSeconds += dt;
    dailyRefreshTimer += dt; dailySaveTimer += dt;
    if (dailyRefreshTimer >= .5) { dailyRefreshTimer = 0; renderDaily(); }
    if (dailySaveTimer >= 5) { dailySaveTimer = 0; persist(); }
    shake = Math.max(0, shake - dt * 38); flash = Math.max(0, flash - dt);
    player.invincible = Math.max(0, player.invincible - dt);
    Object.keys(weaponCooldowns).forEach((key) => weaponCooldowns[key] = Math.max(0, weaponCooldowns[key] - dt));

    particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 250 * dt; p.life -= dt; });
    floaters.forEach((f) => { f.y -= 38 * dt; f.life -= dt; });
    lightningArcs.forEach((arc) => arc.life -= dt);
    for (let i = particles.length - 1; i >= 0; i--) if (particles[i].life <= 0) particles.splice(i, 1);
    for (let i = floaters.length - 1; i >= 0; i--) if (floaters[i].life <= 0) floaters.splice(i, 1);
    for (let i = lightningArcs.length - 1; i >= 0; i--) if (lightningArcs[i].life <= 0) lightningArcs.splice(i, 1);
    if (gameState !== "playing") return;

    if (chestActive) {
      chestTimer -= dt;
      if (chestTimer <= 0) spawnChestReplacementEnemies(battleChests);
      if (chestTimer <= 0) { chestActive = false; battleChests.length = 0; chestRespawnTimer = 12; showToast("宝箱阵暂时消失"); }
    } else if (!waveTransition && currentWave > 0) {
      chestRespawnTimer -= dt;
      if (chestRespawnTimer <= 0) { spawnWaveChests(); showToast("宝箱重新列阵，血量提高"); }
    }

    player.x = clamp(player.x + ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) * player.speed * dt, 35, width - 35);
    if (keys.shoot) fireReadyWeapons();
    if (waveTransition) { waveDelay -= dt; if (waveDelay <= 0) startWave(); }
    spawnTimer -= dt; if (spawnQueue.length && spawnTimer <= 0) spawnEnemy();
    updateGeneralActors(dt);

    bullets.forEach((bullet) => {
      bullet.life -= dt;
      bullet.spin += dt * 7;
      if (bullet.mode === "orbit") {
        bullet.orbitAngle += dt * 2.7;
        bullet.x = player.x + Math.cos(bullet.orbitAngle) * bullet.orbitRadius;
        bullet.y = player.y - 18 + Math.sin(bullet.orbitAngle) * bullet.orbitRadius * .55;
      } else {
        bullet.x += Math.sin(bullet.angle) * bullet.speed * dt;
        bullet.y -= Math.cos(bullet.angle) * bullet.speed * dt;
      }
      if (bullet.mode === "lob") {
        bullet.z += bullet.vz * dt;
        bullet.vz -= 760 * dt;
      }
      bullet.trail -= dt;
      if (bullet.trail <= 0 && ["fire", "frost", "wind", "thunder"].includes(bullet.element)) {
        const colors = { fire: palette.orange, frost: "#c7eff1", wind: "#bfe0b7", thunder: "#d6b8ef" };
        particles.push({ x: bullet.x, y: bullet.y + 14, vx: random(-22, 22), vy: random(35, 75), life: 0.25, maxLife: 0.25, size: random(3, 7), color: colors[bullet.element], square: bullet.element !== "fire" });
        bullet.trail = 0.045;
      }
    });

    enemies.forEach((enemy) => {
      enemy.hit = Math.max(0, enemy.hit - dt);
      if (enemy.burn > 0) {
        enemy.burn -= dt; enemy.burnTick -= dt;
        if (enemy.burnTick <= 0) { enemy.hp -= 1; enemy.burnTick = 0.5; burst(enemy.x, enemy.y, palette.orange, 3, 60); }
      }
      if (enemy.type === "chapterBoss") {
        enemy.skillTimer -= dt;
        if (chapter().skill === "charge" && enemy.charge > 0) {
          enemy.charge -= dt;
          enemy.y += enemy.skillPhase === 1 ? 310 * dt : -250 * dt;
          if (enemy.y > player.y - 80) enemy.skillPhase = 2;
          if (enemy.skillPhase === 2 && enemy.y <= enemy.homeY) { enemy.y = enemy.homeY; enemy.charge = 0; }
        } else {
          enemy.x = clamp(enemy.x + Math.sin(performance.now() * 0.0014) * 55 * dt, 70, width - 70);
          if (enemy.skillTimer <= 0) { bossSkill(enemy); enemy.skillTimer = random(Math.max(2.1, 3.4 - level * .1), Math.max(2.8, 4.8 - level * .12)); }
        }
      } else {
        enemy.y += enemy.speed * dt;
        enemy.x = clamp(enemy.x + Math.sin(performance.now() * 0.0018 + enemy.sway) * enemy.swayAmount * dt, enemy.w / 2, width - enemy.w / 2);
      }
    });
    for (let i = battleChests.length - 1; i >= 0; i--) {
      const chest = battleChests[i];
      chest.hit = Math.max(0, chest.hit - dt);
      if (chest.legged) {
        chest.y += chest.speed * dt;
        if (chest.y > player.y - 42) {
          spawnChestReplacementEnemies([chest]);
          battleChests.splice(i, 1);
          hurtPlayer("长腿宝箱冲入营地！");
        }
      }
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const drop = drops[i];
      drop.life -= dt; drop.y += drop.vy * dt; drop.bob += dt * 4;
      if (drop.life <= 0) { drops.splice(i, 1); continue; }
      if (overlaps(drop, player)) { collectDrop(drop); drops.splice(i, 1); }
    }
    hazards.forEach((hazard) => { hazard.x += hazard.vx * dt; hazard.y += hazard.vy * dt; });

    for (let i = enemies.length - 1; i >= 0; i--) {
      if (enemies[i].hp <= 0 && damageEnemy(enemies[i], { damage: 0, color: palette.orange, element: "fire" })) {
        enemies.splice(i, 1);
      }
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
      const bullet = bullets[i];
      let consumed = false;
      for (let j = enemies.length - 1; j >= 0 && !consumed; j--) {
        if (overlaps(bullet, enemies[j])) {
          if (damageEnemy(enemies[j], bullet)) enemies.splice(j, 1);
          if (bullet.pierce > 0) { bullet.pierce--; bullet.y -= 48; } else consumed = true;
        }
      }
      for (let j = battleChests.length - 1; j >= 0 && !consumed; j--) {
        if (overlaps(bullet, battleChests[j])) {
          if (damageChest(battleChests[j], bullet)) battleChests.splice(j, 1);
          consumed = true;
        }
      }
      if (consumed && bullet.blast) {
        burst(bullet.x, bullet.y, palette.orange, 28, 240);
        enemies.forEach((enemy) => {
          if (Math.hypot(enemy.x - bullet.x, enemy.y - bullet.y) < bullet.blast) enemy.hp -= bullet.damage * .65;
        });
        shake = Math.max(shake, 9);
      }
      const outOfBounds = bullet.mode !== "orbit" && (bullet.y < -70 || bullet.x < -70 || bullet.x > width + 70);
      if (consumed || bullet.life <= 0 || outOfBounds) bullets.splice(i, 1);
    }

    for (let i = hazards.length - 1; i >= 0; i--) {
      if (overlaps(hazards[i], player)) { hazards.splice(i, 1); hurtPlayer("Boss 技能命中！"); }
      else if (hazards[i].y > height + 40) hazards.splice(i, 1);
    }
    for (let i = enemies.length - 1; i >= 0; i--) {
      const enemy = enemies[i];
      if (overlaps(enemy, player)) {
        if (enemy.type !== "chapterBoss") enemies.splice(i, 1);
        hurtPlayer(enemy.type === "chapterBoss" ? "Boss 冲阵命中！" : "敌军突破防线");
      } else if (enemy.type !== "chapterBoss" && enemy.y > player.y + 25) {
        enemies.splice(i, 1);
        if (enemy.type !== "summoned") defeatedEnemies++;
        hurtPlayer();
      }
    }

    if (!spawnQueue.length && !enemies.length && !waveTransition) {
      if (currentWave < totalWaves) { waveTransition = true; waveDelay = 1.3; showToast(`第 ${currentWave} 波清空`); }
      else if (currentWave >= totalWaves && bossDefeated) completeChapter();
    }
    updateHud();
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const angle = random(0, TAU), velocity = random(speed * 0.35, speed);
      particles.push({ x, y, vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity, life: random(0.25, 0.65), maxLife: 0.65, size: random(3, 8), color, square: Math.random() > 0.45 });
    }
  }

  function drawBackground() {
    const ch = chapter();
    ctx.fillStyle = ch.field; ctx.fillRect(0, 0, width, height);
    ctx.save(); ctx.globalAlpha = 0.22; ctx.fillStyle = ch.dark;
    ctx.font = "900 22px 'Microsoft YaHei', serif";
    for (let y = 42; y < height; y += 68) for (let x = 28 + (y % 136 ? 28 : 0); x < width; x += 92) ctx.fillText(ch.mark, x, y);
    ctx.restore();

    if (ch.id === "chibi") {
      ctx.fillStyle = "rgba(111,42,30,.24)";
      for (let x = 20; x < width; x += 115) { ctx.fillRect(x, 72, 70, 13); ctx.fillRect(x + 8, 85, 5, 45); }
    } else if (ch.id === "yunmeng") {
      ctx.strokeStyle = "rgba(255,248,220,.38)"; ctx.lineWidth = 3;
      for (let y = 85; y < height; y += 55) { ctx.beginPath(); for (let x = 0; x < width; x += 18) ctx.lineTo(x, y + Math.sin(x * .035) * 6); ctx.stroke(); }
    } else {
      ctx.fillStyle = "rgba(61,52,45,.24)";
      for (let x = 0; x < width; x += 90) { ctx.fillRect(x, 78, 60, 28); ctx.fillRect(x + 8, 50, 12, 28); }
    }

    ctx.save(); ctx.strokeStyle = ch.accent; ctx.lineWidth = 4; ctx.setLineDash([14, 9]);
    roundedRect(Math.max(24, width * .07), 82, width - Math.max(24, width * .07) * 2, Math.min(235, height * .4), 8); ctx.stroke(); ctx.restore();
    ctx.strokeStyle = palette.red; ctx.lineWidth = 4; ctx.setLineDash([16, 9]);
    ctx.beginPath(); ctx.moveTo(0, player.y + 35); ctx.lineTo(width, player.y + 35); ctx.stroke(); ctx.setLineDash([]);
  }

  function drawChest(chest) {
    ctx.save(); ctx.translate(chest.x + (chest.hit ? Math.sin(chest.hit * 90) * 4 : 0), chest.y);
    ctx.fillStyle = palette.orange; ctx.strokeStyle = palette.ink; ctx.lineWidth = 4;
    roundedRect(-24, -20, 48, 41, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = palette.yellow; ctx.fillRect(-20, -16, 40, 13); ctx.strokeRect(-24, -4, 48, 8);
    ctx.fillStyle = palette.ink; ctx.font = "900 20px 'Microsoft YaHei'"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("箱", 0, 7); ctx.restore();
    ctx.fillStyle = palette.ink; ctx.fillRect(chest.x - 22, chest.y + 28, 44, 6);
    ctx.fillStyle = palette.yellow; ctx.fillRect(chest.x - 21, chest.y + 29, 42 * chest.hp / chest.maxHp, 4);
  }

  function drawDrop(drop) {
    const weapon = weaponBook.find((item) => item.id === drop.weaponId);
    if (!weapon) return;
    const quality = qualityBook[weapon.quality] || qualityBook.white;
    ctx.save(); ctx.translate(drop.x, drop.y + Math.sin(drop.bob) * 4); ctx.rotate(Math.sin(drop.bob) * .12);
    ctx.fillStyle = quality.color; ctx.strokeStyle = palette.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(17, 0); ctx.lineTo(0, 18); ctx.lineTo(-17, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = palette.paper; ctx.font = "900 18px 'Microsoft YaHei'"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(weapon.glyph, 0, 0);
    ctx.restore();
  }

  function drawEnemy(enemy) {
    const isBoss = enemy.type === "chapterBoss";
    ctx.save(); ctx.translate(enemy.x, enemy.y); ctx.scale(enemy.hit ? 1.1 : 1, enemy.hit ? .9 : 1);
    ctx.fillStyle = isBoss ? chapter().dark : enemy.type === "elite" ? palette.purple : enemy.type === "fireling" ? palette.orange : enemy.type === "shield" ? palette.blue : enemy.type === "charger" ? palette.red : enemy.type === "archer" ? palette.yellow : enemy.type === "summoned" ? palette.blue : palette.green;
    ctx.strokeStyle = palette.ink; ctx.lineWidth = isBoss ? 7 : 4;
    ctx.beginPath(); ctx.arc(0, 0, enemy.w / 2, 0, TAU); ctx.fill(); ctx.stroke();
    if (enemy.burn > 0) { ctx.strokeStyle = palette.orange; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, enemy.w / 2 + 6, 0, TAU); ctx.stroke(); }
    ctx.fillStyle = palette.paper; ctx.font = `900 ${isBoss ? 54 : enemy.type === "elite" ? 32 : 26}px 'Microsoft YaHei'`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(isBoss ? chapter().bossGlyph : enemy.type === "elite" ? "将" : enemy.type === "summoned" ? "卒" : "怪", 0, 0);
    ctx.restore();
    if (!isBoss && enemy.maxHp > 1) {
      ctx.fillStyle = palette.ink; ctx.fillRect(enemy.x - 22, enemy.y - enemy.h / 2 - 10, 44, 6);
      ctx.fillStyle = palette.red; ctx.fillRect(enemy.x - 21, enemy.y - enemy.h / 2 - 9, 42 * clamp(enemy.hp / enemy.maxHp, 0, 1), 4);
    }
  }

  function drawChest(chest) {
    ctx.save(); ctx.translate(chest.x + (chest.hit ? Math.sin(chest.hit * 90) * 4 : 0), chest.y);
    ctx.fillStyle = chest.legged ? "#9b6ac0" : palette.orange; ctx.strokeStyle = palette.ink; ctx.lineWidth = 4;
    roundedRect(-44, -36, 88, 72, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = chest.legged ? "#e7b6ef" : palette.yellow; ctx.fillRect(-38, -28, 76, 21); ctx.strokeRect(-44, -7, 88, 12);
    const rewardWeapon = chest.rewardWeaponId ? weaponBook.find((weapon) => weapon.id === chest.rewardWeaponId) : null;
    ctx.fillStyle = palette.ink; ctx.font = "900 25px 'Microsoft YaHei'"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(chest.legged ? (rewardWeapon?.glyph || "腿") : "箱", 0, 9);
    if (chest.legged) { ctx.strokeStyle = palette.ink; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-25, 35); ctx.lineTo(-31, 58); ctx.moveTo(25, 35); ctx.lineTo(31, 58); ctx.stroke(); }
    if (chest.legged && rewardWeapon) { ctx.fillStyle = palette.paper; ctx.font = "900 10px 'Microsoft YaHei'"; ctx.fillText(rewardWeapon.name, 0, 67); }
    ctx.fillStyle = palette.paper; ctx.font = "900 14px 'Microsoft YaHei'"; ctx.fillText(`${Math.max(0, Math.ceil(chest.hp))}/${chest.maxHp}`, 0, -48);
    ctx.restore();
  }

  function drawGeneralActors() {
    generalActors.forEach((actor) => {
      const general = generalBook.find((item) => item.id === actor.id);
      if (!general) return;
      const swingProgress = actor.swing > 0 ? 1 - actor.swing / .34 : 0;
      const weapon = weaponBook.find((item) => item.id === general.weaponId);
      ctx.save(); ctx.translate(actor.x, actor.y); ctx.globalAlpha = actor.hit ? .72 : 1;
      ctx.fillStyle = palette.paper; ctx.strokeStyle = palette.ink; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(24, -12); ctx.lineTo(19, 26); ctx.lineTo(0, 38); ctx.lineTo(-19, 26); ctx.lineTo(-24, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = palette.red; ctx.font = `900 ${general.name.length >= 3 ? 15 : 20}px 'Microsoft YaHei'`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(general.name, 0, 0);
      ctx.save(); ctx.translate(18, 5); ctx.rotate(-.9 + swingProgress * 2.25); ctx.strokeStyle = weapon?.color || palette.yellow; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(0, -42); ctx.stroke(); ctx.fillStyle = weapon?.color || palette.yellow; ctx.beginPath(); ctx.moveTo(-10, -39); ctx.lineTo(0, -58); ctx.lineTo(10, -39); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      if (actor.swing > 0) { ctx.globalAlpha = .65 * (1 - swingProgress); ctx.strokeStyle = weapon?.color || palette.yellow; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(20, 2, 42, -.8, .9); ctx.stroke(); }
      ctx.fillStyle = palette.ink; ctx.font = "900 10px 'Microsoft YaHei'"; ctx.fillText("上阵", 0, 52);
      ctx.restore();
    });
  }

  // Distinct silhouettes and glyphs make each enemy family readable at a glance.
  function drawEnemy(enemy) {
    const isBoss = enemy.type === "chapterBoss";
    const glyph = isBoss ? chapter().bossGlyph : enemy.glyph || "怪";
    ctx.save(); ctx.translate(enemy.x, enemy.y); ctx.scale(enemy.hit ? 1.1 : 1, enemy.hit ? .9 : 1);
    ctx.fillStyle = isBoss ? chapter().dark : enemy.type === "elite" ? palette.purple : enemy.type === "fireling" ? palette.orange : enemy.type === "shield" ? palette.blue : enemy.type === "charger" ? palette.red : enemy.type === "archer" ? palette.yellow : enemy.type === "swamp" ? "#4e8c72" : palette.green;
    ctx.strokeStyle = palette.ink; ctx.lineWidth = isBoss ? 7 : 4;
    ctx.beginPath();
    if (isBoss) { ctx.moveTo(0, -enemy.w / 2); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const r = i % 2 ? enemy.w * .36 : enemy.w * .52; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); }
    else if (enemy.type === "shield") { ctx.rect(-enemy.w / 2, -enemy.h / 2, enemy.w, enemy.h); }
    else if (enemy.type === "charger") { ctx.moveTo(0, -enemy.h / 2); ctx.lineTo(enemy.w / 2, enemy.h / 2); ctx.lineTo(0, enemy.h * .28); ctx.lineTo(-enemy.w / 2, enemy.h / 2); ctx.closePath(); }
    else if (enemy.type === "archer") { ctx.moveTo(0, -enemy.h / 2); ctx.lineTo(enemy.w / 2, 0); ctx.lineTo(0, enemy.h / 2); ctx.lineTo(-enemy.w / 2, 0); ctx.closePath(); }
    else if (enemy.type === "fireling") { for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 4; const r = i % 2 ? enemy.w * .3 : enemy.w * .52; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); }
    else { ctx.arc(0, 0, enemy.w / 2, 0, TAU); }
    ctx.fill(); ctx.stroke();
    if (enemy.burn > 0) { ctx.strokeStyle = palette.orange; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, enemy.w / 2 + 6, 0, TAU); ctx.stroke(); }
    ctx.fillStyle = palette.paper; ctx.font = `900 ${isBoss ? 54 : enemy.type === "elite" ? 32 : 26}px 'Microsoft YaHei'`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(glyph, 0, 0);
    ctx.restore();
    if (!isBoss && enemy.maxHp > 1) { ctx.fillStyle = palette.ink; ctx.fillRect(enemy.x - 22, enemy.y - enemy.h / 2 - 10, 44, 6); ctx.fillStyle = palette.red; ctx.fillRect(enemy.x - 21, enemy.y - enemy.h / 2 - 9, 42 * clamp(enemy.hp / enemy.maxHp, 0, 1), 4); }
  }

  function drawEnemy(enemy) {
    const isBoss = enemy.type === "chapterBoss";
    const glyph = isBoss ? chapter().bossGlyph : enemy.glyph || "怪";
    ctx.save(); ctx.translate(enemy.x, enemy.y); ctx.scale(enemy.hit ? 1.1 : 1, enemy.hit ? .9 : 1);
    ctx.fillStyle = isBoss ? chapter().dark : enemy.type === "elite" ? palette.purple : enemy.type === "fireling" ? palette.orange : enemy.type === "shield" ? palette.blue : enemy.type === "charger" ? palette.red : enemy.type === "archer" ? palette.yellow : enemy.type === "swamp" ? "#4e8c72" : palette.green;
    ctx.strokeStyle = palette.ink; ctx.lineWidth = isBoss ? 7 : 4; ctx.beginPath();
    if (isBoss) { ctx.moveTo(0, -enemy.w / 2); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const r = i % 2 ? enemy.w * .36 : enemy.w * .52; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); }
    else if (enemy.type === "shield") ctx.rect(-enemy.w / 2, -enemy.h / 2, enemy.w, enemy.h);
    else if (enemy.type === "charger") { ctx.moveTo(0, -enemy.h / 2); ctx.lineTo(enemy.w / 2, enemy.h / 2); ctx.lineTo(0, enemy.h * .28); ctx.lineTo(-enemy.w / 2, enemy.h / 2); ctx.closePath(); }
    else if (enemy.type === "archer") { ctx.moveTo(0, -enemy.h / 2); ctx.lineTo(enemy.w / 2, 0); ctx.lineTo(0, enemy.h / 2); ctx.lineTo(-enemy.w / 2, 0); ctx.closePath(); }
    else if (enemy.type === "fireling") { for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 4; const r = i % 2 ? enemy.w * .3 : enemy.w * .52; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); }
    else ctx.arc(0, 0, enemy.w / 2, 0, TAU);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = palette.paper; ctx.font = `900 ${isBoss ? 54 : 26}px 'Microsoft YaHei'`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(glyph, 0, 0); ctx.restore();
    ctx.fillStyle = palette.ink; ctx.font = "900 12px 'Microsoft YaHei'"; ctx.textAlign = "center"; ctx.fillText(`${Math.max(0, Math.ceil(enemy.hp))}/${enemy.maxHp}`, enemy.x, enemy.y - enemy.h / 2 - 14);
  }

  function drawPlayer() {
    if (player.invincible > 0 && Math.floor(player.invincible * 12) % 2 === 0) return;
    ctx.save(); ctx.translate(player.x, player.y);
    ctx.fillStyle = palette.paper; ctx.strokeStyle = palette.ink; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 29, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = palette.blue; ctx.font = "900 38px 'Microsoft YaHei'"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("兵", 0, 0);
    ctx.restore();
  }

  function drawBullet(bullet) {
    const zScale = bullet.mode === "lob" ? 1 + Math.max(0, bullet.z) / 260 : 1;
    if (bullet.mode === "lob") {
      ctx.save(); ctx.globalAlpha = .22; ctx.fillStyle = palette.ink; ctx.beginPath();
      ctx.ellipse(bullet.x, bullet.y + 20, 18 / zScale, 7 / zScale, 0, 0, TAU); ctx.fill(); ctx.restore();
    }
    ctx.save(); ctx.translate(bullet.x, bullet.y - Math.max(0, bullet.z || 0) * .22); ctx.rotate(-bullet.angle + (bullet.mode === "lance" ? bullet.spin : 0)); ctx.scale(zScale, zScale);
    if (bullet.element === "fire") {
      ctx.fillStyle = palette.orange; ctx.beginPath(); ctx.moveTo(-10, 12); ctx.lineTo(0, 30 + Math.sin(performance.now() * .02) * 6); ctx.lineTo(10, 12); ctx.fill();
    } else if (bullet.element === "thunder") {
      ctx.strokeStyle = "#efe27c"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-5, 20); ctx.lineTo(7, 8); ctx.lineTo(-4, -3); ctx.lineTo(8, -20); ctx.stroke();
    } else if (bullet.element === "wind") {
      ctx.strokeStyle = "#d6f0cc"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 5, 24, .2, 2.7); ctx.stroke();
    } else if (bullet.element === "frost") {
      ctx.strokeStyle = "#dff8fa"; ctx.lineWidth = 3;
      for (let a = 0; a < 3; a++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(-23, 0); ctx.lineTo(23, 0); ctx.stroke(); }
    }
    ctx.fillStyle = bullet.color; ctx.strokeStyle = palette.ink; ctx.lineWidth = 3;
    if (bullet.mode === "spear") {
      ctx.rotate(-Math.PI / 2);
      ctx.fillRect(-5, -34, 10, 58); ctx.strokeRect(-5, -34, 10, 58);
      ctx.beginPath(); ctx.moveTo(-12, -32); ctx.lineTo(0, -50); ctx.lineTo(12, -32); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (bullet.mode === "lance") {
      ctx.rotate(-Math.PI / 2);
      ctx.fillRect(-4, -38, 8, 68); ctx.strokeRect(-4, -38, 8, 68);
      ctx.beginPath(); ctx.moveTo(-10, -36); ctx.lineTo(0, -55); ctx.lineTo(10, -36); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 5, 18, 0, TAU); ctx.stroke();
    } else if (bullet.mode === "drum") {
      ctx.fillStyle = bullet.color; ctx.strokeStyle = palette.ink; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, bullet.size + 7, bullet.size - 2, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-bullet.size - 3, -10); ctx.lineTo(bullet.size + 3, -10); ctx.moveTo(-bullet.size - 3, 10); ctx.lineTo(bullet.size + 3, 10); ctx.stroke();
      ctx.strokeStyle = "#f6df75"; ctx.lineWidth = 3;
      [1, 1.35, 1.7].forEach((scale) => { ctx.beginPath(); ctx.arc(0, 0, bullet.size * scale, -0.75, 0.75); ctx.stroke(); });
      ctx.fillStyle = palette.paper; ctx.font = "900 14px 'Microsoft YaHei'"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("鼓", 0, 0);
    } else if (bullet.mode === "lob") {
      ctx.beginPath(); ctx.arc(0, 0, bullet.size + 2, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = palette.paper; ctx.font = "900 16px 'Microsoft YaHei'"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("炮", 0, 0);
    } else if (bullet.mode === "orbit") {
      ctx.rotate(bullet.spin); ctx.beginPath();
      for (let p = 0; p < 10; p++) { const r = p % 2 ? 8 : bullet.size; const a = -Math.PI / 2 + p * Math.PI / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(0, 0, bullet.size, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = palette.paper; ctx.font = "900 22px 'Microsoft YaHei'"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("弹", 0, 0);
    }
    ctx.restore();
  }

  function drawEffects() {
    hazards.forEach((hazard) => {
      ctx.save(); ctx.translate(hazard.x, hazard.y); ctx.fillStyle = palette.red; ctx.strokeStyle = palette.ink; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = palette.paper; ctx.font = "900 20px 'Microsoft YaHei'"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(hazard.glyph, 0, 0); ctx.restore();
    });
    particles.forEach((p) => {
      ctx.save(); ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1); ctx.fillStyle = p.color;
      if (p.square) ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size / 2, 0, TAU); ctx.fill(); } ctx.restore();
    });
    lightningArcs.forEach((arc) => {
      ctx.save(); ctx.strokeStyle = "#f5e66f"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(arc.x1, arc.y1);
      for (let i = 1; i < 5; i++) ctx.lineTo(arc.x1 + (arc.x2 - arc.x1) * i / 5 + random(-8, 8), arc.y1 + (arc.y2 - arc.y1) * i / 5 + random(-8, 8));
      ctx.lineTo(arc.x2, arc.y2); ctx.stroke(); ctx.restore();
    });
    floaters.forEach((f) => {
      ctx.save(); ctx.globalAlpha = clamp(f.life * 1.5, 0, 1); ctx.font = "900 20px 'Microsoft YaHei'"; ctx.textAlign = "center";
      ctx.lineWidth = 5; ctx.strokeStyle = palette.ink; ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y); ctx.restore();
    });
  }

  function draw() {
    ctx.save(); if (shake > 0) ctx.translate(random(-shake, shake), random(-shake, shake));
    drawBackground(); battleChests.forEach(drawChest); drops.forEach(drawDrop); bullets.forEach(drawBullet); enemies.forEach(drawEnemy); drawGeneralActors(); drawPlayer(); drawEffects(); ctx.restore();
    if (flash > 0) { ctx.save(); ctx.globalAlpha = flash * 1.7; ctx.fillStyle = palette.red; ctx.fillRect(0, 0, width, height); ctx.restore(); }
    if (globalThis.TapAdapter) globalThis.TapAdapter.drawHud(ctx, width, height);
  }

  function renderWeaponSlots() {
    $("weaponSlots").innerHTML = Array.from({ length: 4 }, (_, index) => {
      const weapon = weaponBook.find((item) => item.id === loadout[index]);
      return `<button class="weapon-slot ${weapon ? "active" : "empty"}" type="button" disabled title="${weapon ? `${weapon.name} · ${weapon.rate}秒/发` : "空槽位"}">
        <b style="${weapon ? `color:${weapon.color}` : ""}">${weapon ? weapon.glyph : "空"}</b>
      </button>`;
    }).join("");
  }

  function renderWeapons() {
    if (isGeneralWeapon(weaponBook.find((weapon) => weapon.id === selectedWeaponId))) selectedWeaponId = weaponBook.find((weapon) => !isGeneralWeapon(weapon) && weaponState[weapon.id]?.owned)?.id || "wood";
    $("weaponGrid").innerHTML = weaponBook.filter((weapon) => !isGeneralWeapon(weapon)).map((weapon) => {
      const state = weaponState[weapon.id], locked = !state.owned || (gameState === "armoryStart" && !starterWeaponIds.includes(weapon.id)), active = loadout.includes(weapon.id);
      const quality = qualityBook[weapon.quality] || qualityBook.white;
      const needed = fragmentsNeeded(weapon), percent = Math.min(100, state.fragments / needed * 100);
      const selected = selectedWeaponId === weapon.id;
      return `<button class="weapon-card ${locked ? "locked" : ""} ${active ? "active" : ""} ${selected ? "selected" : ""}" data-weapon="${weapon.id}" type="button" ${locked ? "disabled" : ""}>
        <span class="weapon-glyph" style="--weapon-color:${weapon.color}">${locked ? "锁" : weapon.glyph}</span>
        <span class="weapon-info"><small>${locked ? "从战场宝箱中获得" : `${state.level}级 · ${weapon.note} · ${effectiveRate(weapon).toFixed(2)}秒`}</small>
        <b>${locked ? "未获得武器" : weapon.name}</b><span class="fragment-line"><i style="width:${locked ? 0 : percent}%"></i><em>${locked ? "？？？" : `碎片 ${state.fragments}/${needed}`}</em></span></span>
        <strong>${locked ? "未获得" : selected ? "查看中" : active ? "编队中" : "查看"}</strong></button>`;
    }).join("");
    document.querySelectorAll(".weapon-card").forEach((card) => {
      const weapon = weaponBook.find((item) => item.id === card.dataset.weapon);
      const quality = qualityBook[weapon?.quality] || qualityBook.white;
      card.insertAdjacentHTML("afterbegin", `<i class="quality-badge" style="--quality-color:${quality.color}">${quality.label}</i>`);
    });
    document.querySelectorAll(".weapon-card:not(.locked)").forEach((card) => card.addEventListener("click", () => {
      selectedWeaponId = card.dataset.weapon;
      renderWeapons(); renderWeaponDetail(); renderArmoryLoadout();
    }));
    renderWeaponDetail();
    renderArmoryLoadout();
    renderGeneralGrid();
    renderGeneralWeaponGrid();
  }

  function renderGeneralGrid() {
    const grid = $("generalGrid");
    if (!grid) return;
    grid.innerHTML = generalBook.map((general) => {
      const active = activeGenerals.includes(general.id), unlocked = unlockedGenerals.includes(general.id) && !(gameState === "armoryStart" && general.id !== "zhaoyun");
      const weapon = weaponBook.find((item) => item.id === general.weaponId);
      return `<button class="general-card ${active ? "active" : ""} ${!unlocked ? "locked" : ""}" data-general="${general.id}" type="button" ${!unlocked ? "disabled" : ""}>
        <span class="general-glyph">${unlocked ? general.glyph : "锁"}</span><span><b>${unlocked ? general.name : "未召唤武将"}</b><small>${unlocked ? general.note : "从战场宝箱中获得"}</small><em>${unlocked ? `专武：${weapon?.name || "未知"} · ${active ? "已上阵（占2格）" : "点击召唤"}` : "等待宝箱召唤"}</em></span>
      </button>`;
    }).join("");
    const arsenal = $("generalWeaponGrid");
    if (arsenal) {
      const activeGeneralId = activeGenerals[0];
      arsenal.innerHTML = weaponBook.filter((weapon) => isGeneralWeapon(weapon)).map((weapon) => {
        const state = weaponState[weapon.id], owned = state?.owned, equipped = generalEquipment[activeGeneralId] === weapon.id;
        const quality = qualityBook[weapon.quality] || qualityBook.white;
        return `<button class="general-weapon-card ${equipped ? "active" : ""} ${owned ? "" : "locked"}" data-general-weapon="${weapon.id}" type="button" ${owned ? "" : "disabled"}><span class="general-weapon-glyph" style="--weapon-color:${weapon.color}">${owned ? weapon.glyph : "锁"}</span><span><b>${weapon.name}</b><small>${owned ? `伤害 ${effectiveDamage(weapon)} · ${weapon.repeatable ? `重复 ${state.copies || 0} 把` : "唯一专武"}` : `品质 ${quality.label} · 宝箱获得`}</small></span></button>`;
      }).join("");
      arsenal.querySelectorAll("[data-general-weapon]").forEach((card) => card.addEventListener("click", () => {
        const weaponId = card.dataset.generalWeapon, generalId = activeGenerals[0];
        if (!generalId) return;
        const weapon = weaponBook.find((item) => item.id === weaponId);
        const usedByOther = !weapon.repeatable && generalBook.some((general) => general.id !== generalId && generalEquipment[general.id] === weaponId);
        if (usedByOther) return void showToast("这把专武已经装备给其他武将，全局只能有一把");
        generalEquipment[generalId] = weaponId;
        persist(); renderWeapons(); updateHud(); showToast(`${general.name} 已装备 ${weapon.name}`);
      }));
    }
    grid.querySelectorAll("[data-general]").forEach((card) => card.addEventListener("click", () => {
      const id = card.dataset.general;
      if (activeGenerals.includes(id)) activeGenerals = activeGenerals.filter((item) => item !== id);
      else if (unlockedGenerals.includes(id)) activeGenerals = [id];
      persist(); renderWeapons(); updateHud();
    }));
  }

  function renderGeneralGrid() {
    const grid = $("generalGrid");
    if (!grid) return;
    grid.innerHTML = generalBook.map((general) => {
      const active = activeGenerals.includes(general.id), unlocked = unlockedGenerals.includes(general.id) && !(gameState === "armoryStart" && general.id !== "zhaoyun");
      const equippedIdForGeneral = generalEquipment[general.id] || general.weaponId;
      const weapon = weaponBook.find((item) => item.id === equippedIdForGeneral);
      return `<button class="general-card ${active ? "active" : ""} ${!unlocked ? "locked" : ""}" data-general="${general.id}" type="button" ${!unlocked ? "disabled" : ""}>
        <span class="general-glyph">${unlocked ? general.name : "锁定"}</span><span><b>${unlocked ? general.name : "未召唤武将"}</b><small>${unlocked ? general.note : "从宝箱中获得"}</small><em>${unlocked ? `当前兵器：${weapon?.name || "未装备"} · ${equippedIdForGeneral === general.weaponId ? "专武加成" : "通用兵器"}` : "等待宝箱召唤"}</em></span>
      </button>`;
    }).join("");
    grid.querySelectorAll("[data-general]").forEach((card) => card.addEventListener("click", () => {
      const id = card.dataset.general;
      if (!unlockedGenerals.includes(id)) return;
      activeGenerals = [id];
      const general = generalBook.find((item) => item.id === id);
      const options = weaponBook.filter((weapon) => isGeneralWeapon(weapon) && weaponState[weapon.id]?.owned && (weapon.repeatable || !generalBook.some((other) => other.id !== id && generalEquipment[other.id] === weapon.id)));
      if (options.length) {
        const current = options.findIndex((weapon) => weapon.id === generalEquipment[id]);
        generalEquipment[id] = options[(current + 1 + options.length) % options.length].id;
        showToast(`${general.name} 已装备 ${weaponBook.find((weapon) => weapon.id === generalEquipment[id]).name}`);
      }
      persist(); renderWeapons(); updateHud();
    }));
  }

  function renderGeneralWeaponGrid() {
    const arsenal = $("generalWeaponGrid");
    if (!arsenal) return;
    const generalId = activeGenerals[0];
    arsenal.innerHTML = weaponBook.filter((weapon) => isGeneralWeapon(weapon)).map((weapon) => {
      const state = weaponState[weapon.id], owned = state?.owned, equipped = generalEquipment[generalId] === weapon.id;
      const quality = qualityBook[weapon.quality] || qualityBook.white;
      return `<button class="general-weapon-card ${equipped ? "active" : ""} ${owned ? "" : "locked"}" data-general-weapon="${weapon.id}" type="button" ${owned ? "" : "disabled"}><span class="general-weapon-glyph" style="--weapon-color:${weapon.color}">${owned ? weapon.glyph : "锁"}</span><span><b>${weapon.name}</b><small>${owned ? `伤害 ${effectiveDamage(weapon)} · ${weapon.repeatable ? `重复 ${state.copies || 0} 把` : "唯一专武"}` : `品质 ${quality.label} · 宝箱获得`}</small></span></button>`;
    }).join("");
    arsenal.querySelectorAll("[data-general-weapon]").forEach((card) => card.addEventListener("click", () => {
      const weaponId = card.dataset.generalWeapon, generalId = activeGenerals[0];
      if (!generalId) return;
      const weapon = weaponBook.find((item) => item.id === weaponId);
      const usedByOther = !weapon.repeatable && generalBook.some((general) => general.id !== generalId && generalEquipment[general.id] === weaponId);
      if (usedByOther) return void showToast("这把专武已经装备给其他武将，全局只能有一把");
      generalEquipment[generalId] = weaponId;
      persist(); renderWeapons(); updateHud(); showToast(`${generalBook.find((general) => general.id === generalId).name} 已装备 ${weapon.name}`);
    }));
  }

  function renderGeneralWeaponGrid() {
    const arsenal = $("generalWeaponGrid");
    if (!arsenal) return;
    const generalId = activeGenerals[0];
    arsenal.innerHTML = weaponBook.filter((weapon) => isGeneralWeapon(weapon)).map((weapon) => {
      const state = weaponState[weapon.id], owned = state?.owned, equipped = generalEquipment[generalId] === weapon.id;
      const quality = qualityBook[weapon.quality] || qualityBook.white;
      return `<button class="general-weapon-card ${equipped ? "active" : ""} ${owned ? "" : "locked"}" data-general-weapon="${weapon.id}" type="button" ${owned ? "" : "disabled"}><span class="general-weapon-glyph" style="--weapon-color:${weapon.color}">${owned ? weapon.glyph : "锁"}</span><span><b>${weapon.name}</b><small>${owned ? `伤害 ${effectiveDamage(weapon)} · ${weapon.repeatable ? `重复 ${state.copies || 0} 把` : "唯一专武"}` : `品质 ${quality.label} · 宝箱获得`}</small></span></button>`;
    }).join("");
    arsenal.querySelectorAll("[data-general-weapon]").forEach((card) => card.addEventListener("click", () => {
      const weaponId = card.dataset.generalWeapon, generalId = activeGenerals[0];
      if (!generalId) return;
      const weapon = weaponBook.find((item) => item.id === weaponId);
      const general = generalBook.find((item) => item.id === generalId);
      if (generalEquipment[generalId] === weaponId) {
        generalEquipment[generalId] = "wood";
        persist(); renderWeapons(); updateHud(); return void showToast(`${general.name} 已卸下 ${weapon.name}`);
      }
      const owner = !weapon.repeatable && generalBook.find((item) => item.id !== generalId && generalEquipment[item.id] === weaponId);
      if (owner) generalEquipment[owner.id] = "wood";
      generalEquipment[generalId] = weaponId;
      persist(); renderWeapons(); updateHud(); showToast(`${general.name} 已装备 ${weapon.name}${owner ? `，已从${owner.name}处转移` : ""}`);
    }));
  }

  function removeGeneralWeapon() {
    const generalId = activeGenerals[0];
    if (!generalId) return;
    const previous = generalEquipment[generalId];
    generalEquipment[generalId] = "wood";
    persist(); renderWeapons(); updateHud();
    showToast(`${generalBook.find((general) => general.id === generalId).name} 已卸下 ${weaponBook.find((weapon) => weapon.id === previous)?.name || "当前兵器"}`);
  }

  function renderArmoryLoadout() {
    $("armoryLoadout").innerHTML = Array.from({ length: 4 }, (_, index) => {
      const weapon = weaponBook.find((item) => item.id === loadout[index]);
      return `<button class="loadout-slot ${weapon ? "filled" : ""} ${index === 0 ? "lead" : ""}" data-loadout-slot="${index}" type="button" style="--slot-color:${weapon?.color || "#8f846d"}">
        <i>${weapon?.glyph || "+"}</i><span><b>${weapon?.name || "待选武器"}</b><small>${weapon ? `${effectiveRate(weapon).toFixed(2)}秒/发` : "点击装入当前选择"}</small></span>
      </button>`;
    }).join("");
    document.querySelectorAll("[data-loadout-slot]").forEach((slot) => slot.addEventListener("click", () => assignSelectedWeapon(Number(slot.dataset.loadoutSlot))));
  }

  function assignSelectedWeapon(index) {
    const state = weaponState[selectedWeaponId];
    if (!state?.owned) return;
    if (gameState === "armoryStart" && index > 0) return void showToast("开局只装备第一格武器，其他武器通过长腿宝箱获得");
    const existing = loadout.indexOf(selectedWeaponId);
    const previous = loadout[index] || null;
    if (existing === 0 && index !== 0 && !previous) return void showToast("首发位不能留空，请先为目标框装入武器");
    if (existing >= 0 && existing !== index) loadout[existing] = previous;
    loadout[index] = selectedWeaponId;
    loadout = loadout.slice(0, 4);
    equippedId = loadout[0] || "wood";
    weaponCooldowns = {};
    persist(); renderWeapons(); updateHud();
    showToast(`${weaponBook.find((w) => w.id === selectedWeaponId).name} 已装入${index === 0 ? "首发位" : `第 ${index + 1} 位`}`);
  }

  function renderWeaponDetail() {
    const weapon = weaponBook.find((item) => item.id === selectedWeaponId) || weaponBook[0];
    const state = weaponState[weapon.id];
    if (!state?.owned) return;
    const needed = fragmentsNeeded(weapon);
    const traits = Array.from({ length: 10 }, (_, index) => {
      const traitLevel = index + 1;
      return `<li class="${traitLevel > state.level ? "locked-trait" : ""}">Lv.${traitLevel} · ${traitLevel <= state.level ? traitForLevel(weapon, traitLevel) : "尚未解锁"}</li>`;
    }).join("");
    const rateAffix = Math.round((state.affixes?.rate || 0) * 100);
    const damageAffix = Math.round((state.affixes?.damage || 0) * 100);
    const affixItems = Object.keys(affixCatalog).filter((stat) => (state.affixes[stat] || 0) > 0)
      .map((stat) => `<li>${affixCatalog[stat].name}：${affixCatalog[stat].describe(state.affixes[stat])}</li>`).join("") || "<li>尚未获得词条</li>";
    const canUpgrade = state.level < 10 && state.fragments >= needed;
    $("weaponDetail").innerHTML = `
      <div class="detail-hero"><span class="detail-glyph" style="--detail-color:${weapon.color}">${weapon.glyph}</span><div><small>武器资料 · Lv.${state.level}/10</small><b>${weapon.name}</b><span>${weapon.note}</span></div></div>
      <div class="detail-stats"><div class="detail-stat"><small>攻击伤害</small><b>${effectiveDamage(weapon)}</b></div><div class="detail-stat"><small>攻击间隔</small><b>${effectiveRate(weapon).toFixed(2)} 秒</b></div><div class="detail-stat"><small>每轮弹体</small><b>${weapon.shots} 枚</b></div><div class="detail-stat"><small>攻击形态</small><b>${weapon.mode === "lob" ? "立体抛射" : weapon.mode === "orbit" ? "环绕" : weapon.mode === "spear" || weapon.mode === "lance" ? "实体兵器" : "直射"}</b></div></div>
      <b>已获得词条</b><ul class="affix-list">${affixItems}</ul>
      <b>等级特性</b><ul class="trait-list">${traits}</ul>
      <div class="upgrade-box"><p>升级需要碎片：${state.fragments}/${needed}${state.level >= 10 ? " · 已达到最高等级" : ""}</p><button id="upgradeWeaponButton" class="upgrade-button" type="button" ${canUpgrade ? "" : "disabled"}>${state.level >= 10 ? "已满级" : `手动升级至 Lv.${state.level + 1}`}</button></div>`;
     const quality = qualityBook[weapon.quality] || qualityBook.white;
     const qualityMark = document.createElement("div");
     qualityMark.className = "detail-quality";
     qualityMark.style.setProperty("--quality-color", quality.color);
     qualityMark.textContent = `品质：${quality.label} · 基础倍率 ×${quality.multiplier}`;
     $("weaponDetail").prepend(qualityMark);
     $("upgradeWeaponButton").addEventListener("click", upgradeSelectedWeapon);
  }

  function upgradeSelectedWeapon() {
    const weapon = weaponBook.find((item) => item.id === selectedWeaponId);
    const state = weaponState[selectedWeaponId];
    if (!weapon || !state || state.level >= 10) return;
    const needed = fragmentsNeeded(weapon);
    if (state.fragments < needed) return;
    state.fragments -= needed; state.level += 1;
    persist(); renderWeapons(); updateHud(); sound("coin"); showToast(`${weapon.name} 升至 Lv.${state.level}，解锁「${traitForLevel(weapon, state.level)}」`);
  }

  function openPaidChest(tier) {
    const supreme = tier === "supreme";
    const cost = supreme ? 8 : 3;
    if (diamonds < cost) return void ($("chestResult").textContent = `钻石不足，需要 ◆ ${cost}`);
    diamonds -= cost;
    const locked = weaponBook.filter((weapon) => !weaponState[weapon.id].owned || (isGeneralWeapon(weapon) && weapon.repeatable));
    const newWeaponChance = supreme ? .38 : .08;
    const roll = Math.random();
    let text;
    if (locked.length && roll < newWeaponChance) {
      const weapon = chooseChestWeapon(locked);
      grantNewWeapon(weapon);
      text = `${supreme ? "至尊" : "经典"}宝箱开出新武器：${weapon.name}！`;
    } else {
      const owned = weaponBook.filter((weapon) => weaponState[weapon.id].owned);
      const weapon = owned.find((item) => item.id === selectedWeaponId) || owned[0];
      const state = weaponState[weapon.id];
      const affixChance = supreme ? .62 : .32;
      if (Math.random() < affixChance) {
        const grade = supreme ? (Math.random() < .7 ? "top" : "middle") : (Math.random() < .7 ? "middle" : "low");
        const config = gradeConfig(grade);
        const stats = Object.keys(affixCatalog);
        const stat = stats[Math.floor(Math.random() * stats.length)];
        const value = affixValue(stat, grade, config);
        applyAffix(state, stat, value);
        text = `${weapon.name} 获得${config.label}「${affixCatalog[stat].name}」：${affixCatalog[stat].describe(value)}`;
      } else {
        const amount = supreme ? 8 + Math.floor(Math.random() * 6) : 3 + Math.floor(Math.random() * 4);
        state.fragments += amount;
        text = `${weapon.name} 获得碎片 ×${amount}`;
      }
    }
    $("chestResult").textContent = text; persist(); renderWeapons(); updateHud(); sound("coin");
  }

  function switchArmoryPage(page) {
    const weaponPage = $("weaponPage"), generalPage = $("generalPage");
    if (!weaponPage || !generalPage) return;
    const generals = page === "generals";
    weaponPage.hidden = generals;
    generalPage.hidden = !generals;
    $("weaponPageTab").classList.toggle("active", !generals);
    $("generalPageTab").classList.toggle("active", generals);
    renderWeapons();
  }

  function openArmory() { stateBeforeArmory = gameState; gameState = "armory"; armoryPanel.hidden = false; $("enterBattleButton").textContent = "返回战场 →"; switchArmoryPage("weapons"); updateHud(); }
  function openDaily() {
    stateBeforeArmory = gameState;
    gameState = "daily";
    startPanel.hidden = true; levelPanel.hidden = true; gameOverPanel.hidden = true; armoryPanel.hidden = true;
    $("dailyPanel").hidden = false;
    renderDaily();
  }

  function closeDaily() {
    $("dailyPanel").hidden = true;
    if (stateBeforeArmory === "menu" || stateBeforeArmory === "daily") { startPanel.hidden = false; gameState = "menu"; }
    else gameState = stateBeforeArmory;
  }

  function renderChapterGrid() {
    const grid = $("chapterGrid");
    if (!grid) return;
    grid.innerHTML = chapters.map((item, index) => {
      const unlocked = unlockedChapters.includes(index);
      const selected = selectedChapterIndex === index;
      const reward = weaponBook.find((weapon) => weapon.id === item.rewardWeaponId);
      return `<button class="chapter-card ${unlocked ? "unlocked" : "locked"} ${selected ? "selected" : ""}" data-chapter="${index}" type="button" ${unlocked ? "" : "disabled"}><span class="chapter-mark">${item.mark || "章"}</span><b>第${index + 1}章 · ${item.name}</b><small>妖王：${item.boss}</small><em>${unlocked ? `通关奖励：${reward?.name || "新武器"}` : "前置章节通关后解锁"}</em></button>`;
    }).join("");
    grid.querySelectorAll("[data-chapter]").forEach((button) => button.addEventListener("click", () => selectChapter(Number(button.dataset.chapter))));
  }

  function openChapterPanel() {
    stateBeforeArmory = gameState;
    gameState = "chapters";
    startPanel.hidden = true; levelPanel.hidden = true; gameOverPanel.hidden = true; armoryPanel.hidden = true; $("dailyPanel").hidden = true;
    $("chapterPanel").hidden = false;
    renderChapterGrid();
  }

  function closeChapterPanel() {
    $("chapterPanel").hidden = true;
    if (stateBeforeArmory === "menu" || stateBeforeArmory === "chapters") { startPanel.hidden = false; gameState = "menu"; }
    else gameState = stateBeforeArmory;
  }

  function selectChapter(index) {
    if (!unlockedChapters.includes(index)) return;
    selectedChapterIndex = index;
    level = Math.max(level, index + 1);
    persist(); renderChapterGrid(); updateHud(); showToast(`已选择第${index + 1}章`);
  }

  function claimCheckin() {
    if (daily.checkedIn) return;
    const reward = signInRewards[daily.signInDay % signInRewards.length];
    daily.checkedIn = true; daily.streak += 1; daily.signInDay = (daily.signInDay + 1) % 7;
    if (reward.kind === "diamonds") diamonds += reward.amount;
    if (reward.kind === "fragments") {
      const owned = weaponBook.find((weapon) => weaponState[weapon.id]?.owned);
      if (owned) weaponState[owned.id].fragments += reward.amount;
    }
    if (reward.kind === "weapon") {
      const weapon = weaponBook.find((item) => item.id === reward.weaponId);
      if (weapon) { weaponState[weapon.id].owned = true; weaponState[weapon.id].copies = (weaponState[weapon.id].copies || 0) + 1; }
    }
    persist(); renderDaily(); updateHud(); showToast("签到成功，获得 2 颗钻石");
    showToast(`签到成功，获得 ${reward.label}`);
  }

  function claimOnlineReward() {
    if (daily.onlineClaimed || daily.onlineSeconds < 300) return;
    daily.onlineClaimed = true; diamonds += 3;
    persist(); renderDaily(); updateHud(); showToast("在线时长奖励已领取");
  }

  function closeArmory() {
    armoryPanel.hidden = true;
    if (stateBeforeArmory === "start") { startPanel.hidden = false; gameState = "menu"; }
    else gameState = stateBeforeArmory;
  }

  function loop(time) {
    const dt = Math.min((time - lastTime) / 1000 || 0, .034); lastTime = time; update(dt); draw(); requestAnimationFrame(loop);
  }

  function setKey(event, pressed) {
    if (["ArrowLeft", "KeyA"].includes(event.code)) keys.left = pressed;
    if (["ArrowRight", "KeyD"].includes(event.code)) keys.right = pressed;
    if (["Space", "KeyJ"].includes(event.code)) { keys.shoot = pressed; if (pressed) fireReadyWeapons(); }
    if (["ArrowLeft", "ArrowRight", "Space"].includes(event.code)) event.preventDefault();
  }

  function bindHold(button, key) {
    const press = (event) => { event.preventDefault(); keys[key] = true; if (key === "shoot") fireReadyWeapons(); };
    const release = (event) => { event.preventDefault(); keys[key] = false; };
    button.addEventListener("pointerdown", press);
    ["pointerup", "pointercancel", "pointerleave"].forEach((type) => button.addEventListener(type, release));
  }

  $("startButton").addEventListener("click", openStartArmory);
  $("restartButton").addEventListener("click", () => { gameOverPanel.hidden = true; health = 4; gameState = "playing"; setupChapter(); });
  $("nextLevelButton").addEventListener("click", nextChapter);
  $("armoryButton").addEventListener("click", openArmory);
  $("weaponPageTab").addEventListener("click", () => switchArmoryPage("weapons"));
  $("generalPageTab").addEventListener("click", () => switchArmoryPage("generals"));
  $("removeGeneralWeaponButton").addEventListener("click", removeGeneralWeapon);
  $("dailyButton").addEventListener("click", openDaily);
  $("chapterButton").addEventListener("click", openChapterPanel);
  $("closeChapterButton").addEventListener("click", closeChapterPanel);
  $("closeDailyButton").addEventListener("click", closeDaily);
  $("checkinButton").addEventListener("click", claimCheckin);
  $("onlineRewardButton").addEventListener("click", claimOnlineReward);
  $("levelArmoryButton").addEventListener("click", openArmory);
  $("gameOverArmoryButton").addEventListener("click", openArmory);
  $("closeArmoryButton").addEventListener("click", closeArmory);
  $("enterBattleButton").addEventListener("click", () => {
    if (gameState === "armoryStart") {
      armoryPanel.hidden = true;
      $("enterBattleButton").textContent = "返回战场 →";
      startGame();
    } else closeArmory();
  });
  $("openClassicChestButton").addEventListener("click", () => openPaidChest("classic"));
  $("openSupremeChestButton").addEventListener("click", () => openPaidChest("supreme"));
  $("soundButton").addEventListener("click", () => { soundEnabled = !soundEnabled; $("soundButton").textContent = `声音：${soundEnabled ? "开" : "关"}`; });
  bindHold($("leftButton"), "left"); bindHold($("rightButton"), "right"); bindHold($("shootButton"), "shoot");
  window.addEventListener("keydown", (event) => setKey(event, true));
  window.addEventListener("keyup", (event) => setKey(event, false));
  window.addEventListener("blur", () => { keys.left = keys.right = keys.shoot = false; });
  window.addEventListener("resize", resize);

  resize(); renderWeapons(); renderDaily(); updateHud(); requestAnimationFrame(loop);
})();
