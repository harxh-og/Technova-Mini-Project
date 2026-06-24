// ═══════════════════════════════════════════════════════════
//  app.js  –  CloudNotes main application logic
//  Handles: Auth, CRUD notes, UI state, search, tags
// ═══════════════════════════════════════════════════════════

import { auth, db } from "./firebase-config.js";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// ─── App State ───────────────────────────────────────────────
let currentUser   = null;
let allNotes      = [];          // Full notes array from Firestore
let filteredNotes = [];          // What's currently displayed
let editingNoteId = null;        // ID of note being edited (null = new)
let deleteNoteId  = null;        // ID of note pending deletion
let activeTag     = "all";       // Currently selected tag filter
let currentView   = "grid";      // 'grid' | 'list'
let notesListener = null;        // Firestore real-time listener unsubscribe fn

// ═══════════════════════════════════════════════════════════
//  AUTH: Listen for login/logout state changes
// ═══════════════════════════════════════════════════════════
onAuthStateChanged(auth, (user) => {
  if (user) {
    currentUser = user;
    showApp();
    setupUserUI();
    listenToNotes();         // Start real-time sync
  } else {
    currentUser = null;
    showAuthScreen();
    if (notesListener) notesListener();  // Unsubscribe listener
  }
});

// ─── Show / Hide screens ─────────────────────────────────────
function showApp()        { hide("auth-screen"); show("app-screen"); }
function showAuthScreen() { show("auth-screen"); hide("app-screen"); }

function setupUserUI() {
  const name  = currentUser.displayName || "User";
  const email = currentUser.email || "";
  setText("user-name-display",  name);
  setText("user-email-display", email);
  setText("user-avatar",        name.charAt(0).toUpperCase());
}

// ─── Auth: Sign Up ────────────────────────────────────────────
window.signupUser = async function () {
  const name     = val("signup-name").trim();
  const email    = val("signup-email").trim();
  const password = val("signup-password");

  if (!name || !email || !password) return showError("signup-error", "Please fill in all fields.");
  if (password.length < 6)          return showError("signup-error", "Password must be at least 6 characters.");

  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    hideError("signup-error");
    showToast("Account created! Welcome 🎉", "success");
  } catch (e) {
    showError("signup-error", friendlyError(e.code));
  }
};

// ─── Auth: Login ─────────────────────────────────────────────
window.loginUser = async function () {
  const email    = val("login-email").trim();
  const password = val("login-password");

  if (!email || !password) return showError("login-error", "Please enter your email and password.");

  try {
    await signInWithEmailAndPassword(auth, email, password);
    hideError("login-error");
    showToast("Welcome back! ☁️", "success");
  } catch (e) {
    showError("login-error", friendlyError(e.code));
  }
};

// ─── Auth: Logout ────────────────────────────────────────────
window.logoutUser = async function () {
  await signOut(auth);
  allNotes = [];
  showToast("Logged out successfully.", "success");
};

// ─── Auth Tab Toggle ─────────────────────────────────────────
window.showLogin = function () {
  show("login-form"); hide("signup-form");
  document.getElementById("tab-login").classList.add("active");
  document.getElementById("tab-signup").classList.remove("active");
};

window.showSignup = function () {
  hide("login-form"); show("signup-form");
  document.getElementById("tab-signup").classList.add("active");
  document.getElementById("tab-login").classList.remove("active");
};

// ═══════════════════════════════════════════════════════════
//  FIRESTORE: Real-time listener for notes
// ═══════════════════════════════════════════════════════════
function listenToNotes() {
  const q = query(
    collection(db, "notes"),
    where("uid", "==", currentUser.uid),
    orderBy("createdAt", "desc")
  );

  // onSnapshot fires immediately AND on every future change
  notesListener = onSnapshot(q, (snapshot) => {
    allNotes = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    applyFilters();
    renderTagsSidebar();
    updateSyncStatus("synced");
  }, (err) => {
    console.error("Firestore listener error:", err);
    updateSyncStatus("error");
  });
}

// ═══════════════════════════════════════════════════════════
//  NOTES CRUD
// ═══════════════════════════════════════════════════════════

// ─── Open modal for New Note ─────────────────────────────────
window.openNewNoteModal = function () {
  editingNoteId = null;
  byId("modal-title").value   = "";
  byId("modal-content").value = "";
  byId("modal-color").value   = "default";
  byId("modal-tag").value     = "";
  updateCharCount();
  show("note-modal");
  byId("modal-title").focus();
};

// ─── Open modal to Edit a Note ───────────────────────────────
window.editNote = function (id, event) {
  if (event) event.stopPropagation();
  const note = allNotes.find((n) => n.id === id);
  if (!note) return;
  editingNoteId = id;
  byId("modal-title").value   = note.title || "";
  byId("modal-content").value = note.content || "";
  byId("modal-color").value   = note.color || "default";
  byId("modal-tag").value     = note.tag || "";
  updateCharCount();
  show("note-modal");
  byId("modal-content").focus();
};

// ─── Save (create or update) ─────────────────────────────────
window.saveNote = async function () {
  const title   = val("modal-title").trim();
  const content = val("modal-content").trim();
  const color   = val("modal-color");
  const tag     = val("modal-tag").trim();

  if (!title && !content) return showToast("Please add a title or some content.", "error");

  updateSyncStatus("syncing");

  const noteData = {
    uid:       currentUser.uid,
    title:     title   || "Untitled",
    content:   content || "",
    color:     color,
    tag:       tag,
    updatedAt: serverTimestamp()
  };

  try {
    if (editingNoteId) {
      await updateDoc(doc(db, "notes", editingNoteId), noteData);
      showToast("Note updated ✓", "success");
    } else {
      noteData.createdAt = serverTimestamp();
      await addDoc(collection(db, "notes"), noteData);
      showToast("Note saved to cloud ☁️", "success");
    }
    closeNoteModal();
  } catch (e) {
    console.error(e);
    showToast("Error saving note. Try again.", "error");
    updateSyncStatus("error");
  }
};

// ─── Delete ──────────────────────────────────────────────────
window.promptDelete = function (id, event) {
  if (event) event.stopPropagation();
  deleteNoteId = id;
  show("delete-modal");
};

window.confirmDelete = async function () {
  if (!deleteNoteId) return;
  try {
    await deleteDoc(doc(db, "notes", deleteNoteId));
    showToast("Note deleted.", "success");
  } catch (e) {
    showToast("Error deleting note.", "error");
  }
  closeDeleteModal();
};

// ═══════════════════════════════════════════════════════════
//  FILTERING & SEARCH
// ═══════════════════════════════════════════════════════════
window.filterByTag = function (tag) {
  activeTag = tag;
  document.querySelectorAll(".tag-chip").forEach((el) => {
    el.classList.toggle("active", el.textContent.replace("#","").trim() === tag || (tag === "all" && el.textContent.trim() === "All Notes"));
  });
  applyFilters();
};

window.searchNotes = function () { applyFilters(); };

function applyFilters() {
  const query = val("search-input").toLowerCase().trim();
  filteredNotes = allNotes.filter((n) => {
    const matchTag = activeTag === "all" || n.tag === activeTag;
    const matchSearch = !query ||
      (n.title   || "").toLowerCase().includes(query) ||
      (n.content || "").toLowerCase().includes(query) ||
      (n.tag     || "").toLowerCase().includes(query);
    return matchTag && matchSearch;
  });
  renderNotes();
}

// ═══════════════════════════════════════════════════════════
//  RENDERING
// ═══════════════════════════════════════════════════════════
function renderNotes() {
  const container = byId("notes-container");
  const empty     = byId("empty-state");
  const loading   = byId("loading-state");
  const countLabel= byId("notes-count-label");

  hide("loading-state");

  if (filteredNotes.length === 0) {
    container.innerHTML = "";
    show("empty-state");
    countLabel.textContent = "No notes found";
    return;
  }

  hide("empty-state");
  const total = filteredNotes.length;
  countLabel.textContent = `${total} note${total !== 1 ? "s" : ""}`;

  container.innerHTML = filteredNotes.map((note) => {
    const date = note.createdAt?.toDate
      ? formatDate(note.createdAt.toDate())
      : "Just now";
    const colorClass = note.color && note.color !== "default" ? note.color : "";
    const tagBadge   = note.tag
      ? `<span class="note-tag-badge">#${escHtml(note.tag)}</span>`
      : "";
    const snippet = (note.content || "").replace(/\n/g, " ");

    return `
      <div class="note-card ${colorClass}" onclick="editNote('${note.id}', event)">
        <div class="note-card-header">
          <div class="note-card-title">${escHtml(note.title || "Untitled")}</div>
          <div class="note-card-actions">
            <button class="card-action-btn" onclick="editNote('${note.id}', event)" title="Edit">
              <i class="fa-solid fa-pen"></i>
            </button>
            <button class="card-action-btn delete" onclick="promptDelete('${note.id}', event)" title="Delete">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </div>
        <div class="note-card-body">${escHtml(snippet)}</div>
        <div class="note-card-footer">
          <span class="note-date"><i class="fa-regular fa-clock"></i> ${date}</span>
          ${tagBadge}
        </div>
      </div>
    `;
  }).join("");
}

function renderTagsSidebar() {
  const tags = [...new Set(allNotes.map((n) => n.tag).filter(Boolean))];
  const list = byId("tags-list");
  list.innerHTML = `<span class="tag-chip ${activeTag === "all" ? "active" : ""}" onclick="filterByTag('all')">All Notes</span>`;
  tags.forEach((tag) => {
    const chip = document.createElement("span");
    chip.className = `tag-chip ${activeTag === tag ? "active" : ""}`;
    chip.textContent = tag;
    chip.onclick = () => filterByTag(tag);
    list.appendChild(chip);
  });
}

// ─── View Toggle ─────────────────────────────────────────────
window.setView = function (view) {
  currentView = view;
  const container = byId("notes-container");
  if (view === "grid") {
    container.className = "notes-grid";
    byId("grid-view-btn").classList.add("active");
    byId("list-view-btn").classList.remove("active");
  } else {
    container.className = "notes-list";
    byId("list-view-btn").classList.add("active");
    byId("grid-view-btn").classList.remove("active");
  }
};

// ─── Character Count ─────────────────────────────────────────
window.updateNoteColor = function () {};   // placeholder (color applied on save)

document.addEventListener("DOMContentLoaded", () => {
  byId("modal-content")?.addEventListener("input", updateCharCount);
});

function updateCharCount() {
  const len = (val("modal-content") || "").length;
  setText("modal-char-count", `${len} character${len !== 1 ? "s" : ""}`);
}

// ─── Sync Status indicator ────────────────────────────────────
function updateSyncStatus(state) {
  const el = byId("sync-status");
  if (state === "synced")  el.innerHTML = '<i class="fa-solid fa-circle-check"></i> Synced to Cloud';
  if (state === "syncing") el.innerHTML = '<i class="fa-solid fa-rotate fa-spin"></i> Syncing…';
  if (state === "error")   el.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Sync error';
}

// ═══════════════════════════════════════════════════════════
//  MODAL CONTROLS
// ═══════════════════════════════════════════════════════════
window.closeNoteModal       = () => hide("note-modal");
window.closeDeleteModal     = () => { hide("delete-modal"); deleteNoteId = null; };
window.closeModalOutside    = (e) => { if (e.target.id === "note-modal")   closeNoteModal(); };
window.closeDeleteOutside   = (e) => { if (e.target.id === "delete-modal") closeDeleteModal(); };

// Close modals with Escape key
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { closeNoteModal(); closeDeleteModal(); }
  if (e.key === "Enter" && e.ctrlKey) saveNote();
});

// ═══════════════════════════════════════════════════════════
//  TOAST NOTIFICATION
// ═══════════════════════════════════════════════════════════
let toastTimer = null;
function showToast(msg, type = "") {
  const t = byId("toast");
  t.textContent = msg;
  t.className   = `toast show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = "toast"; }, 3000);
}

// ═══════════════════════════════════════════════════════════
//  HELPERS
// ═══════════════════════════════════════════════════════════
const byId    = (id) => document.getElementById(id);
const val     = (id) => (byId(id)?.value ?? "");
const show    = (id) => byId(id)?.classList.remove("hidden");
const hide    = (id) => byId(id)?.classList.add("hidden");
const setText = (id, t) => { const el = byId(id); if (el) el.textContent = t; };

function escHtml(str) {
  return String(str)
    .replace(/&/g,"&amp;").replace(/</g,"&lt;")
    .replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

function formatDate(d) {
  const now  = new Date();
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60)   return "Just now";
  if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
  if (diff < 86400)return `${Math.floor(diff/3600)}h ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function showError(id, msg) {
  const el = byId(id);
  if (el) { el.textContent = msg; el.classList.remove("hidden"); }
}
function hideError(id) { byId(id)?.classList.add("hidden"); }

function friendlyError(code) {
  const map = {
    "auth/email-already-in-use":    "This email is already registered. Try logging in.",
    "auth/invalid-email":           "Please enter a valid email address.",
    "auth/weak-password":           "Password must be at least 6 characters.",
    "auth/user-not-found":          "No account found with this email.",
    "auth/wrong-password":          "Incorrect password. Please try again.",
    "auth/invalid-credential":      "Invalid email or password.",
    "auth/too-many-requests":       "Too many attempts. Please wait a moment.",
    "auth/network-request-failed":  "Network error. Check your connection.",
  };
  return map[code] || `Error: ${code}. Please try again.`;
}