{
  const DAY = 1440;
  const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const CONTROLS = "button, select, input, textarea";
  const WEEKDAYS = [0, 1, 2, 3, 4];
  const TYPED = "In Discord you type this in your own words.";

  const make = (tag, name, ...parts) => {
    const part = document.createElement(tag);
    if (name) part.className = name;
    part.append(...parts.filter(Boolean));
    return part;
  };
  const button = (name, text, run, spot) => {
    const made = make("button", name, text);
    made.type = "button";
    if (spot) made.dataset.spot = spot;
    made.addEventListener("click", run);
    return made;
  };
  const key = (text, run, look, spot) => button(look ? "key " + look : "key", text, run, spot);
  const keys = (...all) => make("div", "keys", ...all);
  const big = (...parts) => make("b", "", ...parts);
  const dim = (...parts) => make("div", "dim", ...parts);
  const cut = (text) => make("s", "", text);
  const tickbox = (done) => make("span", done ? "done" : "", make("span", "box"));
  const card = (look, ...parts) => make("div", look ? "embed " + look : "embed", ...parts);
  const face = (size) => {
    const image = make("img");
    image.decoding = "sync";
    image.alt = "";
    image.width = size;
    image.height = size;
    image.src = "Images/icon.png";
    return image;
  };
  const message = (when, ...parts) => make("div", "msg", face(40), make("div", "",
    make("div", "who", "Memo ", make("span", "tag", "APP"), " ", make("small", "", when)), ...parts));
  const menu = (label, options, value, run) => {
    const select = make("select");
    select.setAttribute("aria-label", label);
    if (value === null) {
      const first = new Option(label, "", true, true);
      first.disabled = true;
      first.hidden = true;
      select.add(first);
    }
    for (const [text, id] of options) select.add(new Option(text, id));
    if (value !== null) select.value = value;
    select.addEventListener("change", () => run(select.value));
    return make("div", "pick", select);
  };

  const clock = (minute) => (Math.floor(minute / 60) % 12 || 12) + ":" + String(minute % 60).padStart(2, "0") + (minute < 720 ? " AM" : " PM");
  const moment = (at, today = -1) => {
    const day = Math.floor(at / DAY);
    const name = day === today ? "Today" : today >= 0 && day === today + 1 ? "Tomorrow" : DAYS[day % 7];
    return name + " at " + clock(at % DAY);
  };
  const inside = (text) => text.replace(/^To/, "to");
  const next = (at, minute, days = [0, 1, 2, 3, 4, 5, 6]) => {
    let found = Math.floor(at / DAY) * DAY + minute;
    while (found <= at || !days.includes(Math.floor(found / DAY) % 7)) found += DAY;
    return found;
  };

  const news = make("p", "quiet");
  news.setAttribute("role", "status");
  document.body.append(news);

  const form = (heading, fields, done, close) => {
    const panel = make("form", "ask", big(heading));
    const inputs = fields.map((field) => {
      const input = make(field.options ? "select" : field.long ? "textarea" : "input");
      if (field.options) {
        for (const option of field.options) input.add(new Option(option, option));
      } else {
        if (field.type) input.type = field.type;
        if (field.max) input.maxLength = field.max;
        input.required = true;
      }
      if (field.value) input.value = field.value;
      panel.append(make("label", "", field.label, input, field.hint && make("small", "", field.hint)));
      return input;
    });
    const submit = make("button", "key blue", "Submit");
    panel.append(keys(submit, key("Cancel", close)));
    panel.addEventListener("submit", (event) => {
      event.preventDefault();
      const empty = inputs.find((input) => input.required && !input.value.trim());
      if (empty) return empty.focus();
      done(...inputs.map((input) => input.value.trim()));
    });
    panel.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || event.target.closest("option")) return;
      event.preventDefault();
      close();
    });
    return panel;
  };

  const play = (root, label, tip, begin, draw, reset) => {
    const body = root.querySelector(".chat-body") || root;
    const top = root.querySelector(".chat-top");
    const hint = make("span", "tip", tip);
    let state = begin();
    let width = innerWidth;

    root.setAttribute("role", "group");
    root.setAttribute("aria-label", label);

    const show = (first) => {
      const old = [...body.children].map((part) => part.textContent);
      const spot = document.activeElement?.dataset?.spot;
      const area = [...body.children].findIndex((part) => part.contains(document.activeElement));
      body.replaceChildren(...draw(state, act));
      if (first) return;
      if (!top && root.matches(".chat")) body.append(again);
      [...body.children].forEach((part, index) => part.classList.toggle("pop", part.textContent !== old[index]));
      if (area < 0) return;
      const place = body.children[Math.min(area, body.children.length - 1)];
      const same = spot && body.querySelector('[data-spot="' + spot + '"]');
      (same || place.querySelector(CONTROLS) || body.querySelector(CONTROLS) || again).focus({ preventScroll: true });
    };
    const hold = () => {
      if (!root.style.minHeight) root.style.minHeight = root.offsetHeight + "px";
    };
    const act = (change, words) => {
      hold();
      Object.assign(state, change);
      hint.replaceWith(again);
      show();
      news.textContent = words || "";
    };
    act.ask = (heading, fields, done) => {
      const area = [...body.children].findIndex((part) => part.contains(document.activeElement));
      const refocus = () => {
        const place = body.children[Math.max(0, Math.min(area, body.children.length - 1))];
        (place.querySelector(CONTROLS) || again).focus({ preventScroll: true });
      };
      hold();
      const panel = form(heading, fields, (...values) => {
        done(...values);
        refocus();
      }, () => {
        show(true);
        refocus();
      });
      body.replaceChildren(panel);
      panel.querySelector(CONTROLS).focus({ preventScroll: true });
    };
    const again = button("again", "Start over", () => {
      state = begin();
      root.style.minHeight = "";
      again.replaceWith(hint);
      if (reset) reset();
      show(true);
      (body.querySelector(CONTROLS) || body).focus({ preventScroll: true });
      news.textContent = "Started over.";
    });

    if (top) top.append(hint);
    addEventListener("resize", () => {
      if (innerWidth !== width) root.style.minHeight = "";
      width = innerWidth;
    });
    show(true);
    return (change, words) => {
      state = begin();
      act(change, words);
    };
  };

  const ring = (state, act, look) => {
    const when = moment(state.at, look.today);
    const snooze = (back, words) => act({ dm: "later", back, words }, "Snoozed. Memo will remind you again " + words + ".");
    if (state.dm === "done") {
      return message(when, card("is-done", big("✅ Done"), cut(look.text), dim("Finished " + inside(moment(state.at + 1, look.today)))),
        look.repeat && make("div", "aside", "It repeats, so the next one still comes."));
    }
    if (state.dm === "later") {
      const back = inside(moment(state.back, look.today));
      return message(when, card("is-sky", big("💤 Snoozed"), look.text, dim("I'll remind you again " + state.words)),
        button("ahead", "Skip ahead to " + back, () => act({ dm: "ring", at: state.back }, "The reminder is back.")));
    }
    return message(when, look.card(), keys(
      key("Done", () => act({ dm: "done" }, "Done."), "go"),
      key("Snooze 10m", () => snooze(state.at + 10, "in 10 minutes")),
      key("Snooze 1h", () => snooze(state.at + 60, "in an hour")),
      key("Tomorrow", () => snooze(state.at + DAY, "in a day")),
      look.other && key("Other time", () => act.ask("Snooze this reminder", [
        { label: "Remind me again", options: Object.keys(LATER), hint: TYPED }
      ], (typed) => {
        const back = LATER[typed](state.at);
        snooze(back, (typed === "45min" ? "in 45 minutes" : typed === "3hr" ? "in 3 hours" : "on " + moment(back)));
      }))
    ));
  };

  const LATER = {
    "45min": (at) => at + 45,
    "3hr": (at) => at + 180,
    "8pm": (at) => next(at, 1200),
    "tomorrow 9am": (at) => (Math.floor(at / DAY) + 1) * DAY + 540,
    "friday 9am": (at) => next(at, 540, [4])
  };
  const TIMES = {
    "every monday 7:30am": { find: (at) => next(at, 450, [0]), repeat: "Every Monday at 7:30 AM" },
    "10min": { find: (at) => at + 10 },
    "5pm": { find: (at) => next(at, 1020) },
    "friday 9am": { find: (at) => next(at, 540, [4]) },
    "every day 8am": { find: (at) => next(at, 480), repeat: "Every day at 8:00 AM" },
    "every weekday 7am": { find: (at) => next(at, 420, WEEKDAYS), repeat: "Monday to Friday at 7:00 AM" }
  };

  const reminders = (root) => {
    const NOW = 6 * DAY + 1084;
    const ROOM = 5;
    const due = (item) => TIMES[item.typed].find(NOW);
    const repeat = (item) => TIMES[item.typed].repeat;
    play(root, "Try it: reminders from Memo", "Press a button", () => ({
      view: "set", head: "Reminder set", notice: "", undo: null, dm: "ring", made: 1, at: next(NOW, 450, [0]),
      items: [{ id: 1, text: "Pack football kit", typed: "every monday 7:30am" }]
    }), (state, act) => {
      const main = state.items.find((item) => item.id === 1);
      const ask = (heading, item, done) => act.ask(heading, [
        { label: "When?", options: Object.keys(TIMES), value: item && item.typed, hint: TYPED },
        { label: "What should I remind you about?", value: item && item.text, max: 200 }
      ], done);
      const change = (item, view) => ask("Edit reminder", item, (typed, text) => {
        const moved = typed !== item.typed;
        Object.assign(item, { typed, text });
        act({ view, head: "Reminder changed", notice: "✅ Saved", undo: null, ...(item.id === 1 && moved ? { dm: "ring", at: due(item) } : {}) }, "Saved.");
      });
      const remove = (item, view) => act({
        view, items: state.items.filter((one) => one !== item), notice: "🗑️ Deleted " + item.text,
        undo: { items: state.items, ...(item.id === 1 ? { dm: state.dm, at: state.at } : {}) }, ...(item.id === 1 ? { dm: "none" } : {})
      }, "Removed.");
      const restore = () => act({ view: "list", notice: "↩️ Put back", ...state.undo, undo: null }, "Put back.");
      const all = key("All reminders", () => act({ view: "list", notice: "" }));

      let first;
      if (state.view === "set") {
        first = [card("", dim("⏰ " + state.head), big(main.text), moment(due(main)), repeat(main) && dim("🔁 " + repeat(main))),
          keys(key("Edit", () => change(main, "set")), key("Undo", () => remove(main, "removed")), all)];
      } else if (state.view === "removed") {
        first = [card("is-grey", dim("🗑️ Reminder removed"), big(cut(state.undo.items.find((item) => item.id === 1).text))), keys(key("↩️ Put it back", restore), all)];
      } else {
        const rows = [...state.items].sort((a, b) => due(a) - due(b)).map((item) => make("div", "row",
          make("span", "label", item.text, make("small", "", moment(due(item))), repeat(item) && make("small", "", "🔁 " + repeat(item))),
          make("div", "pair", key("Edit", () => change(item, "list")), key("Delete", () => remove(item, "list")))));
        first = [card("", big("⏰ Your reminders"), rows.length ? dim(rows.length + " of 50") : dim("Nothing coming up. Set one below."), state.notice && make("div", "", state.notice), ...rows),
          keys(state.undo ? key("↩️ Undo delete", restore) : state.items.length < ROOM
            ? key("New reminder", () => ask("New reminder", null, (typed, text) => {
              act({ made: state.made + 1, items: [...state.items, { id: state.made + 1, text, typed }], notice: "✅ Added " + text }, "Added.");
            }), "blue")
            : make("div", "aside", "That's all the room in this demo. Memo keeps 50."))];
      }
      const second = state.dm === "none" || !main ? make("div", "aside", "No DM comes now, because the reminder was removed.") : ring(state, act, {
        text: main.text, repeat: repeat(main), other: true,
        card: () => card("", big(main.text), dim(repeat(main) ? "Repeats " + repeat(main).replace(/^E/, "e") : "Set for " + moment(state.at)))
      });
      return [message(moment(NOW), ...first), second];
    });
  };

  const DUES = {
    "No date": { part: "Any time", due: "" },
    "today": { part: "Due today", due: "Any time" },
    "tomorrow 5pm": { part: "Coming up", due: "Due tomorrow at 5:00 PM" },
    "friday": { part: "Coming up", due: "Due Friday" }
  };
  const row = (task, details, act) => {
    const check = key(task.done ? "Undo" : "Done", () => {
      task.done = !task.done;
      task.old = false;
      act({ notice: "", undo: null }, task.text + (task.done ? " is done." : " is not done."));
    }, task.done ? "" : "go", "check-" + task.id);
    check.setAttribute("aria-label", (task.done ? "Undo: " : "Done: ") + task.text);
    return make("div", task.done ? "row done" : "row", make("span", "box"), make("span", "label", task.text, details && make("small", "", details)), check);
  };

  const todo = (root) => {
    const PARTS = ["Due today", "Coming up", "Any time", "Done"];
    const ROOM = 7;
    play(root, "Try it: a to-do list in Memo", "Press a button", () => ({
      list: "School", open: 0, notice: "", undo: null, made: 5, lists: ["School", "Home"],
      tasks: [
        { id: 1, text: "Revise chapter 4", part: "Due today", due: "By 8:00 PM", list: "School" },
        { id: 2, text: "Email the club form", part: "Coming up", due: "Due Friday", list: "School" },
        { id: 3, text: "Print the poster", part: "Any time", due: "", list: "School", done: true, old: true },
        { id: 4, text: "Water the plants", part: "Due today", due: "Any time", list: "Home" },
        { id: 5, text: "Fix the bike", part: "Any time", due: "", list: "Home" }
      ]
    }), (state, act) => {
      const show = (...parts) => [message("Today at 4:02 PM", ...parts)];
      const clean = (change) => ({ open: 0, notice: "", undo: null, ...change });
      const task = state.tasks.find((one) => one.id === state.open);
      const lists = ["No list", ...state.lists];

      if (task) {
        const due = task.due.startsWith("By") ? "Due today by" + task.due.slice(2) : task.due === "Any time" ? "Due today" : task.due;
        return show(card("", dim(tickbox(task.done), task.done ? "Done" : "To do"), big(task.done ? cut(task.text) : task.text), due && dim(due), task.list && dim("🗂️ " + task.list)), keys(
          key(task.done ? "Undo" : "Done", () => {
            task.done = !task.done;
            task.old = false;
            act(clean(), task.done ? "Done." : "Not done.");
          }, task.done ? "" : "go"),
          key("Edit", () => act.ask("Edit task", [
            { label: "Task", value: task.text, max: 200 },
            { label: "Due", options: ["Keep this date", ...Object.keys(DUES)], hint: TYPED },
            { label: "List", options: lists, value: task.list || "No list" }
          ], (text, when, list) => {
            Object.assign(task, { text, list: list === "No list" ? "" : list }, DUES[when]);
            act(clean({ notice: "✅ Saved" }), "Saved.");
          })),
          key("Delete", () => act(clean({ tasks: state.tasks.filter((one) => one !== task), undo: state.tasks, notice: "🗑️ Deleted " + task.text }), "Deleted."), "red"),
          key("Back to list", () => act(clean()))
        ));
      }

      const here = state.tasks.filter((one) => !state.list || one.list === state.list);
      const part = (one) => one.done && one.old ? "Done" : one.part;
      const sorted = PARTS.flatMap((name) => here.filter((one) => part(one) === name));
      const dated = state.tasks.some((one) => one.due);
      const done = here.filter((one) => one.done).length;
      const rows = sorted.flatMap((one, index) => [
        dated && (!index || part(one) !== part(sorted[index - 1])) && make("div", "group", part(one)),
        row(one, [one.due, !state.list && one.list].filter(Boolean).join("  •  "), act)
      ]);
      const pickList = (choice) => {
        if (choice === "new") {
          return act.ask("New list", [{ label: "Name of the list", max: 30 }], (name) => {
            const same = state.lists.find((one) => one.toLowerCase() === name.toLowerCase());
            if (!same && state.lists.length >= 5) return act(clean({ notice: "That's all 5 lists. Delete one first." }), "That's all 5 lists.");
            act(clean({ list: same || name, lists: same ? state.lists : [...state.lists, name] }), "List opened.");
          });
        }
        if (choice === "rename") {
          return act.ask("Rename list", [{ label: "Name of the list", value: state.list, max: 30 }], (name) => {
            for (const one of state.tasks) if (one.list === state.list) one.list = name;
            act(clean({ list: name, lists: [...new Set(state.lists.map((one) => one === state.list ? name : one))] }), "Renamed.");
          });
        }
        if (choice === "delete") {
          for (const one of here) one.list = "";
          return act(clean({ list: "", lists: state.lists.filter((one) => one !== state.list), notice: "🗑️ Deleted the list " + state.list + ". Its tasks are still here." }), "List deleted.");
        }
        act(clean({ list: choice.slice(5) }), "List opened.");
      };
      return show(card("",
        big(state.list || "Your to-do list"),
        !here.length && dim("Nothing to do. Add tasks below."),
        state.notice && make("div", "", state.notice),
        ...rows,
        here.length > 0 && make("p", "count", done + " of " + here.length + (here.length === 1 ? " task done" : " tasks done") + (done === here.length ? ". All finished! 🎉" : "")),
        here.length > 0 && menu("Edit or delete a task", sorted.map((one) => [one.text, one.id]), null, (id) => act(clean({ open: Number(id) }))),
        menu("Switch list", [
          ["All tasks", "list-"], ...state.lists.map((name) => [name, "list-" + name]), ["➕ New list", "new"],
          ...(state.list ? [["✏️ Rename this list", "rename"], ["🗑️ Delete this list", "delete"]] : [])
        ], "list-" + state.list, pickList)
      ), keys(
        key("Add tasks", () => act.ask("Add tasks", [
          { label: "Tasks", long: true, max: 400, hint: "Write one on each line." },
          { label: "Due", options: Object.keys(DUES), hint: TYPED }
        ], (text, when) => {
          const lines = text.split("\n").map((line) => line.replace(/^\s*[-*•]\s+/, "").trim().slice(0, 200)).filter(Boolean);
          const fit = lines.slice(0, Math.max(0, ROOM - here.length));
          const added = fit.map((line, index) => ({ id: state.made + index + 1, text: line, list: state.list, ...DUES[when] }));
          const notice = fit.length < lines.length ? "This demo only has room for " + ROOM + " tasks. Memo keeps 200." : "✅ Added " + (lines.length === 1 ? lines[0] : lines.length + " tasks");
          act(clean({ tasks: [...state.tasks, ...added], made: state.made + fit.length, notice }), "Added.");
        }), "blue"),
        state.undo ? key("↩️ Undo delete", () => act(clean({ tasks: state.undo, notice: "↩️ Put back" }), "Put back."))
          : done > 0 && key("Clear done", () => act(clean({
            tasks: state.tasks.filter((one) => !here.includes(one) || !one.done), undo: state.tasks, notice: "🗑️ Cleared " + done + (done === 1 ? " done task" : " done tasks")
          }), "Cleared."))
      ));
    });
  };

  const NOTES = [
    { id: 1, name: "Gift ideas", text: "Blue scarf, the big jigsaw, a plant for the kitchen", color: "Pink", pinned: true },
    { id: 2, name: "Locker code", text: "Ask at the front desk if it sticks", color: "Yellow" },
    { id: 3, name: "Film list", text: "The one with the lighthouse, then the space one", color: "White" }
  ];
  const copies = () => NOTES.map((note) => ({ ...note }));

  const notes = (root) => {
    const COLORS = { Pink: ["🩷", "is-pink"], Yellow: ["💛", ""], White: ["🤍", "is-white"] };
    const ROOM = 6;
    play(root, "Try it: notes in Memo", "Press a button", () => ({ open: 0, saved: "", notice: "", undo: null, made: 3, notes: copies() }), (state, act) => {
      const show = (...parts) => [message("Today at 5:15 PM", ...parts)];
      const clean = (change) => ({ open: 0, saved: "", notice: "", undo: null, ...change });
      const ask = (heading, note, done) => act.ask(heading, [
        { label: "Name", value: note && note.name, max: 50 },
        { label: "Note", value: note && note.text, long: true, max: 300 },
        { label: "Color", options: Object.keys(COLORS), value: note && note.color }
      ], done);
      const restore = () => act(clean({ notes: state.undo.notes, notice: "↩️ Put back" }), "Put back.");
      const note = state.notes.find((one) => one.id === state.open);

      if (state.undo && state.undo.name) {
        return show(card("is-grey", dim("🗑️ Note removed"), big(cut(state.undo.name))), keys(key("↩️ Put it back", restore), key("All notes", () => act(clean()))));
      }
      if (note) {
        const fresh = state.saved === "Note added";
        const without = state.notes.filter((one) => one !== note);
        return show(card(COLORS[note.color][1], state.saved && dim("✅ " + state.saved), big((note.pinned ? "📌 " : "📝 ") + note.name), make("div", "words", note.text)), keys(
          key("Edit", () => ask("Edit note", note, (name, text, color) => {
            Object.assign(note, { name, text, color });
            act({ saved: "Saved" }, "Saved.");
          })),
          fresh ? key("Undo", () => act(clean({ notes: without, undo: { notes: state.notes, name: note.name } }), "Removed."))
            : key(note.pinned ? "Unpin" : "Pin", () => {
              note.pinned = !note.pinned;
              act({ saved: note.pinned ? "Pinned" : "Unpinned" }, note.pinned ? "Pinned." : "Unpinned.");
            }, "", "pin"),
          !fresh && key("Delete", () => act(clean({ notes: without, undo: { notes: state.notes }, notice: "🗑️ Deleted " + note.name }), "Deleted."), "red"),
          key("Back to notes", () => act(clean()))
        ));
      }

      const sorted = [...state.notes].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || a.id - b.id);
      return show(card("is-pink",
        big("📝 Your notes"),
        dim(sorted.length ? sorted.length + " of 100" : "No notes yet. Write one below."),
        state.notice && make("div", "", state.notice),
        ...sorted.map((one) => make("div", "entry", (one.pinned ? "📌 " : COLORS[one.color][0] + " ") + one.name, make("small", "", one.text.length > 90 ? one.text.slice(0, 89) + "…" : one.text))),
        sorted.length > 0 && menu("Open a note", sorted.map((one) => [one.name, one.id]), null, (id) => act(clean({ open: Number(id) })))
      ), keys(
        state.notes.length < ROOM ? key("New note", () => ask("New note", null, (name, text, color) => {
          act(clean({ made: state.made + 1, open: state.made + 1, saved: "Note added", notes: [...state.notes, { id: state.made + 1, name, text, color }] }), "Note added.");
        }), "blue") : make("div", "aside", "That's all the room in this demo. Memo keeps 100."),
        state.undo && key("↩️ Undo delete", restore)
      ));
    });
  };

  const SPANS = ["Monday to Friday", "Every day", "Saturday and Sunday"];
  const minutes = (text) => {
    const [hour, minute] = text.split(":").map(Number);
    return hour * 60 + minute;
  };
  const typedTime = (minute) => String(Math.floor(minute / 60)).padStart(2, "0") + ":" + String(minute % 60).padStart(2, "0");

  const briefs = (root) => {
    const KINDS = ["Daily brief", "Weekly brief"];
    const NOW = 6 * DAY + 1061;
    const comes = (brief) => {
      const spans = { [SPANS[0]]: WEEKDAYS, [SPANS[1]]: undefined, [SPANS[2]]: [5, 6] };
      return next(NOW, brief.minute, brief.days in spans ? spans[brief.days] : [DAYS.indexOf(brief.days)]);
    };
    play(root, "Try it: daily and weekly briefs from Memo", "Press a button", () => ({
      notice: "", dm: 1, sent: false,
      briefs: [{ on: false, minute: 435, days: SPANS[0] }, { on: true, minute: 1080, days: "Sunday" }],
      tasks: [{ id: 1, text: "Return library book", due: "Due yesterday" }, { id: 2, text: "Buy a birthday card", due: "Any time" }]
    }), (state, act) => {
      const settings = state.briefs.map((brief, kind) => make("div", "kindred",
        make("div", "", make("strong", "", KINDS[kind]), brief.on ? ": on" : ": off"),
        dim(brief.days + " at " + clock(brief.minute)),
        keys(
          key(brief.on ? "Turn off" : "Turn on", () => {
            const other = 1 - kind;
            brief.on = !brief.on;
            const change = brief.on ? { dm: kind, sent: false } : !state.sent && state.dm === kind ? { dm: state.briefs[other].on ? other : -1 } : {};
            act({ notice: brief.on ? "✅ " + KINDS[kind] + " is on" : KINDS[kind] + " is off", ...change }, KINDS[kind] + (brief.on ? " is on." : " is off."));
          }, brief.on ? "" : "go", "switch-" + kind),
          key("Change time", () => act.ask(KINDS[kind], [
            { label: "What time?", type: "time", value: typedTime(brief.minute) },
            { label: kind ? "Which day?" : "Which days?", options: kind ? DAYS : SPANS, value: brief.days }
          ], (time, days) => {
            Object.assign(brief, { on: true, minute: minutes(time), days });
            act({ dm: kind, sent: false, notice: "✅ " + KINDS[kind] + " is on" }, KINDS[kind] + " is on.");
          })),
          key("Send one now", () => act({ dm: kind, sent: true, notice: "📨 Sending one to your DMs" }, "Sent."), "", "send-" + kind)
        )));
      const first = message(moment(NOW), card("", big("☀️ Your briefs"), state.notice && make("div", "", state.notice), ...settings));
      if (state.dm < 0) return [first, make("div", "aside", "Nothing comes until you turn one on, or press Send one now.")];

      const at = state.sent ? NOW + 1 : comes(state.briefs[state.dm]);
      const [late, today] = state.tasks;
      const done = state.tasks.filter((task) => task.done).length;
      const hour = state.briefs[0].minute / 60;
      const entry = (name, ...lines) => make("div", "entry", ...[name].flat(), ...lines.filter(Boolean).map((line) => make("small", "", ...[line].flat())));
      const parts = state.dm === 0 ? [
        big("Good " + (hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening") + " Fish"),
        make("div", "group", "Overdue"), row(late, late.due, act),
        make("div", "group", "Due today"), row(today, today.due, act),
        make("div", "group", "Reminders"), entry("⏰ Call Grandma", "7:00 PM"),
        make("p", "count", done + " of 2 tasks done")
      ] : [
        big("Your week, Fish"), "✅ You finished " + (6 + done) + " tasks this week",
        !late.done && make("div", "group", "Still overdue"), !late.done && entry([tickbox(), late.text], late.due),
        make("div", "group", "The week ahead"),
        entry("Today", !today.done && [tickbox(), today.text], "⏰ Call Grandma  •  7:00 PM"),
        entry("Tomorrow", [tickbox(), "Hand in science project"]),
        entry(DAYS[(Math.floor(at / DAY) + 4) % 7], "⏰ Football practice  •  4:30 PM")
      ];
      return [first, message(moment(at), card("", ...parts))];
    });
  };
  const hero = (root) => {
    const repeat = "Repeats every Monday at 7:30 AM";
    play(root, "Try it: a reminder from Memo", "", () => ({ dm: "ring", at: 450 }), (state, act) => [ring(state, act, {
      text: "Pack football kit", repeat, today: 0, card: () => card("", big("Pack football kit"), dim(repeat))
    })]);
  };

  const miniReminder = (root) => {
    play(root, "Try it: a reminder in Memo", "", () => ({ removed: false }), (state, act) => state.removed ? [
      big("Reminder removed"), cut("Hand in the art form"),
      keys(key("Put it back", () => act({ removed: false }, "Put back.")))
    ] : [
      big("Reminder set"), "Hand in the art form", dim("Tomorrow at 5:00 PM"),
      keys(key("Undo", () => act({ removed: true }, "Removed.")))
    ]);
  };

  const ticks = (list, changed) => {
    list.classList.add("live");
    for (const item of list.children) {
      const tick = button("tick", "", () => {
        const done = item.classList.toggle("done");
        tick.setAttribute("aria-pressed", String(done));
        news.textContent = tick.textContent + (done ? " is done." : " is not done.");
        if (changed) changed();
      });
      tick.append(...item.childNodes);
      tick.setAttribute("aria-pressed", String(item.classList.contains("done")));
      item.append(tick);
    }
  };
  const label = (root, text) => {
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", text);
  };
  const miniTodo = (root) => {
    label(root, "Try it: a to-do list in Memo");
    ticks(root.querySelector(".ticks"));
  };

  const miniNote = (root) => {
    label(root, "Try it: find a note in Memo");
    const input = make("input");
    const found = make("div", "");
    const show = () => {
      const typed = input.value.trim();
      const wanted = typed.toLowerCase();
      const byName = NOTES.filter((note) => note.name.toLowerCase().includes(wanted));
      const hits = byName.length ? byName : NOTES.filter((note) => note.text.toLowerCase().includes(wanted));
      const count = hits.length + (hits.length === 1 ? " note" : " notes") + (typed ? " found for “" + typed + "”" : "");
      found.replaceChildren(...(hits.length === 1
        ? [dim(count), big(hits[0].name), hits[0].text, hits[0].pinned && dim("Pinned")]
        : [dim(hits.length ? count : "Nothing found for “" + typed + "”"), ...hits.map((note) => big(note.name))]).filter(Boolean));
    };
    input.type = "search";
    input.value = "gift";
    input.maxLength = 30;
    input.placeholder = "Find a note";
    input.setAttribute("aria-label", "Find a note by its name, or by what it says");
    input.addEventListener("input", show);
    found.setAttribute("aria-live", "polite");
    root.replaceChildren(input, found);
    show();
    root.style.minHeight = root.offsetHeight + "px";
  };

  const miniBrief = (root) => {
    play(root, "Try it: the daily brief in Memo", "", () => ({ minute: 435, days: SPANS[0] }), (state, act) => [
      big("Daily brief is on"), state.days + " at " + clock(state.minute), dim("Skips empty days"),
      keys(key("Change time", () => act.ask("Daily brief", [
        { label: "What time?", type: "time", value: typedTime(state.minute) },
        { label: "Which days?", options: SPANS, value: state.days }
      ], (time, days) => act({ minute: minutes(time), days }, "Saved."))))
    ]);
  };

  const fromMessage = (root) => {
    const TEXT = "The tournament is at 8:30 PM, remember to show up this time.";
    const FROM = "From Blake in #group-project";
    const [left, right] = root.querySelectorAll(".chat");
    const target = left.querySelector(".picked");
    const top = right.querySelector(".chat-top");
    const where = make("span", "where", ...top.childNodes);
    const heads = { remind: [...where.childNodes], other: [make("span", "hash", "#"), "group-project"] };
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    top.append(where);

    const jump = () => {
      target.classList.remove("flash");
      void target.offsetWidth;
      target.classList.add("flash");
      target.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth", block: "nearest" });
      news.textContent = "Back at the message from Blake.";
    };
    const link = () => button("jump", "Go to message", jump);
    const reply = (...parts) => message("Wednesday at 5:43 PM", ...parts, make("div", "only", "Only you can see this"));

    const start = play(right, "Try it: what Memo sends back", "Press a button", () => ({ kind: "remind", view: "added", task: { id: 1, text: TEXT }, dm: "ring", at: 2 * DAY + 1200 }), (state, act) => {
      const removed = (what) => [reply(card("is-grey", dim("🗑️ " + what + " removed"), big(cut(what === "Task" ? TEXT : "Message from Blake"))), keys(key("↩️ Put it back", () => act({ view: "added" }, "Put back."))))];
      if (state.kind === "todo") {
        if (state.view === "removed") return removed("Task");
        if (state.view === "list") {
          return [reply(card("", big("Your to-do list"), row(state.task, "", act), make("p", "count", state.task.done ? "1 of 1 task done. All finished! 🎉" : "0 of 1 task done")))];
        }
        return [reply(card("", dim(tickbox(), "Task added"), big(TEXT), dim("💬 " + FROM), dim("1 task to do")), keys(
          key("Undo", () => act({ view: "removed" }, "Removed.")), key("See my list", () => act({ view: "list" }))))];
      }
      if (state.kind === "note") {
        if (state.view === "removed") return removed("Note");
        return [reply(card("is-pink", dim("✅ Note added"), big("📝 Message from Blake"), dim("💬 " + FROM), TEXT), keys(key("Undo", () => act({ view: "removed" }, "Removed."))), link())];
      }
      return [ring(state, act, {
        text: TEXT, card: () => card("is-pink", big("You asked to be reminded"), make("div", "quote", TEXT), dim(FROM), link())
      })];
    }, () => choose(0));

    label(left, "Try it: the right-click menu on a message from Blake");
    left.querySelector(".chat-top").append(make("span", "tip", "Pick one from the menu"));
    const kinds = ["remind", "todo", "note"];
    const items = [...left.querySelectorAll(".menus ul:last-child li")];
    const choose = (index) => {
      buttons.forEach((one, spot) => one.setAttribute("aria-pressed", String(spot === index)));
      where.replaceChildren(...(index ? heads.other : heads.remind));
    };
    const buttons = items.map((item, index) => {
      const pick = button("", "", () => {
        choose(index);
        start({ kind: kinds[index] }, ["Memo reminds you at 8 PM.", "Task added.", "Note added."][index]);
      });
      pick.append(...item.childNodes);
      pick.setAttribute("aria-pressed", String(!index));
      item.className = "live";
      item.append(pick);
      return pick;
    });
  };

  const places = (root) => {
    const lists = [...root.querySelectorAll(".ticks")];
    const chats = [...root.querySelectorAll(".chat")];
    lists.forEach((list, index) => {
      label(chats[index], "Try it: the same to-do list in another chat");
      chats[index].querySelector(".chat-top").append(make("span", "tip", "Tick a task"));
      ticks(list, () => {
        const done = [...list.children].map((item) => item.classList.contains("done"));
        for (const other of lists) {
          [...other.children].forEach((item, spot) => {
            item.classList.toggle("done", done[spot]);
            item.firstElementChild.setAttribute("aria-pressed", String(done[spot]));
          });
        }
      });
    });
  };

  const DEMOS = { hero, reminders, todo, notes, briefs, places, message: fromMessage, "mini-reminder": miniReminder, "mini-todo": miniTodo, "mini-note": miniNote, "mini-brief": miniBrief };
  for (const root of document.querySelectorAll("[data-demo]")) DEMOS[root.dataset.demo](root);
  for (const line of document.querySelectorAll("[data-try]")) line.hidden = false;
}
