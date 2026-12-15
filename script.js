// =========================================================================
// 1. CONFIGURAÇÃO INICIAL E ELEMENTOS DO DOM
// =========================================================================
const autoListEl = document.getElementById("auto-progress-list");
const customListEl = document.getElementById("custom-progress-list");
const emptyMsgEl = document.getElementById("empty-message");

const btnToggleForm = document.getElementById("btn-toggle-form");
const btnCancelForm = document.getElementById("btn-cancel-form");
const eventForm = document.getElementById("custom-event-form");
const btnLogin = document.getElementById("btn-login");

// Carrega eventos guardados no navegador (na próxima etapa ligaremos ao Supabase)
let customEvents = JSON.parse(localStorage.getItem("pap_custom_events")) || [];

// =========================================================================
// 2. CÁLCULO DOS CONTADORES AUTOMÁTICOS (ESTILO NEAL.FUN)
// =========================================================================
function getNextAnnualDate(month, day) {
  const now = new Date();
  let year = now.getFullYear();
  let target = new Date(year, month - 1, day, 0, 0, 0);

  // Se a data deste ano já passou, aponta para o próximo ano
  if (now >= target) {
    target = new Date(year + 1, month - 1, day, 0, 0, 0);
  }
  const start = new Date(target.getFullYear() - 1, month - 1, day, 0, 0, 0);
  return { start, target };
}

function getAutomaticItems() {
  const now = new Date();

  // Próximo minuto
  const startMinute = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes(), 0, 0);
  const endMinute = new Date(startMinute.getTime() + 60 * 1000);

  // Próxima hora
  const startHour = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), 0, 0, 0);
  const endHour = new Date(startHour.getTime() + 60 * 60 * 1000);

  // Próximo dia
  const startDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);

  // Próximo mês
  const startMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const endMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0, 0);

  // Próximo ano
  const startYear = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
  const endYear = new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0, 0);

  // Datas anuais fixas (como no exemplo)
  const valentines = getNextAnnualDate(2, 14);
  const stPatricks = getNextAnnualDate(3, 17);
  const christmas = getNextAnnualDate(12, 25);

  return [
    { id: "auto-min", icon: "🕒", title: "Next minute", start: startMinute, target: endMinute, unit: "seconds" },
    { id: "auto-hour", icon: "🕒", title: "Next hour", start: startHour, target: endHour, unit: "minutes" },
    { id: "auto-day", icon: "🌅", title: "Next day", start: startDay, target: endDay, unit: "hours" },
    { id: "auto-month", icon: "📅", title: "Next month", start: startMonth, target: endMonth, unit: "days" },
    { id: "auto-year", icon: "🎆", title: "Next year", start: startYear, target: endYear, unit: "days" },
    { id: "auto-val", icon: "💑", title: "Next Valentine's Day", start: valentines.start, target: valentines.target, unit: "days" },
    { id: "auto-stp", icon: "🍀", title: "Next Saint Patrick's Day", start: stPatricks.start, target: stPatricks.target, unit: "days" },
    { id: "auto-xmas", icon: "🎄", title: "Next Christmas", start: christmas.start, target: christmas.target, unit: "days" }
  ];
}

// =========================================================================
// 3. FORMATAÇÃO DO TEMPO RESTANTE E PERCENTAGEM
// =========================================================================
function calculateProgress(start, target, preferredUnit = "auto") {
  const now = new Date();
  const totalDuration = target - start;
  const elapsed = now - start;
  const remaining = target - now;

  if (remaining <= 0) {
    return { percent: 100, label: "Chegou o dia! 🎉", done: true };
  }

  let percent = (elapsed / totalDuration) * 100;
  percent = Math.max(0, Math.min(100, percent));

  const seconds = Math.ceil(remaining / 1000);
  const minutes = Math.ceil(remaining / (1000 * 60));
  const hours = Math.ceil(remaining / (1000 * 60 * 60));
  const days = Math.ceil(remaining / (1000 * 60 * 60 * 24));

  let label = "";
  if (preferredUnit === "seconds" || seconds < 60) {
    label = `${seconds} ${seconds === 1 ? "second" : "seconds"} left`;
  } else if (preferredUnit === "minutes" || minutes < 60) {
    label = `${minutes} ${minutes === 1 ? "minute" : "minutes"} left`;
  } else if (preferredUnit === "hours" || hours < 24) {
    label = `${hours} ${hours === 1 ? "hour" : "hours"} left`;
  } else {
    label = `${days} ${days === 1 ? "day" : "days"} left`;
  }

  return { percent, label, done: false };
}

// =========================================================================
// 4. DESENHAR E ATUALIZAR AS BARRAS NO ECRÃ
// =========================================================================
function createBarHTML(item, progress, isCustom = false) {
  const deleteButton = isCustom
    ? `<button class="btn-delete" onclick="deleteCustomEvent('${item.id}')" title="Apagar data">✕</button>`
    : "";

  return `
    <div class="progress-item" id="item-${item.id}">
      <div class="progress-info">
        <div class="progress-label">
          <span class="progress-icon">${item.icon}</span>
          <span>${item.title}</span>
        </div>
        <div class="progress-right">
          <span class="time-left" id="label-${item.id}">${progress.label}</span>
          ${deleteButton}
        </div>
      </div>
      <div class="progress-track">
        <div 
          class="progress-fill ${progress.done ? "completed" : ""}" 
          id="bar-${item.id}" 
          style="width: ${progress.percent.toFixed(2)}%">
        </div>
      </div>
    </div>
  `;
}

// Renderiza a estrutura inicial uma vez
function renderInitialLists() {
  const autoItems = getAutomaticItems();
  autoListEl.innerHTML = autoItems
    .map((item) => createBarHTML(item, calculateProgress(item.start, item.target, item.unit), false))
    .join("");

  renderCustomList();
}

function renderCustomList() {
  if (customEvents.length === 0) {
    emptyMsgEl.classList.remove("hidden");
    // Remove apenas os itens antigos mantendo a mensagem vazia
    const existingItems = customListEl.querySelectorAll(".progress-item");
    existingItems.forEach((el) => el.remove());
    return;
  }

  emptyMsgEl.classList.add("hidden");
  const html = customEvents
    .map((ev) => {
      const start = new Date(ev.createdAt);
      const target = new Date(ev.targetDate);
      const progress = calculateProgress(start, target, "auto");
      return createBarHTML(ev, progress, true);
    })
    .join("");

  // Mantém a mensagem escondida e atualiza os cartões
  customListEl.innerHTML = `<p id="empty-message" class="empty-text hidden">Ainda não adicionaste nenhuma data personalizada.</p>` + html;
}

// Atualiza apenas a largura das barras e os textos a cada 250ms (sem piscar o ecrã)
function updateAllBars() {
  const autoItems = getAutomaticItems();
  autoItems.forEach((item) => {
    const progress = calculateProgress(item.start, item.target, item.unit);
    const barEl = document.getElementById(`bar-${item.id}`);
    const labelEl = document.getElementById(`label-${item.id}`);
    if (barEl && labelEl) {
      barEl.style.width = `${progress.percent.toFixed(2)}%`;
      labelEl.textContent = progress.label;
    }
  });

  customEvents.forEach((ev) => {
    const start = new Date(ev.createdAt);
    const target = new Date(ev.targetDate);
    const progress = calculateProgress(start, target, "auto");
    const barEl = document.getElementById(`bar-${ev.id}`);
    const labelEl = document.getElementById(`label-${ev.id}`);
    if (barEl && labelEl) {
      barEl.style.width = `${progress.percent.toFixed(2)}%`;
      labelEl.textContent = progress.label;
      if (progress.done) barEl.classList.add("completed");
    }
  });
}

// =========================================================================
// 5. EVENTOS DO FORMULÁRIO E BOTÕES
// =========================================================================
btnToggleForm.addEventListener("click", () => {
  eventForm.classList.toggle("hidden");
});

btnCancelForm.addEventListener("click", () => {
  eventForm.classList.add("hidden");
  eventForm.reset();
});

eventForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const icon = document.getElementById("event-icon").value.trim() || "📅";
  const title = document.getElementById("event-title").value.trim();
  const targetDate = document.getElementById("event-date").value;

  if (!title || !targetDate) return;

  const newEvent = {
    id: "custom-" + Date.now(),
    icon: icon,
    title: title,
    createdAt: new Date().toISOString(),
    targetDate: new Date(targetDate).toISOString()
  };

  customEvents.push(newEvent);
  localStorage.setItem("pap_custom_events", JSON.stringify(customEvents));

  renderCustomList();
  eventForm.reset();
  document.getElementById("event-icon").value = "🎯";
  eventForm.classList.add("hidden");
});

window.deleteCustomEvent = function (id) {
  customEvents = customEvents.filter((ev) => ev.id !== id);
  localStorage.setItem("pap_custom_events", JSON.stringify(customEvents));
  renderCustomList();
};

btnLogin.addEventListener("click", () => {
  alert("Próxima etapa: Ligar este botão ao sistema de Login e Base de Dados no Supabase!");
});

// Arranca a aplicação
renderInitialLists();
setInterval(updateAllBars, 250);
