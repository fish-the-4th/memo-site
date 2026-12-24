const STATUS = "soon";
const CLIENT_ID = "";
const SUPPORT_LINK = "";
const MENUS = [
  ["Resources", [
    ["About", "about.html"],
    ["Status", "status.html"],
    ["Changelog", "changelog.html"],
    ["Staff Team", "staff.html"],
    ["Tools", "tools.html"],
    ["Features", "features.html"]
  ]],
  ["Docs", [
    ["Documentation", "docs.html"],
    ["Setup", "setup.html"]
  ]],
  ["Policies", [
    ["Terms of Service", "terms.html"],
    ["Privacy Policy", "privacy.html"],
    ["Acceptable Use", "acceptable-use.html"]
  ]]
];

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
  const here = location.pathname.split("/").pop().replace(/\.html$/, "");
  const papers = ["", " is-pink", " is-white"];
  const drops = [];
  const setDrop = (drop, open) => {
    drop.classList.toggle("open", open);
    drop.firstElementChild.setAttribute("aria-expanded", String(open));
  };
  const closeDrops = (keep) => {
    for (const drop of drops) {
      if (drop !== keep) setDrop(drop, false);
    }
  };
  const onPhone = () => getComputedStyle(menu).display !== "none";

  MENUS.forEach(([name, links], index) => {
    const drop = document.createElement("div");
    const key = document.createElement("button");
    const list = document.createElement("ul");
    drop.className = "drop";
    key.className = "drop-key";
    key.type = "button";
    key.textContent = name;
    key.setAttribute("aria-expanded", "false");
    key.setAttribute("aria-controls", "drop-" + index);
    list.className = "drop-list note" + papers[index % papers.length];
    list.id = "drop-" + index;
    for (const [label, address] of links) {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = address;
      link.textContent = label;
      if (address.replace(/\.html$/, "") === here) link.setAttribute("aria-current", "page");
      item.append(link);
      list.append(item);
    }
    drop.append(key, list);
    drops.push(drop);
    nav.append(drop);

    let mouse = false;
    let timer = 0;
    drop.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "mouse" || onPhone()) return;
      mouse = true;
      clearTimeout(timer);
      closeDrops(drop);
      setDrop(drop, true);
    });
    drop.addEventListener("pointerleave", () => {
      if (!mouse) return;
      mouse = false;
      timer = setTimeout(() => setDrop(drop, false), 160);
    });
    drop.addEventListener("focusout", (event) => {
      if (event.relatedTarget && !drop.contains(event.relatedTarget) && !onPhone()) setDrop(drop, false);
    });
    key.addEventListener("click", (event) => {
      const open = mouse && event.detail > 0 ? true : !drop.classList.contains("open");
      closeDrops(drop);
      setDrop(drop, open);
    });
  });

  const setMenu = (open) => {
    nav.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.textContent = open ? "Close" : "Menu";
    if (!open) closeDrops();
  };
  menu.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
  });
  document.addEventListener("click", (event) => {
    if (!nav.contains(event.target)) closeDrops();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const drop = drops.find((one) => one.classList.contains("open"));
    if (drop) {
      setDrop(drop, false);
      drop.firstElementChild.focus();
    } else if (nav.classList.contains("open")) {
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

const log = document.querySelector("#log-root");

if (log) {
  const make = (tag, text, name) => {
    const part = document.createElement(tag);
    if (name) part.className = name;
    String(text || "").split("`").forEach((piece, index) => {
      if (index % 2) {
        const code = document.createElement("code");
        code.textContent = piece;
        part.append(code);
      } else {
        part.append(piece);
      }
    });
    return part;
  };
  fetch("Data/changelog.json", { cache: "no-cache" })
    .then((reply) => {
      if (!reply.ok) throw new Error(String(reply.status));
      return reply.json();
    })
    .then((versions) => {
      const list = document.createElement("ol");
      list.className = "log";
      for (const version of (Array.isArray(versions) ? versions : []).filter((one) => one && one.version)) {
        const item = document.createElement("li");
        const card = document.createElement("article");
        const title = make("h2", "Version " + version.version + " ");
        if (version.tag) title.append(make("span", version.tag, "kind"));
        card.append(title);
        for (const section of Array.isArray(version.sections) ? version.sections : []) {
          const lines = Array.isArray(section.items) ? section.items.filter(Boolean) : [];
          if (section.title) card.append(make("h3", section.title));
          if (!lines.length) continue;
          const bullets = document.createElement("ul");
          bullets.append(...lines.map((line) => make("li", line)));
          card.append(bullets);
        }
        item.append(make("p", version.date, "when"), card);
        list.append(item);
      }
      log.replaceChildren(list.children.length ? list : make("p", "No updates yet."));
    })
    .catch(() => log.replaceChildren(make("p", "The changelog could not be loaded right now. Try again in a minute.")));
}

const board = document.querySelector("#status-root");

if (board) {
  const STATES = { online: "Online", testing: "Testing", problem: "Problems", down: "Offline", fixed: "Fixed" };
  const spot = (name) => board.querySelector("[data-" + name + "]");
  const make = (tag, text, name) => {
    const part = document.createElement(tag);
    if (name) part.className = name;
    part.textContent = text || "";
    return part;
  };
  const badge = (state) => make("span", STATES[state] || state, "state is-" + (STATES[state] ? state : "testing"));
  fetch("Data/status.json", { cache: "no-cache" })
    .then((reply) => {
      if (!reply.ok) throw new Error(String(reply.status));
      return reply.json();
    })
    .then((status) => {
      const parts = Array.isArray(status.parts) ? status.parts : [];
      const incidents = Array.isArray(status.incidents) ? status.incidents : [];
      const has = (state) => parts.some((part) => part.state === state);
      let title = "Everything is working";
      if (has("testing")) title = "Memo is being tested";
      if (has("problem")) title = "Something isn't working right";
      if (has("down")) title = "Something is offline";
      spot("title").textContent = title;
      spot("updated").textContent = "Updated by hand. Last checked " + status.updated + ".";
      spot("parts").replaceChildren(...parts.map((part) => {
        const card = make("div", "", "card");
        const words = document.createElement("div");
        words.append(make("h3", part.name), make("p", part.text));
        card.append(words, badge(part.state));
        return card;
      }));
      if (!incidents.length) return spot("incidents").replaceChildren(make("p", "Nothing has been reported."));
      spot("incidents").replaceChildren(...incidents.map((one) => {
        const card = make("div", "", "card");
        const words = document.createElement("div");
        words.append(make("h3", one.title), make("p", one.date, "when"), make("p", one.text));
        card.append(words, badge(one.state));
        return card;
      }));
    })
    .catch(() => {
      spot("updated").textContent = "The status could not be loaded right now. Try again in a minute.";
    });
}

const team = document.querySelector("#staff-root");

if (team) {
  const PAPERS = { yellow: "", pink: " is-pink", sky: " is-sky", white: " is-white" };
  const make = (tag, text, name) => {
    const part = document.createElement(tag);
    if (name) part.className = name;
    part.textContent = text || "";
    return part;
  };
  const face = (member) => {
    const letter = make("span", [...member.name.trim()][0].toUpperCase(), "badge");
    letter.setAttribute("aria-hidden", "true");
    if (!/^[\w-][\w.-]*\.(png|jpe?g|webp|gif)$/i.test(member.picture || "")) return letter;
    const picture = make("img", "", "badge");
    picture.alt = "";
    picture.width = 72;
    picture.height = 72;
    picture.addEventListener("error", () => picture.replaceWith(letter));
    picture.src = "Images/" + member.picture;
    return picture;
  };
  fetch("Data/staff.json", { cache: "no-cache" })
    .then((reply) => {
      if (!reply.ok) throw new Error(String(reply.status));
      return reply.json();
    })
    .then((groups) => {
      const parts = [];
      for (const group of Array.isArray(groups) ? groups : []) {
        const members = (group && Array.isArray(group.members) ? group.members : []).filter((one) => one && typeof one.name === "string" && one.name.trim());
        if (!members.length) continue;
        const list = make("ul", "", "crew");
        list.append(...members.map((member) => {
          const card = make("li", "", "note member" + (PAPERS[member.color] || ""));
          const words = document.createElement("div");
          words.append(make(group.title ? "h3" : "h2", member.name));
          if (member.role) words.append(make("p", member.role, "role"));
          if (member.username) words.append(make("p", "@" + String(member.username).replace(/^@/, ""), "handle"));
          card.append(face(member), words);
          if (member.about) card.append(make("p", member.about, "about"));
          return card;
        }));
        if (group.title) parts.push(make("h2", group.title));
        parts.push(list);
      }
      team.replaceChildren(...(parts.length ? parts : [make("p", "The team will be listed here soon.")]));
    })
    .catch(() => team.replaceChildren(make("p", "The team could not be loaded right now. Try again in a minute.")));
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
