"use strict";

const STORAGE_KEY = "blue-cloud-accounts-v1";
const THAI_OFFSET = 7 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;
const accountDialog = document.querySelector("#account-dialog");
const accountForm = document.querySelector("#account-form");
const slotDialog = document.querySelector("#slot-dialog");
const slotForm = document.querySelector("#slot-form");
let accounts = [];
let editingAccountId = null;
let editingSlotId = null;

try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    const parsed = JSON.parse(saved);
    if (Array.isArray(parsed)) accounts = parsed;
  }
} catch (error) {
  alert("ไม่สามารถอ่านข้อมูลที่บันทึกไว้ได้ กรุณาตรวจสอบการตั้งค่าเบราว์เซอร์");
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
    return true;
  } catch (error) {
    alert("ไม่สามารถบันทึกข้อมูลได้ กรุณาตรวจสอบพื้นที่จัดเก็บและการตั้งค่าเบราว์เซอร์");
    return false;
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function id() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, "0")).join("");
}

function thaiInputValue(timestamp) {
  return new Date(timestamp + THAI_OFFSET).toISOString().slice(0, 16);
}

function inputTimestamp(value) {
  return value ? Date.parse(`${value}:00+07:00`) : null;
}

function formatExpiry(timestamp) {
  if (!timestamp) return "ยังไม่ได้กำหนดวันหมดอายุ";
  return new Intl.DateTimeFormat("th-TH", {
    timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  }).format(new Date(timestamp)) + " น.";
}

function slotStatus(slot) {
  if (slot.occupied && slot.expiresAt && slot.expiresAt <= Date.now()) return "expired";
  return slot.occupied ? "active" : "available";
}

function render() {
  const slots = accounts.flatMap(account => account.slots);
  document.querySelector("#account-count").textContent = accounts.length;
  document.querySelector("#slot-count").textContent = slots.length;
  document.querySelector("#active-count").textContent = slots.filter(slot => slotStatus(slot) === "active").length;
  document.querySelector("#expired-count").textContent = slots.filter(slot => slotStatus(slot) === "expired").length;
  document.querySelector("#empty-state").hidden = accounts.length > 0;
  document.querySelector("#accounts").innerHTML = accounts.map(account => `
    <article class="account-card" data-account-id="${escapeHtml(account.id)}">
      <div class="account-header">
        <span class="stat-icon">✉</span>
        <div class="account-info"><h3>${escapeHtml(account.email)}</h3><p>รหัสผ่านอีเมล: ${escapeHtml(account.password || "ไม่ได้ระบุ")} · ${account.slots.length} ช่อง</p></div>
        <div class="actions">
          <button class="text-button" type="button" data-action="add-slot">＋ เพิ่มช่อง</button>
          <button class="text-button" type="button" data-action="edit-account">แก้ไข</button>
          <button class="text-button danger" type="button" data-action="delete-account">ลบ</button>
        </div>
      </div>
      <div class="slots">${account.slots.length ? account.slots.map(slot => {
        const status = slotStatus(slot);
        const label = { available: "ว่าง", active: "กำลังใช้งาน", expired: "หมดอายุ" }[status];
        return `<div class="slot ${status}" data-slot-id="${escapeHtml(slot.id)}">
          <div class="slot-info"><div class="slot-name">${escapeHtml(slot.name)} <span class="badge">${label}</span></div>
          <div class="slot-meta">รหัสผ่านช่อง: ${escapeHtml(slot.password || "ไม่ได้ระบุ")} · หมดอายุ: ${escapeHtml(formatExpiry(slot.expiresAt))}</div></div>
          <div class="actions">
            ${slot.occupied ? '<button class="text-button" type="button" data-action="renew-slot">ต่ออายุ</button>' : ""}
            <button class="text-button" type="button" data-action="edit-slot">แก้ไข</button>
            <button class="text-button danger" type="button" data-action="delete-slot">ลบ</button>
          </div>
        </div>`;
      }).join("") : '<div class="no-slots">ยังไม่มีช่อง กด “เพิ่มช่อง” เพื่อเริ่มต้น ♡</div>'}</div>
    </article>`).join("");
}

function openAccount(account = null) {
  editingAccountId = account?.id ?? null;
  accountForm.reset();
  accountForm.elements.email.value = account?.email ?? "";
  accountForm.elements.password.value = account?.password ?? "";
  document.querySelector("#account-dialog-title").textContent = account ? "แก้ไขอีเมล" : "เพิ่มอีเมลใหม่";
  accountDialog.showModal();
}

function openSlot(account, slot = null) {
  editingAccountId = account.id;
  editingSlotId = slot?.id ?? null;
  slotForm.reset();
  slotForm.elements.name.value = slot?.name ?? "";
  slotForm.elements.password.value = slot?.password ?? "";
  slotForm.elements.duration.value = slot?.duration ?? 30;
  slotForm.elements.occupied.checked = slot?.occupied ?? false;
  slotForm.elements.expiresAt.value = slot?.expiresAt ? thaiInputValue(slot.expiresAt) : "";
  document.querySelector("#slot-dialog-title").textContent = slot ? "แก้ไขช่อง" : "เพิ่มช่องใหม่";
  slotDialog.showModal();
}

function resetExpiry() {
  const duration = Number(slotForm.elements.duration.value);
  if (Number.isInteger(duration) && duration >= 1 && duration <= 3650) {
    slotForm.elements.expiresAt.value = thaiInputValue(Date.now() + duration * DAY);
  }
}

document.querySelectorAll("#add-account, #add-account-secondary, #add-account-empty").forEach(button => {
  button.addEventListener("click", () => openAccount());
});
document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => button.closest("dialog").close());
});

slotForm.elements.occupied.addEventListener("change", () => {
  const account = accounts.find(item => item.id === editingAccountId);
  const slot = account?.slots.find(item => item.id === editingSlotId);
  if (slotForm.elements.occupied.checked && !slot?.occupied) resetExpiry();
});

slotForm.elements.duration.addEventListener("change", () => {
  const account = accounts.find(item => item.id === editingAccountId);
  const slot = account?.slots.find(item => item.id === editingSlotId);
  if (slotForm.elements.occupied.checked && !slot?.occupied) resetExpiry();
});

accountForm.addEventListener("submit", event => {
  event.preventDefault();
  const account = accounts.find(item => item.id === editingAccountId);
  const email = accountForm.elements.email.value.trim();
  if (!email) return;
  if (account) {
    account.email = email;
    account.password = accountForm.elements.password.value;
  } else {
    accounts.push({ id: id(), email, password: accountForm.elements.password.value, slots: [] });
  }
  if (save()) accountDialog.close();
  render();
});

slotForm.addEventListener("submit", event => {
  event.preventDefault();
  const account = accounts.find(item => item.id === editingAccountId);
  if (!account) return;
  const name = slotForm.elements.name.value.trim();
  if (!name) return;
  const slot = account.slots.find(item => item.id === editingSlotId);
  const values = {
    name,
    password: slotForm.elements.password.value,
    duration: Number(slotForm.elements.duration.value),
    occupied: slotForm.elements.occupied.checked,
    expiresAt: inputTimestamp(slotForm.elements.expiresAt.value)
  };
  if (values.occupied && !values.expiresAt) {
    resetExpiry();
    values.expiresAt = inputTimestamp(slotForm.elements.expiresAt.value);
  }
  if (slot) Object.assign(slot, values);
  else account.slots.push({ id: id(), ...values });
  if (save()) slotDialog.close();
  render();
});

document.querySelector("#accounts").addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const account = accounts.find(item => item.id === button.closest("[data-account-id]")?.dataset.accountId);
  if (!account) return;
  const slot = account.slots.find(item => item.id === button.closest("[data-slot-id]")?.dataset.slotId);
  switch (button.dataset.action) {
    case "add-slot": openSlot(account); return;
    case "edit-account": openAccount(account); return;
    case "edit-slot": if (slot) openSlot(account, slot); return;
    case "delete-account":
      if (!confirm("ลบอีเมลนี้และช่องทั้งหมดหรือไม่?")) return;
      accounts = accounts.filter(item => item.id !== account.id);
      break;
    case "delete-slot":
      if (!slot || !confirm("ลบช่องนี้หรือไม่?")) return;
      account.slots = account.slots.filter(item => item.id !== slot.id);
      break;
    case "renew-slot":
      if (!slot) return;
      slot.expiresAt = Date.now() + slot.duration * DAY;
      break;
    default: return;
  }
  save();
  render();
});

render();
setInterval(render, 30000);
