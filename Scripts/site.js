const STATUS = "soon";
const CLIENT_ID = "";
const SUPPORT_LINK = "";

document.documentElement.classList.add("js");

if (STATUS === "live" && /^\d{17,20}$/.test(CLIENT_ID)) {
  const address = "https://discord.com/oauth2/authorize?client_id=" + CLIENT_ID + "&integration_type=1&scope=applications.commands";
  for (const spot of document.querySelectorAll("[data-add]")) {
    const link = document.createElement("a");
    link.className = spot.className;
    link.href = address;
    link.textContent = "Add Memo";
    spot.replaceWith(link);
  }
}

if (SUPPORT_LINK.startsWith("https://discord.gg/")) {
  for (const link of document.querySelectorAll("a[data-support]")) {
    link.href = SUPPORT_LINK;
  }
  for (const part of document.querySelectorAll("[data-support-on]")) {
    part.hidden = false;
  }
  for (const part of document.querySelectorAll("[data-support-off]")) {
    part.hidden = true;
  }
}

const menu = document.querySelector(".menu");
const nav = document.querySelector(".nav");

if (menu && nav) {
  const setMenu = (open) => {
    nav.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.textContent = open ? "Close" : "Menu";
  };
  menu.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      setMenu(false);
      menu.focus();
    }
  });
}

const faq = document.querySelector("#faq-root");

if (faq) {
  const say = (text) => {
    const line = document.createElement("p");
    line.textContent = text;
    faq.replaceChildren(line);
  };
  fetch("Data/faq.json", { cache: "no-cache" })
    .then((reply) => {
      if (!reply.ok) throw new Error(String(reply.status));
      return reply.json();
    })
    .then((groups) => {
      const parts = [];
      for (const group of Array.isArray(groups) ? groups : []) {
        const items = (Array.isArray(group.items) ? group.items : []).filter((item) => item && item.q);
        if (!items.length) continue;
        if (groups.length > 1 && group.title) {
          const title = document.createElement("h3");
          title.textContent = group.title;
          parts.push(title);
        }
        for (const item of items) {
          const box = document.createElement("details");
          const question = document.createElement("summary");
          const answer = document.createElement("p");
          question.textContent = item.q;
          answer.textContent = item.a || "";
          box.append(question, answer);
          parts.push(box);
        }
      }
      if (!parts.length) return say("No questions yet.");
      faq.replaceChildren(...parts);
      const first = faq.querySelector("details");
      first.open = true;
    })
    .catch(() => say("The questions could not be loaded right now. Try again in a minute."));
}

const brief = document.querySelector("[data-brief]");

if (brief) {
  const rows = [...brief.querySelectorAll(".row[data-task]")];
  const count = brief.querySelector(".count");
  const update = () => {
    const done = rows.filter((row) => row.classList.contains("done")).length;
    count.textContent = done === rows.length ? "All " + rows.length + " tasks done" : done + " of " + rows.length + " tasks done";
  };
  for (const row of rows) {
    const button = row.querySelector("button");
    button.addEventListener("click", () => {
      const done = row.classList.toggle("done");
      button.textContent = done ? "Undo" : "Done";
      button.classList.toggle("go", !done);
      button.setAttribute("aria-label", (done ? "Undo: " : "Done: ") + row.dataset.task);
      update();
    });
  }
  update();
}
