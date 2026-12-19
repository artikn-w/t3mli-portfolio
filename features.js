function cafe() {
  document.body.classList.add("cafe");
  const products = [
    ["Капучино", 220, "250 мл", "1572442388796-11668a67e53d"],
    ["Флэт уайт", 270, "200 мл", "1509042239860-f550ce710b93"],
    ["Фильтр", 190, "300 мл", "1442512595331-e89e73853f31"],
    ["Круассан", 240, "80 г", "1555507036-ab1f4038808a"],
    ["Синнабон", 290, "110 г", "1509365465985-25d11c17e812"],
    ["Чизкейк", 350, "130 г", "1533134242443-d4fd215305ad"],
  ];
  let cart = get("forma3", []),
    cat = 0,
    mode = 0,
    last = get("receipt", null);
  const total = () => cart.reduce((a, x) => a + x.q * x.price, 0);
  const lines = () =>
    cart
      .map(
        (x, i) =>
          `<div class="orderline"><div><strong>${x.name}</strong><small>${x.opts}</small></div><b>${money(x.q * x.price)}</b><div><button data-delta="${i}" value="-1">−</button> ${x.q} <button data-delta="${i}" value="1">+</button></div></div>`,
      )
      .join("");
  function render() {
    save("forma3", cart);
    app.innerHTML = `<div class="full"><div class="pagehead"><strong class="word">forma.</strong><div class="row">${last ? '<button id="repeat">Повторить заказ</button>' : ""}<button id="basket">Мой заказ · ${money(total())}</button></div></div>
 <div class="coffeehero"><small>FORMA COFFEE &nbsp; / &nbsp; 08–21</small><h1>Кофе в вашем ритме.</h1></div>
 <div class="shopbody"><div><div class="row tabs">${["Всё меню", "Кофе", "Выпечка", "Десерты"].map((s, i) => `<button data-cat="${i}" class="${cat === i ? "primary" : ""}">${s}</button>`).join("")}</div>
 <div class="cups">${products.map(([n, p, v, img], i) => (cat && cat !== [1, 1, 1, 2, 2, 3][i] ? "" : `<button data-item="${i}"><img src="coffee/${img}.webp" alt=""><span>${n}</span><small>${v}</small><strong>${money(p)} <b>＋</b></strong></button>`)).join("")}</div></div>
 <section class="ticket" id="cart"><h2>Ваш заказ</h2><div class="tabs row">${["С собой", "В зале"].map((s, i) => `<button data-mode="${i}" class="${mode === i ? "active" : ""}">${s}</button>`).join("")}</div>${lines() || "<p>Добавьте кофе и выберите молоко и добавки.</p>"}
 <button class="primary wide" id="checkout" ${cart.length ? "" : "disabled"}>Оформить · ${money(total())}</button></section></div></div><dialog></dialog>`;
    $("#basket").onclick = () =>
      $("#cart").scrollIntoView({ behavior: "smooth" });
    bind("[data-mode]", (b) => {
      mode = +b.dataset.mode;
      render();
    });
    bind("[data-cat]", (b) => {
      cat = +b.dataset.cat;
      render();
    });
    bind("[data-delta]", (b) => {
      cart[+b.dataset.delta].q += +b.value;
      cart = cart.filter((x) => x.q);
      render();
    });
    bind("[data-item]", (b) => {
      const i = +b.dataset.item,
        [name, p, v, img] = products[i],
        d = $("dialog");
      d.innerHTML = `<img class="drink" src="coffee/${img}.webp" alt=""><h2>${name} · ${v}</h2><form>${i < 3 ? `<label>Молоко<select><option value="0">${i === 2 ? "Без молока" : "Обычное"}</option><option value="60">Овсяное +60 ₽</option><option value="80">Кокосовое +80 ₽</option></select></label><label>Добавки<select><option value="0">Без добавок</option><option value="40">Карамель +40 ₽</option><option value="70">Шот эспрессо +70 ₽</option></select></label>` : ""}<button class="primary wide"></button></form><button class="dismiss">Отмена</button>`;
      const inputs = [...d.querySelectorAll("select")],
        price = () => inputs.reduce((a, x) => a + Number(x.value), p);
      const refresh = () =>
        (d.querySelector("form button").textContent =
          "Добавить · " + money(price()));
      d.onchange = refresh;
      refresh();
      $(".dismiss").onclick = () => d.close();
      d.querySelector("form").onsubmit = (e) => {
        e.preventDefault();
        const opts =
          inputs
            .map((x) => x.selectedOptions[0].text.split(" +")[0])
            .join(" · ") || v;
        const x = cart.find((x) => x.name === name && x.opts === opts);
        if (x) x.q++;
        else cart.push({ name, opts, price: price(), q: 1 });
        d.close();
        render();
        toast(name + " в заказе · " + money(total()));
      };
      d.showModal();
    });
    if (last)
      $("#repeat").onclick = () => {
        cart = structuredClone(last.cart);
        mode = last.mode;
        render();
        $("#basket").click();
      };
    $("#checkout").onclick = () => {
      const d = $("dialog"),
        sum = total(),
        way = mode ? "В зале" : "С собой";
      d.innerHTML = `<h2>${way} · ${money(sum)}</h2><p>Демо без оплаты</p><label>Приготовить<select><option>Через 10 минут</option><option>Через 20 минут</option><option>Через 30 минут</option></select></label><button class="primary wide">Подтвердить заказ</button><button class="dismiss">Назад</button>`;
      $(".dismiss").onclick = () => d.close();
      d.querySelector(".primary").onclick = () => {
        const time = d.querySelector("select").value,
          num = (last?.num || 120) + 1;
        last = { cart, mode, num };
        save("receipt", last);
        const receipt = [
          `Forma №${num}`,
          way,
          time,
          ...cart.map(
            (x) => `${x.name} · ${x.opts} × ${x.q} = ${money(x.price * x.q)}`,
          ),
          money(sum),
          "Демонстрационный заказ",
        ].join("\n");
        d.innerHTML = `<h2>Заказ №${num}</h2><p>${way} · ${time} · ${money(sum)}</p><button class="primary wide">Скачать демо-чек</button><button class="dismiss">Готово</button>`;
        d.querySelector(".primary").onclick = () =>
          download("Forma-" + num + ".txt", receipt);
        cart = [];
        save("forma3", cart);
        d.onclose = render;
        $(".dismiss").onclick = () => d.close();
      };
      d.showModal();
    };
  }
  render();
}
function bind(selector, fn) {
  document.querySelectorAll(selector).forEach((b) => (b.onclick = () => fn(b)));
}
function board(v, orders, commit) {
  const stages = ["В работе", "Оплачен", "Отменён"];
  v.innerHTML = `<div class="board">${stages
    .map((s, i) => {
      const list = orders.filter((x) => x.status === s);
      return `<section data-lane="${i}"><h2>${s} <small>${list.length}</small></h2><strong>${money(list.reduce((a, x) => a + x.total, 0))}</strong>${list.map((o) => `<article draggable="true" data-order="${o.id}"><button data-edit="${o.id}"><small>#${o.id} · ${esc(o.date)}</small>${esc(o.client)}<small>${esc(o.service)}</small>${money(o.total)}</button><select aria-label="Статус заказа ${o.id}">${stages.map((n) => `<option ${s === n ? "selected" : ""}>${n}</option>`).join("")}</select></article>`).join("")}</section>`;
    })
    .join("")}</div>`;
  const change = (id, s) => {
    let o = orders.find((o) => o.id === +id);
    if (!o || o.status === s) return;
    o.status = s;
    commit();
  };
  v.querySelectorAll("article").forEach((el) => {
    el.ondragstart = (e) =>
      e.dataTransfer.setData("text/plain", el.dataset.order);
    el.querySelector("select").onchange = (e) =>
      change(el.dataset.order, e.target.value);
  });
  v.querySelectorAll("section").forEach((el) => {
    el.ondragover = (e) => {
      e.preventDefault();
      el.style.outline = "2px solid #7555ff";
    };
    el.ondragleave = () => (el.style.outline = "");
    el.ondrop = (e) => {
      e.preventDefault();
      el.style.outline = "";
      change(e.dataTransfer.getData("text/plain"), stages[el.dataset.lane]);
    };
  });
}
function appointments(current, list, bubble, choices) {
  let bookings = get("bookings", []);
  $(".chat-grid").insertAdjacentHTML(
    "beforebegin",
    `<div class="row tabs"><button id="agenda">Расписание</button><button id="editor">Сценарий бота</button><button id="ical">Экспорт CSV</button></div>`,
  );
  $(".nodes").insertAdjacentHTML(
    "beforebegin",
    '<section id="schedule"></section>',
  );
  const days = Array.from({ length: 7 }, (_, i) => {
    let d = new Date();
    d.setDate(d.getDate() + i);
    return d.toLocaleDateString("ru-RU", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  });
  let day = days[0];
  function view(edit) {
    $(".nodes").hidden = !edit;
    $("#schedule").hidden = edit;
    $("#agenda").classList.toggle("active", !edit);
    $("#editor").classList.toggle("active", edit);
  }
  $("#agenda").onclick = () => {
    view(false);
    draw();
  };
  $("#editor").onclick = () => view(true);
  $("#ical").onclick = () =>
    download("atlas.csv", "\ufeff" + csv(bookings), "text/csv");
  const busy = (d, t) => bookings.find((x) => x.day === d && x.time === t);
  function draw() {
    $("#ical").disabled = !bookings.length;
    $("#schedule").innerHTML =
      `<h2>Запись на неделю</h2><div class="week">${days.map((d, i) => `<button data-day="${i}" class="${d === day ? "primary" : ""}">${d.slice(0, 2)}<strong>${d.match(/\d+/)[0]}</strong></button>`).join("")}</div>
 ${[
   ...new Set([
     ...list(current().times),
     ...bookings.filter((x) => x.day === day).map((x) => x.time),
   ]),
 ]
   .sort()
   .map((t, i) => {
     let x = busy(day, t);
     return `<div class="slot"><strong>${esc(t)}</strong><span>${x ? esc(x.service) : "Свободно"}</span>${x ? `<button data-cancel="${bookings.indexOf(x)}">Отменить</button>` : "<i></i>"}</div>`;
   })
   .join(
     "",
   )}<p>Записей за неделю · ${bookings.filter((x) => days.includes(x.day)).length}</p>`;
    bind("[data-day]", (b) => {
      day = days[b.dataset.day];
      draw();
    });
    bind("[data-cancel]", (b) => {
      bookings.splice(+b.dataset.cancel, 1);
      save("bookings", bookings);
      start();
    });
  }
  function start() {
    draw();
    const c = current();
    $("#chat").replaceChildren();
    bubble(c.welcome);
    choices(list(c.services), (s) => {
      bubble("Выберите день");
      choices(days.slice(), (d) => {
        day = d;
        draw();
        const times = [...new Set(list(c.times))].filter((t) => !busy(d, t));
        if (!times.length) {
          bubble("На этот день мест нет");
          choices(["Начать заново"], start);
          return;
        }
        bubble("Свободное время");
        choices(times, (t) => {
          bubble(`${s} · ${d} · ${t}`);
          choices(["Подтвердить", "Изменить"], (v) => {
            if (v === "Изменить" || busy(d, t)) return start();
            bookings.push({ day: d, time: t, service: s });
            save("bookings", bookings);
            draw();
            bubble(c.confirm);
            choices(["Новая запись"], start);
          });
        });
      });
    });
  }
  view(false);
  return start;
}
function workbook(rows) {
  const xml = (s) =>
    fflate.strToU8('<?xml version="1.0" encoding="UTF-8"?>' + s);
  const base = "http://schemas.openxmlformats.org/",
    sheet = base + "spreadsheetml/2006/main",
    rel = base + "officeDocument/2006/relationships",
    mime = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
  const link = (key, path) =>
    xml(
      `<Relationships xmlns="${base}package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${key}" Target="${path}"/></Relationships>`,
    );
  const cells = rows
    .map(
      (row) =>
        "<row>" +
        row
          .map((v) =>
            typeof v === "number"
              ? `<c><v>${v}</v></c>`
              : `<c t="inlineStr"><is><t xml:space="preserve">${esc(String(v).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, ""))}</t></is></c>`,
          )
          .join("") +
        "</row>",
    )
    .join("");
  const file = fflate.zipSync({
    "[Content_Types].xml": xml(
      `<Types xmlns="${base}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${mime}sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${mime}worksheet+xml"/></Types>`,
    ),
    "_rels/.rels": link("officeDocument", "xl/workbook.xml"),
    "xl/workbook.xml": xml(
      `<workbook xmlns="${sheet}" xmlns:r="${rel}"><sheets><sheet name="Flow" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    ),
    "xl/_rels/workbook.xml.rels": link("worksheet", "worksheets/sheet1.xml"),
    "xl/worksheets/sheet1.xml": xml(
      `<worksheet xmlns="${sheet}"><cols><col min="1" max="12" width="25" customWidth="1"/></cols><sheetData>${cells}</sheetData></worksheet>`,
    ),
  });
  download("Flow.xlsx", file, mime + "sheet");
}
function wholesale(getRows) {
  const full = $(".full");
  full.insertAdjacentHTML(
    "beforebegin",
    '<div class="full" id="switch"><button id="price">Оптовый заказ</button> <button id="clean">Обработка CSV</button></div><div class="full" id="order"></div>',
  );
  const el = $("#order");
  const rows = [
    ["CO-21", "Бразилия Серрадо", 1200, 1, 6],
    ["CO-22", "Эфиопия Гуджи", 1650, 1, 3],
    ["CO-27", "Колумбия Уила", 1480, 1, 0],
    ["ML-04", "Молоко овсяное", 175, 1.05, 12],
    ["SY-10", "Сироп ванильный", 560, 0.8, 0],
    ["SY-12", "Сироп карамельный", 540, 0.8, 0],
    ["TE-09", "Чай ассам", 890, 0.5, 0],
  ];
  let q = get(
    "bulk",
    rows.map((r) => r[4]),
  );
  el.innerHTML = `<div class="pagehead"><div><h1>Поставка в кофейню</h1><p>Прайс-лист / Склад № 01</p></div><button id="clear">Очистить заказ</button></div><div class="bulk"><section class="card"><input id="find" placeholder="Поиск по названию или артикулу" aria-label="Поиск">
 ${rows.map(([sku, n, p, w], i) => `<div class="sku"><div><small>${sku} · ${w} кг</small><strong>${n}</strong></div><b>${money(p)}</b><div><button data-step="${i}" value="-1">−</button><input type="number" aria-label="${n}" min="0" max="9999" data-q="${i}" value="${q[i]}"><button data-step="${i}" value="1">+</button></div></div>`).join("")}</section>
 <aside class="summary"><small>К ОПЛАТЕ</small><h1 id="cost"></h1><progress max="20000"></progress><p id="left"></p><div id="weight"></div><label>Покупатель<input id="company" value="Forma Coffee" maxlength="80"></label><button class="wide" id="excel">Скачать заказ · XLSX ↓</button><p>Демо · заказ остаётся у вас</p></aside></div>`;
  function recalc() {
    save("bulk", q);
    let total = 0,
      weight = 0;
    const list = [];
    rows.forEach(([sku, n, p, w], i) => {
      if (q[i]) {
        total += p * q[i];
        weight += w * q[i];
        list.push([sku, n, p, q[i], p * q[i], +(w * q[i]).toFixed(2)]);
      }
    });
    $("#cost").textContent = money(total);
    $("progress").value = total;
    $("#left").textContent =
      total < 20000
        ? "До минимальной суммы " + money(20000 - total)
        : "Минимальная сумма набрана";
    $("#weight").textContent =
      `Позиций · ${list.length}  /  Вес · ${+weight.toFixed(2)} кг`;
    $("#excel").disabled = total < 20000 || !$("#company").value.trim();
    $("#excel").onclick = () =>
      workbook([
        ["Покупатель", $("#company").value],
        ["Артикул", "Наименование", "Цена", "Кол-во", "Сумма", "Вес, кг"],
        ...list,
        ["Итого", "", "", "", total, +weight.toFixed(2)],
      ]);
  }
  function set(i, v) {
    q[i] = Math.max(0, Math.min(9999, Math.floor(+v || 0)));
    $(`[data-q="${i}"]`).value = q[i];
    recalc();
  }
  bind("[data-step]", (b) =>
    set(b.dataset.step, q[b.dataset.step] + Number(b.value)),
  );
  el.querySelectorAll("[data-q]").forEach((x) => {
    x.oninput = () => set(x.dataset.q, x.value);
    x.onfocus = () => x.select();
  });
  $("#clear").onclick = () => q.forEach((v, i) => set(i, 0));
  $("#company").oninput = recalc;
  $("#find").oninput = (e) =>
    el
      .querySelectorAll(".sku")
      .forEach(
        (x, i) =>
          (x.hidden = !rows[i]
            .join(" ")
            .toLowerCase()
            .includes(e.target.value.toLowerCase())),
      );
  function toggle(order) {
    full.hidden = order;
    el.hidden = !order;
    $("#price").classList.toggle("primary", order);
    $("#clean").classList.toggle("primary", !order);
  }
  $("#price").onclick = () => toggle(true);
  $("#clean").onclick = () => toggle(false);
  $("#csv").insertAdjacentHTML(
    "afterend",
    '<button id="xlsx">↓ Excel</button>',
  );
  $("#xlsx").onclick = () => {
    const r = getRows();
    if (!r.length) return toast("Обработайте таблицу");
    workbook([Object.keys(r[0]), ...r.map((x) => Object.values(x))]);
  };
  recalc();
  toggle(true);
}
function monitor(running, failed) {
  const metrics = $(".metrics");
  metrics.insertAdjacentHTML(
    "beforebegin",
    `<section class="monitor"><div><small>НАГРУЗОЧНЫЙ ТЕСТ · МОДЕЛЬ</small><h2 id="rps"></h2><input aria-label="Запросов в секунду" id="load" type="range" min="50" max="2000" step="50" value="${get("rps", 650)}"><label>Реплики · 400 RPS каждая<input id="replicas" type="number" min="1" max="10" value="${get("nodes", 2)}"></label></div><div><div id="stat"></div><svg id="plot" viewBox="0 0 640 103" preserveAspectRatio="none"></svg><button id="scale">Подобрать число реплик</button></div></section>`,
  );
  function draw() {
    const n = Math.max(1, Math.min(10, Math.round(+$("#replicas").value || 1))),
      r = +$("#load").value;
    const a = Array.from({ length: 80 }, (_, i) =>
      Math.round(
        r *
          (0.88 +
            0.16 * Math.cos(i * 0.38) +
            0.075 * Math.sin(i * 1.6) +
            0.06 * Math.sin(i * 0.72)),
      ),
    );
    const peak = Math.max(...a),
      cap = n * 400,
      y = (x) => 101 - Math.min(100, (x * 95) / Math.max(peak, cap));
    save("rps", r);
    save("nodes", n);
    $("#rps").textContent = r + " запросов/с";
    $("#plot").innerHTML =
      a
        .map(
          (v, i) =>
            `<rect x="${i * 8}" width="5" y="${y(v)}" height="${101 - y(v)}" rx="2" fill="${cap < v ? "#ff8b67" : "#72ead2"}"/>`,
        )
        .join("") +
      `<path d="M0 ${y(cap)} H640" stroke="#fff" stroke-dasharray="4 5"/>`;
    $("#stat").textContent =
      "Пик " +
      peak +
      " / лимит " +
      cap +
      " RPS · " +
      (peak > cap ? "перегрузка на " + (peak - cap) : "запас " + (cap - peak));
    $("#scale").onclick = () => {
      $("#replicas").value = Math.ceil(peak / 400);
      draw();
    };
    const m = metrics.querySelectorAll("strong");
    m[1].textContent = Math.min(100, Math.round((100 * r) / cap)) + "%";
    m[2].textContent = Math.min(100, Math.round(20 + (58 * r) / cap)) + "%";
  }
  $("#load").oninput = draw;
  $("#replicas").onchange = () => {
    draw();
    $("#replicas").value = get("nodes", 2);
  };
  draw();
}
