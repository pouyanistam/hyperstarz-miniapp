"use strict";

const options = new URLSearchParams(location.search);
for (const item of ["fragment", "premiumbot"]) {
  if (options.get(item) === "0") document.getElementById(item).hidden = true;
}

const app = window.Telegram?.WebApp;
if (app && app.platform !== "unknown") {
  app.ready();
  if (app.isVersionAtLeast?.("6.9")) {
    app.setHeaderColor("#121212");
    app.setBackgroundColor("#121212");
  }
  app.expand();

  for (const link of document.querySelectorAll(".action[href]")) {
    link.addEventListener("click", (event) => {
      try {
        if (link.hasAttribute("data-telegram")) {
          app.openTelegramLink(link.href);
        } else {
          app.openLink(link.href);
        }
        event.preventDefault();
      } catch {
        // If the client can't open this link, keep the normal anchor behavior.
      }
    });
  }
}
