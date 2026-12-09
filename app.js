"use strict";

const botUrl = "https://t.me/HyperStarzBot";
const app = window.Telegram?.WebApp;
const insideTelegram = Boolean(app && app.platform !== "unknown");
const fromKeyboard = insideTelegram && new URLSearchParams(location.search).get("entry") === "keyboard";
const pages = document.querySelectorAll("[data-page]");
const navItems = document.querySelectorAll(".bottom [data-open]");
const form = document.getElementById("order-form");
const quantity = document.getElementById("quantity");
const recipient = document.getElementById("recipient");
const review = document.getElementById("review");
const submit = document.getElementById("submit-order");
const error = document.getElementById("form-error");
const number = new Intl.NumberFormat("fa-IR");
let draft = null;

function showPage(id) {
  for (const page of pages) page.hidden = page.id !== id;
  for (const item of navItems) {
    if (item.dataset.open === id) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  }
  window.scrollTo(0, 0);
}

function showForm() {
  form.hidden = false;
  review.hidden = true;
  error.hidden = true;
}

function latinDigits(value) {
  return value.replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) & 15));
}

for (const button of document.querySelectorAll("[data-open]")) {
  button.addEventListener("click", () => showPage(button.dataset.open));
}
for (const button of document.querySelectorAll("[data-quantity]")) {
  button.addEventListener("click", () => {
    quantity.value = number.format(Number(button.dataset.quantity));
    showForm();
    showPage("order");
  });
}
document.getElementById("edit-order").addEventListener("click", () => {
  showForm();
  quantity.focus();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const count = latinDigits(quantity.value).replaceAll("٬", "").trim();
  const username = recipient.value.trim().replace(/^@/, "").toLowerCase();
  if (!/^[0-9]{1,5}$/.test(count) || Number(count) < 1 || Number(count) > 10000) {
    error.textContent = "یک عدد از ۱ تا ۱۰٬۰۰۰ وارد کن.";
    error.hidden = false;
    quantity.focus();
    return;
  }
  if (!/^[a-z][a-z0-9_]{3,31}$/.test(username)) {
    error.textContent = "نام کاربری تلگرام را با حروف انگلیسی وارد کن.";
    error.hidden = false;
    recipient.focus();
    return;
  }
  const fingerprint = `${Number(count)}-${username}`;
  if (draft?.fingerprint !== fingerprint) {
    const nonce = Array.from(crypto.getRandomValues(new Uint8Array(8)), (value) =>
      value.toString(16).padStart(2, "0")
    ).join("");
    draft = { fingerprint, payload: `o-${fingerprint}-${nonce}` };
  }
  document.getElementById("review-quantity").textContent = number.format(Number(count));
  document.getElementById("review-recipient").textContent = `@${username}`;
  submit.href = `${botUrl}?start=${draft.payload}`;
  submit.textContent = fromKeyboard ? "ثبت درخواست" : "تأیید درخواست در ربات";
  form.hidden = true;
  review.hidden = false;
  submit.focus();
});

if (insideTelegram) {
  app.ready();
  if (app.isVersionAtLeast?.("6.9")) {
    app.setHeaderColor("#101011");
    app.setBackgroundColor("#101011");
  }
  app.expand();

  for (const link of document.querySelectorAll("[data-tg]")) {
    link.addEventListener("click", (event) => {
      try {
        if (link === submit && fromKeyboard && draft) app.sendData(draft.payload);
        else app.openTelegramLink(link.href);
        event.preventDefault();
      } catch {
        // If the client cannot handle the request, keep the regular bot link.
      }
    });
  }
}
