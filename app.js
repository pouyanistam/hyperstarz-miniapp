"use strict";

const botUrl = "https://t.me/HyperStarzBot";
const app = window.Telegram?.WebApp;
const insideTelegram = Boolean(app && app.platform !== "unknown");
const fromKeyboard = insideTelegram && new URLSearchParams(location.search).get("entry") === "keyboard";
const number = new Intl.NumberFormat("fa-IR");
const orderSteps = ["order", "recipient", "review"];
const screens = new Set(["home", ...orderSteps, "history"]);
const pages = document.querySelectorAll("[data-page]");
const navItems = document.querySelectorAll(".bottom [data-open]");
const steps = document.querySelectorAll(".steps li");
const form = document.getElementById("order-form");
const quantity = document.getElementById("quantity");
const recipient = document.getElementById("recipient");
const orderTitle = document.getElementById("order-title");
const amountPanel = document.getElementById("amount-panel");
const recipientPanel = document.getElementById("recipient-panel");
const review = document.getElementById("review");
const submit = document.getElementById("submit-order");
const keypad = document.querySelector(".keypad");
let current = "home";
let draft = null;

function countText() {
  return quantity.value.trim().replace(/[٬,]/g, "").replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) & 15));
}

function validCount() {
  const value = countText();
  return /^[0-9]{1,5}$/.test(value) && Number(value) >= 1 && Number(value) <= 10000;
}

function username() {
  return recipient.value.trim().replace(/^@/, "").toLowerCase();
}

function validRecipient() {
  return /^[a-z][a-z0-9_]{3,31}$/.test(username());
}

function fingerprint() {
  return `${Number(countText())}-${username()}`;
}

function fieldError(field, message = "") {
  const notice = document.getElementById(`${field.id}-error`);
  notice.textContent = message;
  notice.hidden = !message;
  if (message) field.setAttribute("aria-invalid", "true");
  else field.removeAttribute("aria-invalid");
}

function render(screen, moveFocus) {
  current = screen;
  const index = orderSteps.indexOf(screen);
  const pageId = index < 0 ? screen : "order";
  for (const page of pages) page.hidden = page.id !== pageId;
  for (const item of navItems) {
    if (item.dataset.open === pageId) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  }

  if (index >= 0) {
    for (const [position, step] of steps.entries()) {
      if (position === index) step.setAttribute("aria-current", "step");
      else step.removeAttribute("aria-current");
    }
    orderTitle.textContent = ["سفارش استارز", "گیرندهٔ سفارش", "بررسی درخواست"][index];
    form.hidden = screen === "review";
    amountPanel.hidden = screen !== "order";
    recipientPanel.hidden = screen !== "recipient";
    review.hidden = screen !== "review";
    if (screen === "recipient") {
      document.getElementById("selected-quantity").textContent = `${number.format(Number(countText()))} استارز`;
    }
  }
  window.scrollTo(0, 0);
  if (moveFocus) document.getElementById(`${pageId}-title`).focus({ preventScroll: true });
  if (insideTelegram && app.BackButton) {
    if (screen === "home") app.BackButton.hide();
    else app.BackButton.show();
  }
}

function availableScreen(screen) {
  if (!screens.has(screen)) return "home";
  if ((screen === "recipient" || screen === "review") && !validCount()) return "order";
  if (screen === "review" && draft?.fingerprint !== fingerprint()) return "recipient";
  return screen;
}

function navigate(screen) {
  const next = availableScreen(screen);
  if (current !== next) window.history.pushState(null, "", `#${next}`);
  render(next, true);
}

function restoreLocation(moveFocus) {
  const requested = location.hash.slice(1);
  const screen = availableScreen(requested || "home");
  if (requested && requested !== screen) window.history.replaceState(null, "", `#${screen}`);
  render(screen, moveFocus);
}

for (const button of document.querySelectorAll("[data-open]")) {
  button.addEventListener("click", () => navigate(button.dataset.open));
}
for (const button of document.querySelectorAll("[data-quantity]")) {
  button.addEventListener("click", () => {
    quantity.value = number.format(Number(button.dataset.quantity));
    fieldError(quantity);
    navigate("recipient");
  });
}

quantity.inputMode = "none";
keypad.addEventListener("click", (event) => {
  const button = event.target.closest("[data-key]");
  if (!button) return;
  const key = button.dataset.key;
  const count = countText().replace(/[^0-9]/g, "");
  const next = key === "clear" ? "" : key === "backspace" ? count.slice(0, -1) : count + key;
  if (Number(next) > 10000) {
    fieldError(quantity, "حداکثر تعداد هر درخواست ۱۰٬۰۰۰ استارز است.");
    return;
  }
  quantity.value = next ? number.format(Number(next)) : "";
  fieldError(quantity);
});

quantity.addEventListener("input", () => fieldError(quantity));
recipient.addEventListener("input", () => {
  const prefix = recipient.value.match(/^\s*@+/)?.[0];
  if (prefix) {
    const position = Math.max(0, recipient.selectionStart - prefix.length);
    recipient.value = recipient.value.slice(prefix.length);
    recipient.setSelectionRange(position, position);
  }
  fieldError(recipient);
});
recipient.addEventListener("blur", () => {
  if (recipient.value.trim() && !validRecipient()) fieldError(recipient, "نام کاربری تلگرام را با حروف انگلیسی وارد کن.");
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!validCount()) {
    navigate("order");
    fieldError(quantity, "یک عدد از ۱ تا ۱۰٬۰۰۰ وارد کن.");
    quantity.focus();
    return;
  }
  if (current === "order") {
    navigate("recipient");
    return;
  }
  if (!validRecipient()) {
    fieldError(recipient, "نام کاربری تلگرام را با حروف انگلیسی وارد کن.");
    recipient.focus();
    return;
  }

  const value = fingerprint();
  if (draft?.fingerprint !== value) {
    const nonce = Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) =>
      byte.toString(16).padStart(2, "0")
    ).join("");
    draft = { fingerprint: value, payload: `o-${value}-${nonce}` };
  }
  document.getElementById("review-quantity").textContent = number.format(Number(countText()));
  document.getElementById("review-recipient").textContent = `@${username()}`;
  submit.href = `${botUrl}?start=${draft.payload}`;
  submit.textContent = fromKeyboard ? "ثبت درخواست" : "تأیید درخواست در ربات";
  navigate("review");
});

document.querySelector(".skip").addEventListener("click", (event) => {
  event.preventDefault();
  document.getElementById("main").focus();
});
window.addEventListener("popstate", () => restoreLocation(true));

if (insideTelegram) {
  app.ready();
  if (app.isVersionAtLeast?.("6.9")) {
    const background = getComputedStyle(document.documentElement).getPropertyValue("--background").trim();
    app.setHeaderColor(background);
    app.setBackgroundColor(background);
  }
  app.expand();
  app.BackButton?.onClick(() => {
    const index = orderSteps.indexOf(current);
    navigate(index > 0 ? orderSteps[index - 1] : "home");
  });
  for (const link of document.querySelectorAll("[data-tg]")) {
    link.addEventListener("click", (event) => {
      try {
        if (link === submit && fromKeyboard && draft) app.sendData(draft.payload);
        else app.openTelegramLink(link.href);
        event.preventDefault();
      } catch {
        // The normal anchor still opens the bot if the Telegram method throws.
      }
    });
  }
}

restoreLocation(false);
