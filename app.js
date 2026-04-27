const appState = {
  authorized: false,
  link: "",
  selectedRoom: "Гостиная",
  logs: [],
  rooms: {
    "Гостиная": { currentTemp: 21.4, targetTemp: 22.0, mode: "comfort", humidity: 43, battery: 88, signal: 84, valve: 36, scheduleEnabled: false, lastSchedule: "—" },
    "Спальня":  { currentTemp: 20.2, targetTemp: 21.0, mode: "eco",      humidity: 46, battery: 81, signal: 79, valve: 28, scheduleEnabled: false, lastSchedule: "—" },
    "Кухня":    { currentTemp: 22.1, targetTemp: 22.0, mode: "auto",     humidity: 41, battery: 76, signal: 73, valve: 22, scheduleEnabled: false, lastSchedule: "—" },
    "Детская":  { currentTemp: 21.0, targetTemp: 23.0, mode: "comfort",  humidity: 45, battery: 91, signal: 87, valve: 48, scheduleEnabled: false, lastSchedule: "—" },
    "Ванная":   { currentTemp: 23.5, targetTemp: 24.0, mode: "boost",    humidity: 54, battery: 69, signal: 71, valve: 58, scheduleEnabled: false, lastSchedule: "—" }
  }
};

const modeTitles = {
  comfort: "Комфорт",
  eco: "Эко",
  auto: "Авто",
  boost: "Буст",
  off: "Выкл"
};

const scheduleTitles = {
  morning: "Утро 22°C",
  day: "День 20°C",
  night: "Ночь 18°C"
};

function tgApp() {
  return window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
}

function currentRoom() {
  return appState.rooms[appState.selectedRoom];
}

function round1(v) {
  return Math.round(v * 10) / 10;
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function randomInt(min, max) {
  return Math.floor(min + Math.random() * (max - min + 1));
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function addLog(text) {
  const now = new Date();
  const t = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`;
  appState.logs.unshift({ time: t, text });
  appState.logs = appState.logs.slice(0, 14);
  renderLogs();
}

function validateLink(value) {
  const trimmed = value.trim();
  if (trimmed.length < 18) return "Ошибка: идентификатор слишком короткий. Проверь формат ссылки.";
  if (trimmed.length > 140) return "Ошибка: идентификатор слишком длинный. Проверь введённое значение.";
  if (!(trimmed.startsWith("http://") || trimmed.startsWith("https://"))) return "Ошибка: идентификатор должен начинаться с http:// или https://";
  const pattern = /^https?:\/\/[A-Za-z0-9._:-]+(?:\/[A-Za-z0-9._~:/?#[\]@!$&'()*+,;=%-]*)?$/;
  if (!pattern.test(trimmed)) return "Ошибка: формат идентификатора не распознан. Введи значение в формате ссылки.";
  return "";
}

function openDashboard() {
  document.getElementById("link-screen").classList.add("hidden");
  document.getElementById("dashboard-screen").classList.remove("hidden");
  renderAll();
}

function openAccessScreen() {
  document.getElementById("dashboard-screen").classList.add("hidden");
  document.getElementById("link-screen").classList.remove("hidden");
}

function simulateEnvironment() {
  const room = currentRoom();
  const delta = room.targetTemp - room.currentTemp;

  if (room.mode === "off") {
    room.valve = 0;
    room.currentTemp = round1(room.currentTemp - randomBetween(0.0, 0.2));
  } else {
    if (delta > 0) room.currentTemp = round1(room.currentTemp + Math.min(delta * 0.25, 0.4));
    else if (delta < 0) room.currentTemp = round1(room.currentTemp - Math.min(Math.abs(delta) * 0.2, 0.3));
    else room.currentTemp = round1(room.currentTemp + randomBetween(-0.1, 0.1));
    room.valve = Math.max(0, Math.min(100, Math.round(Math.abs(delta) * 24) + randomInt(5, 15)));
  }

  room.humidity = clamp(room.humidity + randomInt(-1, 1), 28, 65);
  room.signal = clamp(room.signal + randomInt(-1, 1), 55, 100);
  room.battery = clamp(room.battery - randomInt(0, 1), 15, 100);
}

function setMode(mode) {
  const room = currentRoom();
  room.mode = mode;
  if (mode === "eco") room.targetTemp = Math.min(room.targetTemp, 19.0);
  else if (mode === "boost") room.targetTemp = Math.max(room.targetTemp, 24.0);
  else if (mode === "off") room.valve = 0;
  simulateEnvironment();
  addLog(`${appState.selectedRoom}: режим изменён на «${modeTitles[mode]}»`);
  renderAll();
}

function setTargetTemp(temp) {
  const room = currentRoom();
  room.targetTemp = round1(clamp(temp, 5, 30));
  simulateEnvironment();
  addLog(`${appState.selectedRoom}: целевая температура установлена на ${room.targetTemp.toFixed(1)}°C`);
  renderAll();
}

function applySchedule(key) {
  const room = currentRoom();
  room.scheduleEnabled = true;
  room.lastSchedule = scheduleTitles[key];
  if (key === "morning") room.targetTemp = 22.0;
  if (key === "day") room.targetTemp = 20.0;
  if (key === "night") room.targetTemp = 18.0;
  simulateEnvironment();
  addLog(`${appState.selectedRoom}: применён сценарий «${room.lastSchedule}»`);
  renderAll();
}

function renderTopPanel() {
  const room = currentRoom();
  simulateEnvironment();

  document.getElementById("roomTitle").textContent = appState.selectedRoom;
  document.getElementById("currentTemp").textContent = `${room.currentTemp.toFixed(1)}°C`;
  document.getElementById("targetTemp").textContent = `${room.targetTemp.toFixed(1)}°C`;
  document.getElementById("valveValue").textContent = `${room.valve}%`;
  document.getElementById("batteryValue").textContent = `${room.battery}%`;
  document.getElementById("signalValue").textContent = `${room.signal}%`;
  document.getElementById("humidityValue").textContent = `${room.humidity}%`;
  document.getElementById("linkValue").textContent = appState.link || "не задан";
  document.getElementById("scheduleToggle").checked = room.scheduleEnabled;
}

function renderRooms() {
  const wrap = document.getElementById("roomList");
  wrap.innerHTML = "";

  Object.keys(appState.rooms).forEach((roomName) => {
    const room = appState.rooms[roomName];
    const btn = document.createElement("button");
    btn.className = "room-btn" + (roomName === appState.selectedRoom ? " active" : "");
    btn.innerHTML = `<span class="room-name">${roomName}</span><span class="room-meta">${room.currentTemp.toFixed(1)}°C / цель ${room.targetTemp.toFixed(1)}°C · ${modeTitles[room.mode]}</span>`;
    btn.addEventListener("click", () => {
      appState.selectedRoom = roomName;
      addLog(`Выбрана зона управления: ${roomName}`);
      renderAll();
    });
    wrap.appendChild(btn);
  });
}

function renderPresetButtons() {
  const room = currentRoom();
  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.classList.toggle("active", Number(btn.dataset.preset) === Math.round(room.targetTemp));
  });
}

function renderModeButtons() {
  const room = currentRoom();
  document.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === room.mode);
  });
}

function renderLogs() {
  const wrap = document.getElementById("logList");
  wrap.innerHTML = "";

  if (!appState.logs.length) {
    wrap.innerHTML = `<div class="log-item"><span class="log-time">—</span><span class="log-text">Журнал пока пуст</span></div>`;
    return;
  }

  appState.logs.forEach((item) => {
    const el = document.createElement("div");
    el.className = "log-item";
    el.innerHTML = `<span class="log-time">${item.time}</span><span class="log-text">${item.text}</span>`;
    wrap.appendChild(el);
  });
}

function renderAll() {
  renderTopPanel();
  renderRooms();
  renderPresetButtons();
  renderModeButtons();
  renderLogs();
}

function sendToChat() {
  const tg = tgApp();
  const room = currentRoom();

  const payload = {
    room: appState.selectedRoom,
    currentTemp: room.currentTemp.toFixed(1) + "°C",
    targetTemp: room.targetTemp.toFixed(1) + "°C",
    mode: modeTitles[room.mode],
    schedule: room.lastSchedule,
    link: appState.link || "не задан"
  };

  if (tg && typeof tg.sendData === "function") {
    tg.sendData(JSON.stringify(payload));
  } else {
    alert("Приложение открыто вне Telegram. Для sendData открой его из Telegram Mini App.");
  }
}

function bindEvents() {
  const gatewayInput = document.getElementById("gatewayLink");
  const errorBox = document.getElementById("accessError");

  document.getElementById("exampleBtn").addEventListener("click", () => {
    gatewayInput.value = "https://gateway.local/node/thermo-main";
    errorBox.classList.add("hidden");
  });

  document.getElementById("connectBtn").addEventListener("click", () => {
    const value = gatewayInput.value;
    const error = validateLink(value);

    if (error) {
      errorBox.textContent = error;
      errorBox.classList.remove("hidden");
      return;
    }

    appState.link = value.trim();
    appState.authorized = true;
    errorBox.classList.add("hidden");
    addLog("Идентификатор узла управления сохранён");
    openDashboard();
  });

  gatewayInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      document.getElementById("connectBtn").click();
    }
  });

  document.getElementById("changeLinkBtn").addEventListener("click", () => {
    document.getElementById("gatewayLink").value = appState.link;
    openAccessScreen();
  });

  document.getElementById("refreshBtn").addEventListener("click", () => {
    simulateEnvironment();
    addLog(`${appState.selectedRoom}: параметры обновлены`);
    renderAll();
  });

  document.querySelectorAll("[data-temp-action]").forEach((btn) => {
    btn.addEventListener("click", () => setTargetTemp(currentRoom().targetTemp + Number(btn.dataset.tempAction)));
  });

  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => setTargetTemp(Number(btn.dataset.preset)));
  });

  document.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => setMode(btn.dataset.mode));
  });

  document.querySelectorAll("[data-schedule]").forEach((btn) => {
    btn.addEventListener("click", () => applySchedule(btn.dataset.schedule));
  });

  document.getElementById("scheduleToggle").addEventListener("change", (e) => {
    currentRoom().scheduleEnabled = e.target.checked;
    addLog(`${appState.selectedRoom}: расписание ${e.target.checked ? "включено" : "выключено"}`);
    renderAll();
  });

  document.getElementById("sendToChatBtn").addEventListener("click", sendToChat);

  const tg = tgApp();
  if (tg) {
    tg.ready();
    tg.expand();
    if (tg.MainButton) {
      tg.MainButton.setText("Отправить в чат");
      tg.MainButton.show();
      tg.MainButton.onClick(sendToChat);
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  bindEvents();
  renderAll();
});