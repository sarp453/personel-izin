const leaveForm = document.querySelector("#leaveForm");
const formAlert = document.querySelector("#formAlert");
const adminAlert = document.querySelector("#adminAlert");
const requestsTable = document.querySelector("#requestsTable");
const emptyState = document.querySelector("#emptyState");
const refreshButton = document.querySelector("#refreshButton");
const submitButton = document.querySelector("#submitButton");
const requestSearch = document.querySelector("#requestSearch");
const statusFilter = document.querySelector("#statusFilter");
const totalCount = document.querySelector("#totalCount");
const pendingCount = document.querySelector("#pendingCount");
const approvedCount = document.querySelector("#approvedCount");
const rejectedCount = document.querySelector("#rejectedCount");

let allRequests = [];

function showAlert(element, type, message) {
  element.className = `alert alert-${type}`;
  element.textContent = message;
}

function hideAlert(element) {
  element.className = "alert d-none";
  element.textContent = "";
}

function formatDate(value) {
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function getStatusClass(status) {
  if (status === "Onaylandı") return "status-onaylandi";
  if (status === "Reddedildi") return "status-reddedildi";
  return "status-beklemede";
}

function validateDates() {
  const startInput = leaveForm.elements.baslangicTarihi;
  const endInput = leaveForm.elements.bitisTarihi;
  const start = startInput.value;
  const end = endInput.value;

  endInput.setCustomValidity("");

  if (start && end && start > end) {
    endInput.setCustomValidity("Başlangıç tarihi bitiş tarihinden sonra olamaz.");
    showAlert(formAlert, "warning", "Başlangıç tarihi bitiş tarihinden sonra olamaz.");
    return false;
  }

  return true;
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "İşlem tamamlanamadı.");
  }

  return data;
}

function updateStats(requests) {
  const counts = requests.reduce(
    (total, request) => {
      total.all += 1;

      if (request.durum === "Onaylandı") total.approved += 1;
      else if (request.durum === "Reddedildi") total.rejected += 1;
      else total.pending += 1;

      return total;
    },
    { all: 0, pending: 0, approved: 0, rejected: 0 }
  );

  totalCount.textContent = counts.all;
  pendingCount.textContent = counts.pending;
  approvedCount.textContent = counts.approved;
  rejectedCount.textContent = counts.rejected;
}

function getFilteredRequests() {
  const search = requestSearch.value.trim().toLocaleLowerCase("tr-TR");
  const status = statusFilter.value;

  return allRequests.filter((request) => {
    const matchesStatus = status === "all" || request.durum === status;
    const searchableText = [
      request.adSoyad,
      request.izinTuru,
      request.aciklama,
      request.durum,
      request.baslangicTarihi,
      request.bitisTarihi,
    ]
      .join(" ")
      .toLocaleLowerCase("tr-TR");

    return matchesStatus && (!search || searchableText.includes(search));
  });
}

function renderRequests(requests = getFilteredRequests()) {
  requestsTable.innerHTML = "";
  emptyState.classList.toggle("d-none", requests.length > 0);
  updateStats(allRequests);

  for (const request of requests) {
    const row = document.createElement("tr");
    const approveDisabled = request.durum === "Onaylandı" ? "disabled" : "";
    const rejectDisabled = request.durum === "Reddedildi" ? "disabled" : "";

    row.innerHTML = `
      <td>
        <strong>${escapeHtml(request.adSoyad)}</strong>
      </td>
      <td>${escapeHtml(request.izinTuru)}</td>
      <td>${formatDate(request.baslangicTarihi)} - ${formatDate(request.bitisTarihi)}</td>
      <td class="description-cell">${escapeHtml(request.aciklama || "-")}</td>
      <td>
        <span class="badge-status ${getStatusClass(request.durum)}">${escapeHtml(request.durum)}</span>
      </td>
      <td class="text-end">
        <div class="action-group">
          <button class="btn btn-sm btn-success" data-action="Onaylandı" data-id="${request.id}" ${approveDisabled}>Onayla</button>
          <button class="btn btn-sm btn-outline-danger" data-action="Reddedildi" data-id="${request.id}" ${rejectDisabled}>Reddet</button>
        </div>
      </td>
    `;

    requestsTable.appendChild(row);
  }
}

async function loadRequests() {
  try {
    hideAlert(adminAlert);
    allRequests = await fetchJson("/izinler");
    renderRequests();
  } catch (error) {
    showAlert(adminAlert, "danger", error.message);
  }
}

leaveForm.addEventListener("input", () => {
  validateDates();
});

leaveForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideAlert(formAlert);

  if (!validateDates() || !leaveForm.checkValidity()) {
    leaveForm.classList.add("was-validated");
    return;
  }

  const formData = new FormData(leaveForm);
  const payload = Object.fromEntries(formData.entries());

  try {
    submitButton.disabled = true;
    await fetchJson("/izin-talep", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    leaveForm.reset();
    leaveForm.classList.remove("was-validated");
    showAlert(formAlert, "success", "İzin talebiniz başarıyla oluşturuldu.");
    await loadRequests();
  } catch (error) {
    showAlert(formAlert, "danger", error.message);
  } finally {
    submitButton.disabled = false;
  }
});

requestsTable.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const id = button.dataset.id;
  const durum = button.dataset.action;

  try {
    button.disabled = true;
    await fetchJson(`/izin-durum/${id}`, {
      method: "PUT",
      body: JSON.stringify({ durum }),
    });
    await loadRequests();
  } catch (error) {
    showAlert(adminAlert, "danger", error.message);
    button.disabled = false;
  }
});

refreshButton.addEventListener("click", loadRequests);
requestSearch.addEventListener("input", () => renderRequests());
statusFilter.addEventListener("change", () => renderRequests());
document.querySelector("#yonetici-tab").addEventListener("shown.bs.tab", loadRequests);

loadRequests();
