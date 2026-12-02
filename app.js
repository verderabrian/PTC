const DB_KEYS = {
  USERS: "ptcprotech_users_db",
  SESSION: "ptcprotech_active_session",
  REPORTS: "ptcprotech_reports_db",
  COUNSELING: "ptcprotech_counseling_db",
  NOTIFICATIONS: "ptcprotech_notifications_db"
};

// Default System Administrator Account
const SYSTEM_ADMIN_DEFAULT = {
  accountType: "admin",
  firstName: "PTC",
  lastName: "System Admin",
  name: "PTC System Admin",
  id: "ADMIN-001",
  email: "admin@paterostechnologicalcollege.edu.ph",
  password: "admin123",
  status: "Approved"
};

function getRecords(key, defaultValue = []) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : defaultValue;
  } catch (e) {
    return defaultValue;
  }
}

function saveRecords(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch (e) {
    showAlert("Browser storage limit reached. Please upload a smaller COR/ID file.", true);
    return false;
  }
}

function initDefaultAdmin() {
  const users = getRecords(DB_KEYS.USERS, []);
  const exists = users.some((u) => u.accountType === "admin" && u.id === SYSTEM_ADMIN_DEFAULT.id);
  if (!exists) {
    users.push(SYSTEM_ADMIN_DEFAULT);
    saveRecords(DB_KEYS.USERS, users);
  }
}

function getActiveSession() {
  return getRecords(DB_KEYS.SESSION, null);
}

function saveActiveSession(userObj) {
  if (userObj) {
    saveRecords(DB_KEYS.SESSION, userObj);
  } else {
    localStorage.removeItem(DB_KEYS.SESSION);
  }
}

function sanitizeHTML(text) {
  if (!text) return "";
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function showAlert(message, isError = false) {
  const banner = document.getElementById("alert-banner");
  banner.textContent = message;
  banner.className = isError ? "alert-banner error" : "alert-banner";
  banner.classList.remove("hidden");
  setTimeout(() => banner.classList.add("hidden"), 3800);
}

/* =========================================================================
   VIEW ROUTING & LOGIN PAGE INTERACTIONS
   ========================================================================= */
function showView(viewId) {
  [
    "view-home",
    "view-register",
    "view-student-dashboard",
    "view-services-dashboard",
    "view-admin-dashboard"
  ].forEach((id) => {
    document.getElementById(id).classList.add("hidden");
  });
  document.getElementById(viewId).classList.remove("hidden");
  window.scrollTo(0, 0);
}

function selectLoginRole(role) {
  ["student", "services", "admin"].forEach((r) => {
    document.getElementById(`role-btn-${r}`).classList.toggle("active", r === role);
    document.getElementById(`form-login-${r}`).classList.toggle("hidden", r !== role);
    document.getElementById(`err-login-${r}`).classList.add("hidden");
  });
}

function togglePasswordVisibility(inputId) {
  const field = document.getElementById(inputId);
  field.type = field.type === "password" ? "text" : "password";
}

function openRegisterView() {
  showView("view-register");
}

function backToHomeLogin() {
  showView("view-home");
}

function showForgotNotice(event) {
  if (event) event.preventDefault();
  showAlert("Please visit the PTC Guidance Office or contact System Admin to reset your password.");
}

function logoutUser() {
  saveActiveSession(null);
  showAlert("Signed out of PTCProTech.");
  showView("view-home");
}

function displayFormError(elementId, message) {
  const box = document.getElementById(elementId);
  box.textContent = message;
  box.classList.remove("hidden");
}

/* =========================================================================
   AUTHENTICATION (STUDENT, STUDENT SERVICES, SYSTEM ADMIN)
   ========================================================================= */
function handleStudentLogin(event) {
  event.preventDefault();
  document.getElementById("err-login-student").classList.add("hidden");

  const identifier = document.getElementById("login-stu-identifier").value.trim();
  const password = document.getElementById("login-stu-pass").value;

  if (!identifier || !password) {
    return displayFormError("err-login-student", "Please enter your Student ID or Email and Password.");
  }

  const users = getRecords(DB_KEYS.USERS, []);
  const account = users.find(
    (u) =>
      u.accountType === "student" &&
      (u.id === identifier.toUpperCase() || u.email.toLowerCase() === identifier.toLowerCase()) &&
      u.password === password
  );

  if (!account) {
    return displayFormError("err-login-student", "Invalid Student ID / Email or Password.");
  }
  if (account.status === "Pending") {
    return displayFormError("err-login-student", "Your registration is still Pending System Admin verification.");
  }
  if (account.status === "Rejected") {
    return displayFormError("err-login-student", "Your registration was rejected or suspended.");
  }

  saveActiveSession(account);
  event.target.reset();
  showAlert(`Welcome back, ${account.firstName || account.name}!`);
  openStudentDashboard();
}

function handleServicesLogin(event) {
  event.preventDefault();
  document.getElementById("err-login-services").classList.add("hidden");

  const role = document.getElementById("login-srv-role").value;
  const identifier = document.getElementById("login-srv-identifier").value.trim();
  const password = document.getElementById("login-srv-pass").value;

  if (!role || !identifier || !password) {
    return displayFormError("err-login-services", "Please select your role and enter your credentials.");
  }

  const users = getRecords(DB_KEYS.USERS, []);
  const account = users.find(
    (u) =>
      u.accountType === "services" &&
      u.role === role &&
      (u.id === identifier.toUpperCase() || u.email.toLowerCase() === identifier.toLowerCase()) &&
      u.password === password
  );

  if (!account) {
    return displayFormError("err-login-services", "Invalid Student Services credentials or role.");
  }
  if (account.status === "Pending") {
    return displayFormError("err-login-services", "Your personnel account is awaiting System Admin approval.");
  }
  if (account.status === "Rejected") {
    return displayFormError("err-login-services", "Your personnel account has been suspended.");
  }

  saveActiveSession(account);
  event.target.reset();
  showAlert(`Signed in as ${account.role}.`);
  openServicesDashboard();
}

function handleAdminLogin(event) {
  event.preventDefault();
  document.getElementById("err-login-admin").classList.add("hidden");

  const identifier = document.getElementById("login-adm-identifier").value.trim();
  const password = document.getElementById("login-adm-pass").value;

  const users = getRecords(DB_KEYS.USERS, []);
  const account = users.find(
    (u) =>
      u.accountType === "admin" &&
      (u.id === identifier.toUpperCase() || u.email.toLowerCase() === identifier.toLowerCase()) &&
      u.password === password
  );

  if (!account) {
    return displayFormError("err-login-admin", "Invalid System Administrator credentials.");
  }

  saveActiveSession(account);
  event.target.reset();
  showAlert("Signed in as System Administrator.");
  openAdminDashboard();
}

/* =========================================================================
   REGISTRATION (MINIMIZED STUDENT FORM + FULL SERVICES FORM)
   ========================================================================= */
let uploadedVerificationFile = null;

function switchRegisterTab(type) {
  document.getElementById("reg-tab-student").classList.toggle("active", type === "student");
  document.getElementById("reg-tab-services").classList.toggle("active", type === "services");
  document.getElementById("form-register-student").classList.toggle("hidden", type !== "student");
  document.getElementById("form-register-services").classList.toggle("hidden", type !== "services");
  document.getElementById("err-reg-student").classList.add("hidden");
  document.getElementById("err-reg-services").classList.add("hidden");
}

function handleStudentDocUpload(event) {
  const file = event.target.files[0];
  const statusEl = document.getElementById("reg-doc-status");

  if (!file) {
    uploadedVerificationFile = null;
    statusEl.textContent = "Accepted: JPG, PNG, or PDF (Required for System Admin verification)";
    return;
  }

  const sizeKB = Math.max(1, Math.round(file.size / 1024));
  const reader = new FileReader();
  reader.onload = function (e) {
    uploadedVerificationFile = {
      fileName: file.name,
      fileType: file.type || "application/octet-stream",
      fileSize: `${sizeKB} KB`,
      dataUrl: e.target.result
    };
    statusEl.textContent = `Selected: ${file.name} (${sizeKB} KB)`;
  };
  reader.readAsDataURL(file);
}

function handleStudentRegister(event) {
  event.preventDefault();
  document.getElementById("err-reg-student").classList.add("hidden");

  const firstName = document.getElementById("reg-stu-fname").value.trim();
  const lastName = document.getElementById("reg-stu-lname").value.trim();
  const studentId = document.getElementById("reg-stu-id").value.trim().toUpperCase();
  const email = document.getElementById("reg-stu-email").value.trim().toLowerCase();
  const password = document.getElementById("reg-stu-pass").value;
  const privacyChecked = document.getElementById("reg-stu-privacy").checked;

  if (!firstName || !lastName || !studentId || !email || !password) {
    return displayFormError("err-reg-student", "Please fill out all required student registration fields.");
  }
  if (!/^\d{2}[A-Z]{2,6}-\d{4}$/.test(studentId)) {
    return displayFormError("err-reg-student", "Student ID must follow the format YYCOURSE-XXXX (e.g., 26BSIT-1234).");
  }
  if (password.length < 6) {
    return displayFormError("err-reg-student", "Password must be at least 6 characters long.");
  }
  if (!uploadedVerificationFile) {
    return displayFormError("err-reg-student", "Please upload your COR or School ID for System Admin verification.");
  }
  if (!privacyChecked) {
    return displayFormError("err-reg-student", "You must agree to the Data Privacy Act (RA 10173) checkbox.");
  }

  const users = getRecords(DB_KEYS.USERS, []);
  if (users.some((u) => u.id === studentId || u.email === email)) {
    return displayFormError("err-reg-student", "That Student ID or Institutional Email is already registered.");
  }

  users.push({
    accountType: "student",
    firstName,
    lastName,
    name: `${firstName} ${lastName}`,
    id: studentId,
    email,
    password,
    verificationDoc: uploadedVerificationFile,
    privacyConsent: true,
    status: "Pending",
    registeredAt: new Date().toISOString()
  });

  if (!saveRecords(DB_KEYS.USERS, users)) return;

  event.target.reset();
  uploadedVerificationFile = null;
  document.getElementById("reg-doc-status").textContent =
    "Accepted: JPG, PNG, or PDF (Required for System Admin verification)";

  showAlert("Registration submitted! Please wait for System Admin approval.");
  selectLoginRole("student");
  showView("view-home");
}

function handleServicesRegister(event) {
  event.preventDefault();
  document.getElementById("err-reg-services").classList.add("hidden");

  const name = document.getElementById("reg-srv-name").value.trim();
  const role = document.getElementById("reg-srv-role").value;
  const personnelId = document.getElementById("reg-srv-id").value.trim().toUpperCase();
  const email = document.getElementById("reg-srv-email").value.trim().toLowerCase();
  const password = document.getElementById("reg-srv-pass").value;
  const privacyChecked = document.getElementById("reg-srv-privacy").checked;

  if (!name || !role || !personnelId || !email || !password) {
    return displayFormError("err-reg-services", "Please complete all required Student Services fields.");
  }
  if (!/^(GO|SC)-\d{3,5}$/.test(personnelId)) {
    return displayFormError("err-reg-services", "Personnel ID must follow GO-XXXX or SC-XXXX.");
  }
  if (password.length < 6) {
    return displayFormError("err-reg-services", "Password must be at least 6 characters long.");
  }
  if (!privacyChecked) {
    return displayFormError("err-reg-services", "You must agree to the Data Privacy Act (RA 10173) checkbox.");
  }

  const users = getRecords(DB_KEYS.USERS, []);
  if (users.some((u) => u.id === personnelId || u.email === email)) {
    return displayFormError("err-reg-services", "Personnel ID or Email is already registered.");
  }

  users.push({
    accountType: "services",
    name,
    role,
    id: personnelId,
    email,
    password,
    privacyConsent: true,
    status: "Pending",
    registeredAt: new Date().toISOString()
  });

  if (!saveRecords(DB_KEYS.USERS, users)) return;

  event.target.reset();
  showAlert("Personnel registration submitted! Awaiting System Admin approval.");
  selectLoginRole("services");
  showView("view-home");
}

/* =========================================================================
   STUDENT DASHBOARD & WORKFLOWS
   ========================================================================= */
let attachedIncidentEvidence = null;

function openStudentDashboard() {
  const session = getActiveSession();
  if (!session || session.accountType !== "student") return showView("view-home");

  const displayFirst = session.firstName || session.name.split(" ")[0];
  document.getElementById("stu-greeting-heading").innerHTML = `Good Morning, ${sanitizeHTML(displayFirst)}! &#128075;`;
  document.getElementById("stu-top-username").textContent = displayFirst;
  document.getElementById("stu-avatar-initial").textContent = displayFirst.charAt(0).toUpperCase();

  renderStudentReports();
  renderStudentCounseling();
  renderStudentNotifications();
  switchStudentTab("dashboard");
  showView("view-student-dashboard");
}

function switchStudentTab(tabName) {
  const titles = {
    dashboard: "Dashboard",
    "new-report": "Submit a Report",
    reports: "My Reports",
    notifications: "Notifications",
    counseling: "Safety & Help"
  };

  ["dashboard", "new-report", "reports", "notifications", "counseling"].forEach((t) => {
    document.getElementById(`stu-tab-${t}`).classList.toggle("active", t === tabName);
    document.getElementById(`stu-panel-${t}`).classList.toggle("hidden", t !== tabName);
  });

  document.getElementById("stu-topbar-title").textContent = titles[tabName] || "Student Portal";
}

function handleEvidenceUpload(event) {
  const file = event.target.files[0];
  const statusEl = document.getElementById("inc-evidence-status");
  if (!file) {
    attachedIncidentEvidence = null;
    statusEl.textContent = "(Images, Videos, or Documents)";
    return;
  }
  const sizeKB = Math.max(1, Math.round(file.size / 1024));
  attachedIncidentEvidence = { fileName: file.name, fileSize: `${sizeKB} KB` };
  statusEl.textContent = `Attached: ${file.name} (${sizeKB} KB)`;
}

function handleIncidentSubmit(event) {
  event.preventDefault();
  const session = getActiveSession();
  const reports = getRecords(DB_KEYS.REPORTS, []);
  const reportId = `#${new Date().getFullYear()}-${String(reports.length + 101).padStart(4, "0")}`;
  const selectedMode = document.querySelector('input[name="report-mode"]:checked').value;
  const isAnonymous = selectedMode === "anonymous";

  reports.unshift({
    reportId,
    isAnonymous,
    studentId: session.id,
    studentName: session.name,
    category: document.getElementById("inc-category").value,
    dateTime: document.getElementById("inc-datetime").value,
    location: document.getElementById("inc-location").value.trim(),
    description: document.getElementById("inc-description").value.trim(),
    evidence: attachedIncidentEvidence,
    status: "Pending Review",
    counselorNotes: "",
    studentUpdates: [],
    createdAt: new Date().toISOString()
  });

  saveRecords(DB_KEYS.REPORTS, reports);
  createNotification(
    session.id,
    `Incident Report ${reportId} Received`,
    isAnonymous
      ? "Your anonymous report has been forwarded to PTC Student Services."
      : "Your incident report has been forwarded to PTC Student Services."
  );

  event.target.reset();
  attachedIncidentEvidence = null;
  document.getElementById("inc-evidence-status").textContent = "(Images, Videos, or Documents)";

  showAlert(`Report ${reportId} submitted successfully.`);
  renderStudentReports();
  renderStudentNotifications();
  switchStudentTab("reports");
}

function renderStatusBadge(status) {
  if (status === "Resolved" || status === "Approved") {
    return `<span class="status-pill approved">${sanitizeHTML(status)}</span>`;
  }
  if (status === "Pending Review" || status === "Pending" || status === "Requested" || status === "More Info Requested") {
    return `<span class="status-pill pending">${sanitizeHTML(status)}</span>`;
  }
  if (status === "Rejected") {
    return `<span class="status-pill rejected">${sanitizeHTML(status)}</span>`;
  }
  return `<span class="status-pill info">${sanitizeHTML(status)}</span>`;
}

function renderStudentReports() {
  const session = getActiveSession();
  const allMine = getRecords(DB_KEYS.REPORTS, []).filter((r) => r.studentId === session.id);

  document.getElementById("stu-count-total").textContent = allMine.length;
  document.getElementById("stu-count-progress").textContent = allMine.filter((r) => r.status !== "Resolved").length;
  document.getElementById("stu-count-resolved").textContent = allMine.filter((r) => r.status === "Resolved").length;

  const query = (document.getElementById("stu-report-search")?.value || "").trim().toLowerCase();
  const filtered = query
    ? allMine.filter(
        (r) =>
          r.reportId.toLowerCase().includes(query) ||
          r.category.toLowerCase().includes(query) ||
          r.status.toLowerCase().includes(query)
      )
    : allMine;

  const tbody = document.getElementById("stu-reports-tbody");
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty-state">No incident reports found.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered
    .map((r) => {
      const dateStr = r.createdAt
        ? new Date(r.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
        : r.dateTime.split("T")[0];
      return `
        <tr>
          <td><span class="id-tag">${sanitizeHTML(r.reportId)}</span></td>
          <td>
            <strong>${sanitizeHTML(r.category)}</strong>
            ${r.isAnonymous ? `<span class="small-muted"> (Anonymous)</span>` : ""}
          </td>
          <td>${sanitizeHTML(dateStr)}</td>
          <td>${renderStatusBadge(r.status)}</td>
          <td>
            <button type="button" class="btn-outline-sm" onclick="openStudentReportModal('${sanitizeHTML(r.reportId)}')">View</button>
          </td>
        </tr>`;
    })
    .join("");
}

function openStudentReportModal(reportId) {
  const report = getRecords(DB_KEYS.REPORTS, []).find((r) => r.reportId === reportId);
  if (!report) return;

  document.getElementById("modal-stu-report-id").value = report.reportId;

  const updatesHtml =
    report.studentUpdates && report.studentUpdates.length
      ? `<div style="margin-top:10px;"><strong>Additional Updates Added:</strong><ul class="plain-list">${report.studentUpdates
          .map((u) => `<li>${sanitizeHTML(u.text)} <span class="small-muted">(${new Date(u.timestamp).toLocaleString()})</span></li>`)
          .join("")}</ul></div>`
      : "";

  document.getElementById("modal-stu-report-body").innerHTML = `
    <div class="record-top">
      <strong>${sanitizeHTML(report.reportId)} — ${sanitizeHTML(report.category)}</strong>
      ${renderStatusBadge(report.status)}
    </div>
    <p><strong>Location:</strong> ${sanitizeHTML(report.location)}</p>
    <p><strong>Description:</strong> ${sanitizeHTML(report.description)}</p>
    ${report.evidence ? `<p><strong>Evidence Attached:</strong> ${sanitizeHTML(report.evidence.fileName)} (${sanitizeHTML(report.evidence.fileSize)})</p>` : ""}
    ${report.counselorNotes ? `<div class="counselor-note-box"><strong>Guidance / Student Services Note:</strong> ${sanitizeHTML(report.counselorNotes)}</div>` : ""}
    ${updatesHtml}
  `;

  openModal("modal-stu-report");
}

function handleStudentAddUpdate(event) {
  event.preventDefault();
  const reportId = document.getElementById("modal-stu-report-id").value;
  const noteText = document.getElementById("modal-stu-new-note").value.trim();

  const reports = getRecords(DB_KEYS.REPORTS, []);
  const idx = reports.findIndex((r) => r.reportId === reportId);
  if (idx !== -1) {
    if (!reports[idx].studentUpdates) reports[idx].studentUpdates = [];
    reports[idx].studentUpdates.push({
      text: noteText,
      timestamp: new Date().toISOString()
    });
    saveRecords(DB_KEYS.REPORTS, reports);
  }

  document.getElementById("modal-stu-new-note").value = "";
  closeModal("modal-stu-report");
  showAlert("Additional information added to your report.");
  renderStudentReports();
}

function handleCounselingSubmit(event) {
  event.preventDefault();
  const session = getActiveSession();
  const list = getRecords(DB_KEYS.COUNSELING, []);

  list.unshift({
    id: `CONS-${Date.now().toString().slice(-5)}`,
    studentId: session.id,
    studentName: session.name,
    topic: document.getElementById("cons-topic").value,
    date: document.getElementById("cons-date").value,
    mode: document.getElementById("cons-mode").value,
    notes: document.getElementById("cons-notes").value.trim(),
    status: "Requested",
    counselorReply: ""
  });

  saveRecords(DB_KEYS.COUNSELING, list);
  event.target.reset();
  showAlert("Counseling request submitted.");
  renderStudentCounseling();
}

function renderStudentCounseling() {
  const session = getActiveSession();
  const mine = getRecords(DB_KEYS.COUNSELING, []).filter((c) => c.studentId === session.id);
  const container = document.getElementById("stu-counseling-container");

  if (!mine.length) {
    container.innerHTML = `<div class="empty-state">No counseling requests submitted yet.</div>`;
    return;
  }

  container.innerHTML = mine
    .map(
      (c) => `
      <div class="record-item">
        <div class="record-top">
          <strong>${sanitizeHTML(c.topic)}</strong>
          ${renderStatusBadge(c.status === "Confirmed" ? "Approved" : "Pending")}
        </div>
        <div class="small-muted">${sanitizeHTML(c.date)} | ${sanitizeHTML(c.mode)}</div>
        ${c.counselorReply ? `<div class="counselor-note-box">${sanitizeHTML(c.counselorReply)}</div>` : ""}
      </div>`
    )
    .join("");
}

function createNotification(studentId, title, message) {
  const list = getRecords(DB_KEYS.NOTIFICATIONS, []);
  list.unshift({
    studentId,
    title,
    message,
    read: false,
    timestamp: new Date().toISOString()
  });
  saveRecords(DB_KEYS.NOTIFICATIONS, list);
}

function renderStudentNotifications() {
  const session = getActiveSession();
  const mine = getRecords(DB_KEYS.NOTIFICATIONS, []).filter((n) => n.studentId === session.id);
  const unreadCount = mine.filter((n) => !n.read).length;

  const badge = document.getElementById("stu-notif-badge");
  if (badge) {
    if (unreadCount > 0) {
      badge.textContent = unreadCount;
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  }

  const container = document.getElementById("stu-notifications-container");
  if (!mine.length) {
    container.innerHTML = `<div class="empty-state">No notifications yet.</div>`;
    return;
  }

  container.innerHTML = mine
    .map(
      (n) => `
      <div class="record-item">
        <strong>${sanitizeHTML(n.title)}</strong>
        <p style="margin:4px 0 0;">${sanitizeHTML(n.message)}</p>
      </div>`
    )
    .join("");
}

function markAllNotificationsRead() {
  const session = getActiveSession();
  const list = getRecords(DB_KEYS.NOTIFICATIONS, []);
  list.forEach((n) => {
    if (n.studentId === session.id) n.read = true;
  });
  saveRecords(DB_KEYS.NOTIFICATIONS, list);
  renderStudentNotifications();
}

/* =========================================================================
   STUDENT SERVICES DASHBOARD
   ========================================================================= */
function openServicesDashboard() {
  const session = getActiveSession();
  if (!session || session.accountType !== "services") return showView("view-home");

  document.getElementById("srv-dash-name").textContent = session.name;
  document.getElementById("srv-dash-role").textContent = session.role;
  document.getElementById("srv-dash-id").textContent = session.id;

  renderServicesDashboard();
  switchServicesTab("reports");
  showView("view-services-dashboard");
}

function switchServicesTab(tabName) {
  ["reports", "counseling", "guidelines"].forEach((t) => {
    document.getElementById(`srv-tab-${t}`).classList.toggle("active", t === tabName);
    document.getElementById(`srv-panel-${t}`).classList.toggle("hidden", t !== tabName);
  });
}

function renderServicesDashboard() {
  const reports = getRecords(DB_KEYS.REPORTS, []);
  const filter = document.getElementById("srv-status-filter").value;
  const pendingReportsCount = reports.filter((r) => r.status === "Pending Review").length;

  document.getElementById("srv-count-total").textContent = reports.length;
  document.getElementById("srv-count-pending").textContent = pendingReportsCount;
  document.getElementById("srv-count-active").textContent = reports.filter((r) =>
    ["Under Investigation", "Referred to Guidance", "More Info Requested"].includes(r.status)
  ).length;
  document.getElementById("srv-count-resolved").textContent = reports.filter((r) => r.status === "Resolved").length;

  const repBadge = document.getElementById("srv-pending-badge");
  if (pendingReportsCount > 0) {
    repBadge.textContent = pendingReportsCount;
    repBadge.classList.remove("hidden");
  } else {
    repBadge.classList.add("hidden");
  }

  const filtered = filter === "ALL" ? reports : reports.filter((r) => r.status === filter);
  const reportsEl = document.getElementById("srv-reports-container");

  if (!filtered.length) {
    reportsEl.innerHTML = `<div class="empty-state">No incident reports match the selected filter.</div>`;
  } else {
    reportsEl.innerHTML = filtered
      .map(
        (r) => `
        <div class="record-item">
          <div class="record-top">
            <div>
              <span class="id-tag">${sanitizeHTML(r.reportId)}</span> —
              <strong>${sanitizeHTML(r.category)}</strong>
            </div>
            ${renderStatusBadge(r.status)}
          </div>
          <div class="small-muted">
            ${r.isAnonymous ? "Submitted Anonymously (Identity Protected)" : `Student: <strong>${sanitizeHTML(r.studentName)} (${sanitizeHTML(r.studentId)})</strong>`}
          </div>
          <p style="margin:6px 0;">${sanitizeHTML(r.description)}</p>
          ${r.counselorNotes ? `<div class="counselor-note-box"><strong>Counselor Note:</strong> ${sanitizeHTML(r.counselorNotes)}</div>` : ""}
          <div class="record-bottom">
            <span>${sanitizeHTML(r.location)} | ${sanitizeHTML(r.dateTime.replace("T", " "))}</span>
            <button type="button" class="btn-primary-sm" onclick="openServicesReviewModal('${sanitizeHTML(r.reportId)}')">Review Case</button>
          </div>
        </div>`
      )
      .join("");
  }

  const counseling = getRecords(DB_KEYS.COUNSELING, []);
  const pendingConsCount = counseling.filter((c) => c.status === "Requested").length;
  const consBadge = document.getElementById("srv-cons-badge");
  if (pendingConsCount > 0) {
    consBadge.textContent = pendingConsCount;
    consBadge.classList.remove("hidden");
  } else {
    consBadge.classList.add("hidden");
  }

  const consEl = document.getElementById("srv-counseling-container");
  if (!counseling.length) {
    consEl.innerHTML = `<div class="empty-state">No student counseling requests yet.</div>`;
  } else {
    consEl.innerHTML = counseling
      .map(
        (c) => `
        <div class="record-item">
          <div class="record-top">
            <strong>${sanitizeHTML(c.studentName)} (${sanitizeHTML(c.studentId)})</strong>
            ${renderStatusBadge(c.status === "Confirmed" ? "Approved" : "Pending")}
          </div>
          <p style="margin:4px 0;"><strong>Topic:</strong> ${sanitizeHTML(c.topic)} — ${sanitizeHTML(c.date)} (${sanitizeHTML(c.mode)})</p>
          ${c.notes ? `<p class="small-muted">Notes: ${sanitizeHTML(c.notes)}</p>` : ""}
          ${
            c.status === "Requested"
              ? `<button type="button" class="btn-primary-sm" onclick="approveCounseling('${sanitizeHTML(c.id)}')" style="margin-top:8px;">Confirm Session</button>`
              : `<div class="counselor-note-box">${sanitizeHTML(c.counselorReply)}</div>`
          }
        </div>`
      )
      .join("");
  }
}

function openServicesReviewModal(reportId) {
  const report = getRecords(DB_KEYS.REPORTS, []).find((r) => r.reportId === reportId);
  if (!report) return;

  document.getElementById("modal-srv-report-id").value = report.reportId;
  document.getElementById("modal-srv-status").value = report.status;
  document.getElementById("modal-srv-notes").value = report.counselorNotes || "";

  const studentLabel = report.isAnonymous
    ? "Anonymous Student (Identity Hidden)"
    : `${sanitizeHTML(report.studentName)} (${sanitizeHTML(report.studentId)})`;

  document.getElementById("modal-srv-review-body").innerHTML = `
    <p><strong>Report ID:</strong> ${sanitizeHTML(report.reportId)} | <strong>Category:</strong> ${sanitizeHTML(report.category)}</p>
    <p><strong>Submitted By:</strong> ${studentLabel}</p>
    <p><strong>Location &amp; Date:</strong> ${sanitizeHTML(report.location)} (${sanitizeHTML(report.dateTime.replace("T", " "))})</p>
    <p><strong>Description:</strong> ${sanitizeHTML(report.description)}</p>
    ${report.evidence ? `<p><strong>Evidence Attachment:</strong> ${sanitizeHTML(report.evidence.fileName)} (${sanitizeHTML(report.evidence.fileSize)})</p>` : ""}
  `;

  openModal("modal-srv-review");
}

function handleServicesReviewSubmit(event) {
  event.preventDefault();
  const session = getActiveSession();
  const reportId = document.getElementById("modal-srv-report-id").value;
  const newStatus = document.getElementById("modal-srv-status").value;
  const notes = document.getElementById("modal-srv-notes").value.trim();

  const reports = getRecords(DB_KEYS.REPORTS, []);
  const idx = reports.findIndex((r) => r.reportId === reportId);
  if (idx !== -1) {
    reports[idx].status = newStatus;
    reports[idx].counselorNotes = notes;
    saveRecords(DB_KEYS.REPORTS, reports);

    createNotification(
      reports[idx].studentId,
      `Report ${reportId} Status: ${newStatus}`,
      notes || `Your report status was updated by ${session.name} (${session.role}).`
    );
  }

  closeModal("modal-srv-review");
  showAlert(`Incident report ${reportId} updated.`);
  renderServicesDashboard();
}

function approveCounseling(consId) {
  const session = getActiveSession();
  const list = getRecords(DB_KEYS.COUNSELING, []);
  const idx = list.findIndex((c) => c.id === consId);
  if (idx !== -1) {
    list[idx].status = "Confirmed";
    list[idx].counselorReply = `Confirmed by ${session.name} (${session.role}).`;
    saveRecords(DB_KEYS.COUNSELING, list);
    createNotification(list[idx].studentId, "Counseling Request Confirmed", list[idx].counselorReply);
  }
  showAlert("Counseling session confirmed.");
  renderServicesDashboard();
}

/* =========================================================================
   SYSTEM ADMIN DASHBOARD (USER & COR/ID VERIFICATION)
   ========================================================================= */
let activeAdminFilter = "ALL";

function openAdminDashboard() {
  const session = getActiveSession();
  if (!session || session.accountType !== "admin") return showView("view-home");

  document.getElementById("adm-dash-name").textContent = session.name;
  document.getElementById("adm-dash-id").textContent = session.id;
  switchAdminFilterTab("ALL");
  showView("view-admin-dashboard");
}

function switchAdminFilterTab(filterValue) {
  activeAdminFilter = filterValue;

  ["ALL", "Pending", "Approved", "Rejected"].forEach((key) => {
    document.getElementById(`adm-tab-${key}`).classList.toggle("active", key === filterValue);
  });

  const headingMap = {
    ALL: "All Registered Students & Student Services Personnel",
    Pending: "Accounts Pending Verification",
    Approved: "Approved & Verified Accounts",
    Rejected: "Rejected / Suspended Accounts"
  };
  document.getElementById("adm-table-heading").textContent = headingMap[filterValue] || headingMap.ALL;
  renderAdminDashboard();
}

function renderAdminDashboard() {
  const users = getRecords(DB_KEYS.USERS, []).filter((u) => u.accountType !== "admin");
  const pendingCount = users.filter((u) => u.status === "Pending").length;

  document.getElementById("adm-count-total").textContent = users.length;
  document.getElementById("adm-count-pending").textContent = pendingCount;
  document.getElementById("adm-count-approved").textContent = users.filter((u) => u.status === "Approved").length;
  document.getElementById("adm-count-rejected").textContent = users.filter((u) => u.status === "Rejected").length;

  const badge = document.getElementById("adm-pending-badge");
  if (pendingCount > 0) {
    badge.textContent = pendingCount;
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }

  const filtered = activeAdminFilter === "ALL" ? users : users.filter((u) => u.status === activeAdminFilter);
  const tbody = document.getElementById("adm-users-tbody");

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-state">No registered accounts found in this category.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered
    .map((u) => {
      const roleLabel = u.accountType === "student" ? "Student" : u.role;
      return `
        <tr>
          <td><span class="id-tag">${sanitizeHTML(u.id)}</span></td>
          <td><strong>${sanitizeHTML(u.name)}</strong></td>
          <td>${sanitizeHTML(roleLabel)}</td>
          <td>${sanitizeHTML(u.email)}</td>
          <td>${renderStatusBadge(u.status)}</td>
          <td>
            <div class="action-btn-group">
              <button type="button" class="btn-outline-sm" onclick="openAdminInspectModal('${sanitizeHTML(u.id)}')">
                View Details &amp; COR/ID
              </button>
              ${
                u.status !== "Approved"
                  ? `<button type="button" class="btn-primary-sm" onclick="changeUserStatus('${sanitizeHTML(u.id)}', 'Approved')">Approve</button>`
                  : ""
              }
              ${
                u.status !== "Rejected"
                  ? `<button type="button" class="btn-danger-sm" onclick="changeUserStatus('${sanitizeHTML(u.id)}', 'Rejected')">Reject</button>`
                  : ""
              }
            </div>
          </td>
        </tr>`;
    })
    .join("");
}

function openAdminInspectModal(userId) {
  const user = getRecords(DB_KEYS.USERS, []).find((u) => u.id === userId);
  if (!user) return;

  const isStudent = user.accountType === "student";
  const regDate = user.registeredAt ? new Date(user.registeredAt).toLocaleString() : "Recorded";

  let docSectionHtml = "";
  if (isStudent && user.verificationDoc) {
    const doc = user.verificationDoc;
    const isPdf = (doc.fileType && doc.fileType.includes("pdf")) || doc.fileName.toLowerCase().endsWith(".pdf");

    if (doc.dataUrl && isPdf) {
      docSectionHtml = `
        <div class="doc-viewer-box">
          <strong>Uploaded COR / School ID (PDF):</strong> ${sanitizeHTML(doc.fileName)} (${sanitizeHTML(doc.fileSize)})
          <iframe src="${doc.dataUrl}" title="Student Verification Document"></iframe>
        </div>`;
    } else if (doc.dataUrl) {
      docSectionHtml = `
        <div class="doc-viewer-box">
          <strong>Uploaded COR / School ID Photo:</strong> ${sanitizeHTML(doc.fileName)} (${sanitizeHTML(doc.fileSize)})
          <img src="${doc.dataUrl}" alt="Student Verification Document" />
        </div>`;
    }
  } else {
    docSectionHtml = `
      <div class="doc-viewer-box">
        <strong>Personnel ID Verification:</strong> ${sanitizeHTML(user.id)} — ${sanitizeHTML(user.role)}
      </div>`;
  }

  document.getElementById("modal-adm-inspect-body").innerHTML = `
    <table class="clean-table">
      <tbody>
        <tr><th style="width:36%;">Verification Status</th><td>${renderStatusBadge(user.status)}</td></tr>
        <tr><th>Account Role</th><td>${isStudent ? "Student" : sanitizeHTML(user.role)}</td></tr>
        <tr><th>Full Name</th><td><strong>${sanitizeHTML(user.name)}</strong></td></tr>
        <tr><th>${isStudent ? "Student ID Number" : "Personnel ID Number"}</th><td><span class="id-tag">${sanitizeHTML(user.id)}</span></td></tr>
        <tr><th>PTC Institutional Email</th><td>${sanitizeHTML(user.email)}</td></tr>
        <tr><th>Data Privacy Act (RA 10173)</th><td>${user.privacyConsent ? "Consented &amp; Agreed" : "Agreed"}</td></tr>
        <tr><th>Date &amp; Time Registered</th><td>${sanitizeHTML(regDate)}</td></tr>
      </tbody>
    </table>
    ${docSectionHtml}
  `;

  document.getElementById("modal-adm-inspect-actions").innerHTML = `
    <button type="button" class="btn-outline-sm" onclick="closeModal('modal-adm-inspect')">Close</button>
    ${
      user.status !== "Rejected"
        ? `<button type="button" class="btn-danger-sm" onclick="changeUserStatus('${sanitizeHTML(user.id)}', 'Rejected'); closeModal('modal-adm-inspect');">Reject / Suspend</button>`
        : ""
    }
    ${
      user.status !== "Approved"
        ? `<button type="button" class="btn-primary-sm" onclick="changeUserStatus('${sanitizeHTML(user.id)}', 'Approved'); closeModal('modal-adm-inspect');">Approve Account</button>`
        : ""
    }
  `;

  openModal("modal-adm-inspect");
}

function changeUserStatus(userId, newStatus) {
  const users = getRecords(DB_KEYS.USERS, []);
  const idx = users.findIndex((u) => u.id === userId);
  if (idx !== -1) {
    users[idx].status = newStatus;
    saveRecords(DB_KEYS.USERS, users);
    showAlert(`Account ${userId} updated to ${newStatus}.`);
    renderAdminDashboard();
  }
}

function openModal(modalId) {
  document.getElementById(modalId).classList.remove("hidden");
}

function closeModal(modalId) {
  document.getElementById(modalId).classList.add("hidden");
}

/* =========================================================================
   INITIALIZE APPLICATION
   ========================================================================= */
window.addEventListener("DOMContentLoaded", () => {
  initDefaultAdmin();

  const session = getActiveSession();
  if (!session) {
    showView("view-home");
  } else if (session.accountType === "student") {
    openStudentDashboard();
  } else if (session.accountType === "services") {
    openServicesDashboard();
  } else if (session.accountType === "admin") {
    openAdminDashboard();
  }
});