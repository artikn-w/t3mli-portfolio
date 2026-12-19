"use strict";
const $ = (s) => document.querySelector(s),
  app = $("#app"),
  params = new URLSearchParams(location.search),
  preview = params.get("preview") === "1";
const project = ["pulse", "forma", "flow", "atlas", "deploy"].includes(
  params.get("project"),
)
  ? params.get("project")
  : "pulse";
const names = {
  pulse: "Pulse Studio",
  forma: "Forma Coffee",
  flow: "Flow Lab",
  atlas: "Atlas Assistant",
  deploy: "Deploy Console",
};
$("#appName").textContent = names[project];
document.title = names[project] + " / t3mli";
if (preview) document.body.classList.add("preview");
const esc = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const money = (n) =>
  new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  }).format(n);
function get(key, fallback) {
  try {
    if (preview) return fallback;
    const s = localStorage.getItem("t3mli-v2-" + key);
    return s ? JSON.parse(s) : fallback;
  } catch {
    return fallback;
  }
}
function save(key, v) {
  if (!preview)
    try {
      localStorage.setItem("t3mli-v2-" + key, JSON.stringify(v));
    } catch {}
}
let toastTimer;
function toast(t) {
  $("#toast").textContent = t;
  $("#toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("#toast").classList.remove("show"), 3500);
}
function download(name, data, type = "text/plain") {
  const u = URL.createObjectURL(new Blob([data], { type })),
    a = document.createElement("a");
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}
function csv(rows) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]),
    q = (v) => '"' + String(v ?? "").replace(/"/g, '""') + '"';
  return [
    keys.map(q).join(","),
    ...rows.map((r) => keys.map((k) => q(r[k])).join(",")),
  ].join("\n");
}
const dateNow = new Date();
const dayAgo = (n) => {
  const d = new Date(dateNow);
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};
function pulse() {
  const seed = [
    ["Анна Лебедева", "Сайт", 24000, "Оплачен"],
    ["ООО Вектор", "Интерфейс", 18000, "В работе"],
    ["Илья Миронов", "Автоматизация", 12500, "Оплачен"],
    ["Мария Волкова", "Сайт", 35000, "Оплачен"],
    ["Studio North", "Интерфейс", 15200, "В работе"],
    ["Алексей Петров", "Автоматизация", 7800, "Отменён"],
    ["Бюро Пиксель", "Сайт", 29000, "Оплачен"],
    ["Никита Орлов", "Интерфейс", 16000, "Оплачен"],
    ["Анна Лебедева", "Автоматизация", 9900, "Оплачен"],
    ["Ольга Морозова", "Сайт", 32000, "Оплачен"],
    ["ООО Вектор", "Сайт", 43000, "Оплачен"],
    ["Мария Волкова", "Интерфейс", 17500, "Оплачен"],
  ];
  let orders = get(
      "orders",
      seed.map((r, i) => ({
        id: 1048 - i,
        client: r[0],
        service: r[1],
        total: r[2],
        status: r[3],
        date: dayAgo(i < 7 ? i : i * 2),
      })),
    ),
    view = "board",
    period = 30,
    search = "",
    status = "Все";
  const persist = () => save("orders", orders),
    filtered = () =>
      orders.filter(
        (o) =>
          (status === "Все" || o.status === status) &&
          [o.id, o.client, o.service]
            .join(" ")
            .toLowerCase()
            .includes(search.toLowerCase()),
      );
  function tag(s) {
    return (
      '<span class="tag ' +
      (s === "В работе" ? "wait" : s === "Отменён" ? "cancel" : "") +
      '">' +
      esc(s) +
      "</span>"
    );
  }
  function table(list) {
    return (
      '<div class="tablewrap"><table><thead><tr><th>Заказ</th><th>Клиент</th><th>Услуга</th><th>Дата</th><th>Сумма</th><th>Статус</th><th></th></tr></thead><tbody>' +
      list
        .map(
          (o) =>
            "<tr><td>#" +
            o.id +
            "</td><td><strong>" +
            esc(o.client) +
            "</strong></td><td>" +
            esc(o.service) +
            "</td><td>" +
            esc(o.date) +
            "</td><td>" +
            money(o.total) +
            "</td><td>" +
            tag(o.status) +
            '</td><td><button data-edit="' +
            o.id +
            '">Открыть</button></td></tr>',
        )
        .join("") +
      "</tbody></table>" +
      (list.length ? "" : '<div class="empty">Нет подходящих заказов</div>') +
      "</div>"
    );
  }
  function render() {
    const recent = orders.filter((o) => o.date >= dayAgo(period - 1)),
      paid = recent.filter((o) => o.status === "Оплачен"),
      total = paid.reduce((s, o) => s + o.total, 0),
      work = recent.filter((o) => o.status === "В работе").length;
    const buckets = Array.from({ length: 7 }, (_, i) => {
        const a = Math.floor(((6 - i) * period) / 7),
          b = Math.floor(((7 - i) * period) / 7);
        return paid
          .filter((o) => o.date <= dayAgo(a) && o.date >= dayAgo(b - 1))
          .reduce((s, o) => s + o.total, 0);
      }),
      max = Math.max(...buckets, 1);
    const cats = ["Сайт", "Интерфейс", "Автоматизация"].map((n) => ({
        n,
        sum: paid
          .filter((o) => o.service === n)
          .reduce((s, o) => s + o.total, 0),
      })),
      ratio = total ? (cats[0].sum / total) * 100 : 0,
      ratio2 = ratio + (total ? (cats[1].sum / total) * 100 : 0);
    app.innerHTML =
      '<div class="appshell"><aside class="sidebar"><div class="logo"><span class="logomark">P</span> Pulse</div><button data-view="board" class="' +
      (view === "board" ? "active" : "") +
      '">▥ &nbsp; Доска</button><button data-view="overview"  class="' +
      (view === "overview" ? "active" : "") +
      '">◫ &nbsp; Обзор</button><button data-view="orders" class="' +
      (view === "orders" ? "active" : "") +
      '">▤ &nbsp; Заказы</button><button data-view="clients" class="' +
      (view === "clients" ? "active" : "") +
      '">◎ &nbsp; Клиенты</button><div class="foot">Pulse Studio · локальное демо<br>Данные хранятся в браузере</div></aside><div class="workspace"><div class="pagehead"><div><h1>' +
      {
        board: "Доска заказов",
        overview: "Обзор продаж",
        orders: "Управление заказами",
        clients: "Клиентская база",
      }[view] +
      '</h1><p>Pulse Studio · отдел продаж</p></div><div class="toolbar"><button id="export">⇩ Экспорт CSV</button><button class="primary" id="new">+ Новый заказ</button></div></div><div id="view"></div></div></div>';
    const v = $("#view");
    if (view === "board")
      board(v, orders, () => {
        persist();
        render();
      });
    if (view === "overview")
      v.innerHTML =
        '<div class="row" style="margin-bottom:13px">' +
        [7, 30, 90]
          .map(
            (n) =>
              '<button data-days="' +
              n +
              '" class="' +
              (n === period ? "active" : "") +
              '">' +
              n +
              " дней</button>",
          )
          .join("") +
        '</div><div class="metrics">' +
        [
          ["Выручка", money(total), "Оплаченные заказы"],
          ["Всего заказов", recent.length, "За период"],
          ["В работе", work, "Активные заказы"],
          [
            "Средний чек",
            money(paid.length ? total / paid.length : 0),
            "По оплатам",
          ],
        ]
          .map(
            (m) =>
              '<div class="card metric"><small>' +
              m[0] +
              "</small><strong>" +
              m[1] +
              "</strong><em>" +
              m[2] +
              "</em></div>",
          )
          .join("") +
        '</div><div class="grid2"><div class="card"><div class="cardhead"><h2>Динамика выручки</h2><small>' +
        period +
        ' дней</small></div><div class="chart">' +
        buckets
          .map(
            (n, i) =>
              '<div class="chartcol" title="' +
              esc(money(n)) +
              '"><i style="height:' +
              Math.max(3, Math.round((n / max) * 100)) +
              '%"></i><small>' +
              dayAgo(Math.floor(((6 - i) * period) / 7)).slice(5) +
              "</small></div>",
          )
          .join("") +
        '</div></div><div class="card"><div class="cardhead"><h2>По услугам</h2></div><div class="donut" style="background:conic-gradient(#227b63 0 ' +
        ratio +
        "%,#8bcab1 " +
        ratio +
        "% " +
        ratio2 +
        "%,#dceae3 " +
        ratio2 +
        '% 100%)"></div><div class="legend">' +
        cats
          .map(
            (c, i) =>
              '<div><span><i style="background:' +
              ["#227b63", "#8bcab1", "#dceae3"][i] +
              '"></i>' +
              c.n +
              "</span><strong>" +
              money(c.sum) +
              "</strong></div>",
          )
          .join("") +
        '</div></div></div><div class="card"><div class="cardhead"><h2>Последние заказы</h2><button data-view="orders">Все заказы →</button></div>' +
        table(orders.slice(0, 5)) +
        "</div>";
    if (view === "orders") {
      v.innerHTML =
        '<div class="card"><div class="cardhead"><h2>Заказы</h2><div class="toolbar"><input id="search" aria-label="Поиск заказов" placeholder="Поиск по имени, номеру…" value="' +
        esc(search) +
        '"><select id="status" aria-label="Статус">' +
        ["Все", "Оплачен", "В работе", "Отменён"]
          .map(
            (s) =>
              "<option " +
              (s === status ? "selected" : "") +
              ">" +
              s +
              "</option>",
          )
          .join("") +
        '</select></div></div><div id="result"></div></div>';
      const apply = () => {
        $("#result").innerHTML = table(filtered());
        bindEdits();
      };
      $("#search").oninput = (e) => {
        search = e.target.value;
        apply();
      };
      $("#status").onchange = (e) => {
        status = e.target.value;
        apply();
      };
      apply();
    }
    if (view === "clients") {
      const clients = Object.groupBy
        ? Object.groupBy(orders, (o) => o.client)
        : orders.reduce(
            (a, o) => ((a[o.client] ??= []), a[o.client].push(o), a),
            Object.create(null),
          );
      v.innerHTML =
        '<div class="card"><h2>Клиенты (' +
        Object.keys(clients).length +
        ')</h2><div class="tablewrap"><table><thead><tr><th>Имя</th><th>Заказов</th><th>Оплачено</th></tr></thead><tbody>' +
        Object.entries(clients)
          .map(
            ([name, list]) =>
              "<tr><td>" +
              esc(name) +
              "</td><td>" +
              list.length +
              "</td><td>" +
              money(
                list
                  .filter((o) => o.status === "Оплачен")
                  .reduce((s, o) => s + o.total, 0),
              ) +
              "</td></tr>",
          )
          .join("") +
        "</tbody></table></div></div>";
    }
    app.querySelectorAll("[data-view]").forEach(
      (b) =>
        (b.onclick = () => {
          view = b.dataset.view;
          render();
        }),
    );
    app.querySelectorAll("[data-days]").forEach(
      (b) =>
        (b.onclick = () => {
          period = +b.dataset.days;
          render();
        }),
    );
    $("#new").onclick = () => edit();
    $("#export").onclick = () =>
      download(
        "pulse-orders.csv",
        "\uFEFF" + csv(view === "orders" ? filtered() : orders),
        "text/csv;charset=utf-8",
      );
    bindEdits();
  }
  function bindEdits() {
    app
      .querySelectorAll("[data-edit]")
      .forEach((b) => (b.onclick = () => edit(+b.dataset.edit)));
  }
  function edit(id) {
    const old = orders.find((o) => o.id === id),
      d = document.createElement("dialog");
    d.innerHTML =
      '<form><div class="cardhead"><h2>' +
      (old ? "Заказ #" + id : "Новый заказ") +
      '</h2><button type="button" id="closeEdit">✕</button></div><label>Клиент<input required name="client" maxlength="80" value="' +
      esc(old?.client) +
      '"></label><label>Услуга<select name="service">' +
      ["Сайт", "Интерфейс", "Автоматизация"]
        .map(
          (s) =>
            "<option " +
            (s === old?.service ? "selected" : "") +
            ">" +
            s +
            "</option>",
        )
        .join("") +
      '</select></label><div class="formgrid"><label>Сумма, ₽<input type="number" min="0" max="10000000" required name="total" value="' +
      (old?.total ?? "") +
      '"></label><label>Дата<input type="date" name="date" required value="' +
      (old?.date ?? dayAgo(0)) +
      '"></label></div><label>Статус<select name="status">' +
      ["В работе", "Оплачен", "Отменён"]
        .map(
          (s) =>
            "<option " +
            (s === old?.status ? "selected" : "") +
            ">" +
            s +
            "</option>",
        )
        .join("") +
      '</select></label><div class="row"><button class="primary" type="submit">Сохранить</button>' +
      (old
        ? '<button type="button" class="danger" id="delOrder">Удалить демо-заказ</button>'
        : "") +
      "</div></form>";
    document.body.append(d);
    d.showModal();
    d.onclose = () => d.remove();
    d.querySelector("#closeEdit").onclick = () => d.close();
    d.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      f.total = +f.total;
      f.id = id ?? Math.max(1048, ...orders.map((o) => o.id)) + 1;
      if (!f.client.trim()) return;
      orders = old ? orders.map((o) => (o.id === id ? f : o)) : [f, ...orders];
      persist();
      d.close();
      render();
      toast("Заказ сохранён");
    };
    if (old)
      d.querySelector("#delOrder").onclick = () => {
        orders = orders.filter((o) => o.id !== id);
        persist();
        d.close();
        render();
        toast("Демо-заказ удалён");
      };
  }
  render();
}
function parseCSV(input, sep) {
  if (input.length > 2000000) throw Error("Максимальный размер данных: 2 МБ");
  let rows = [],
    row = [],
    field = "",
    quoted = false,
    closed = false;
  const s = input.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
        closed = true;
      } else field += c;
      continue;
    }
    if (c === '"') {
      if (field.length || closed) throw Error("Некорректные кавычки");
      quoted = true;
      continue;
    }
    if (c === sep || c === "\n") {
      row.push(field);
      field = "";
      closed = false;
      if (c === "\n") {
        if (row.some((x) => x.trim())) rows.push(row);
        row = [];
      }
      continue;
    }
    if (closed && c.trim()) throw Error("Символ после закрывающей кавычки");
    if (!closed) field += c;
  }
  if (quoted) throw Error("Не закрыта кавычка");
  row.push(field);
  if (row.some((x) => x.trim())) rows.push(row);
  if (rows.length < 2) throw Error("Нужны заголовки и хотя бы одна строка");
  const headers = rows.shift().map((x) => x.trim());
  if (headers.some((x) => !x) || new Set(headers).size !== headers.length)
    throw Error("Заголовки должны быть непустыми и уникальными");
  if (headers.length > 100) throw Error("Не более 100 колонок");
  return {
    headers,
    rows,
    invalid: rows
      .map((r, i) => (r.length !== headers.length ? i + 2 : null))
      .filter(Boolean),
  };
}
function flow() {
  const sample =
    "name,category,price,stock\nNotebook,Office,690,12\nPen,Office,120,40\nPlanner,Office,890,7\nWebcam,Tech,2490,4\nKeyboard,Tech,3190,9\nNotebook,Office,690,12";
  let result = [],
    headers = [],
    raw = $("#app");
  app.innerHTML =
    '<div class="full"><div class="pagehead"><div><h1>Flow Lab</h1><p>Импорт, очистка и конвертация данных</p></div><div class="toolbar"><button id="sample">Загрузить пример</button><button id="json" class="primary">⇩ JSON</button><button id="csv">⇩ CSV</button></div></div><div class="metrics" id="flowmetrics"></div><div class="editor"><div class="card"><div class="cardhead"><h2>Исходные данные</h2><label style="display:inline-block"><input type="file" id="file" accept=".csv,.txt,text/csv" style="max-width:210px"></label></div><textarea id="source" aria-label="CSV">' +
    sample +
    '</textarea><div class="toolbar" style="margin-top:12px"><label>Разделитель<select id="sep"><option value=",">Запятая (,)</option><option value=";">Точка с запятой (;)</option><option value="tab">Табуляция</option></select></label><div class="checks"><label><input id="dedup" type="checkbox" checked> Убрать дубликаты</label><label><input id="numbers" type="checkbox" checked> Числа</label></div><button id="process" class="primary">Обработать →</button></div></div><div class="card"><div class="cardhead"><h2>Результат JSON</h2><button id="copy">Копировать</button></div><pre class="codeblock" id="jsonout"></pre><div id="flowstatus" role="status" class="subtle"></div><h3 style="margin:12px 0">Колонки результата</h3><div class="checks" id="columns"></div></div></div><div class="card" style="margin-top:15px"><div class="cardhead"><h2>Предпросмотр таблицы</h2><small id="rowcount"></small></div><div id="flowtable"></div></div></div>';
  let parsed,
    chosen = new Set();
  function process(reset = false) {
    try {
      parsed = parseCSV(
        $("#source").value,
        $("#sep").value === "tab" ? "\t" : $("#sep").value,
      );
      if (reset || !headers.length) {
        chosen = new Set(parsed.headers);
      } else {
        chosen = new Set(parsed.headers.filter((h) => chosen.has(h)));
      }
      headers = parsed.headers;
      $("#columns").innerHTML = headers
        .map(
          (h, i) =>
            '<label><input data-column="' +
            i +
            '" type="checkbox" ' +
            (chosen.has(h) ? "checked" : "") +
            "> " +
            esc(h) +
            "</label>",
        )
        .join("");
      $("#columns")
        .querySelectorAll("input")
        .forEach(
          (b) =>
            (b.onchange = () => {
              const h = headers[+b.dataset.column];
              b.checked ? chosen.add(h) : chosen.delete(h);
              transform();
            }),
        );
      transform();
    } catch (e) {
      result = [];
      $("#jsonout").textContent = "";
      $("#flowtable").innerHTML = "";
      $("#columns").innerHTML = "";
      $("#flowstatus").textContent = e.message;
      $("#json").disabled = $("#csv").disabled = $("#copy").disabled = true;
      $("#flowmetrics").innerHTML = "";
    }
  }
  function transform() {
    const seen = new Set();
    let duplicates = 0;
    result = [];
    for (const r of parsed.rows) {
      if (r.length !== headers.length) continue;
      const obj = Object.fromEntries(
        headers.flatMap((h, i) => {
          if (!chosen.has(h)) return [];
          let v = r[i].trim();
          if (
            $("#numbers").checked &&
            /^-?(?:0|[1-9]\d*)(\.\d+)?$/.test(v) &&
            Number.isFinite(Number(v))
          )
            v = Number(v);
          return [[h, v]];
        }),
      );
      const key = JSON.stringify(obj);
      if ($("#dedup").checked && seen.has(key)) {
        duplicates++;
        continue;
      }
      seen.add(key);
      result.push(obj);
    }
    const selected = headers.filter((h) => chosen.has(h));
    if (!selected.length) result = [];
    $("#jsonout").textContent = JSON.stringify(result.slice(0, 100), null, 2);
    $("#rowcount").textContent = result.length + " строк · показано до 50";
    $("#flowtable").innerHTML =
      '<div class="tablewrap"><table><thead><tr>' +
      selected.map((h) => "<th>" + esc(h) + "</th>").join("") +
      "</tr></thead><tbody>" +
      result
        .slice(0, 50)
        .map(
          (o) =>
            "<tr>" +
            selected.map((h) => "<td>" + esc(o[h]) + "</td>").join("") +
            "</tr>",
        )
        .join("") +
      "</tbody></table></div>";
    $("#flowmetrics").innerHTML = [
      ["Исходные строки", parsed.rows.length],
      ["Готовые строки", result.length],
      ["Дубликаты", duplicates],
      ["Ошибки", parsed.invalid.length],
    ]
      .map(
        (m) =>
          '<div class="card metric"><small>' +
          m[0] +
          "</small><strong>" +
          m[1] +
          "</strong></div>",
      )
      .join("");
    $("#flowstatus").textContent = parsed.invalid.length
      ? "Пропущены строки с неверным числом полей: " +
        parsed.invalid.slice(0, 20).join(", ")
      : "Данные обработаны локально.";
    $("#json").disabled =
      $("#csv").disabled =
      $("#copy").disabled =
        !result.length;
  }
  $("#process").onclick = () => process(true);
  $("#sample").onclick = () => {
    $("#source").value = sample;
    $("#sep").value = ",";
    process(true);
  };
  for (const id of ["dedup", "numbers"])
    $("#" + id).onchange = () => process(false);
  $("#sep").onchange = () => process(true);
  $("#file").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 2000000) {
      toast("Максимальный размер файла: 2 МБ");
      return;
    }
    $("#source").value = await f.text();
    process(true);
  };
  $("#json").onclick = () =>
    download(
      "flow-output.json",
      JSON.stringify(result, null, 2),
      "application/json",
    );
  $("#csv").onclick = () =>
    download("flow-output.csv", "\uFEFF" + csv(result), "text/csv");
  $("#copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(result, null, 2));
      toast("JSON скопирован");
    } catch {
      toast("Не удалось скопировать. Используйте скачивание.");
    }
  };
  $("#source").oninput = () => {
    $("#flowstatus").textContent =
      "Нажмите «Обработать», чтобы обновить данные";
    $("#json").disabled = $("#csv").disabled = $("#copy").disabled = true;
  };
  process(true);
  wholesale(() => ($("#csv").disabled ? [] : result));
}
function atlas() {
  const defaults = {
    welcome: "Привет! Выберите услугу, на которую хотите записаться.",
    services: "Стрижка\nУкладка\nОкрашивание",
    times: "10:00\n14:00\n18:00",
    confirm: "Спасибо! Ваша демо-запись создана.",
  };
  let cfg = get("atlas", defaults),
    selected = "",
    time = "";
  app.innerHTML =
    '<div class="full"><div class="pagehead"><div><h1>Atlas Assistant</h1><p>Конструктор сценария записи · локальная симуляция</p></div><div class="toolbar"><button id="reset">Сброс</button><button id="save" class="primary">Сохранить сценарий</button><button id="atlasExport">⇩ JSON</button></div></div><div class="chat-grid"><section class="nodes"><div class="node"><h3>01 · Приветствие</h3><label>Первое сообщение<textarea id="welcome" style="min-height:55px">' +
    esc(cfg.welcome) +
    '</textarea></label></div><div class="connector"></div><div class="node"><h3>02 · Выбор услуги</h3><label>Одна услуга на строку<textarea id="services" style="min-height:70px">' +
    esc(cfg.services) +
    '</textarea></label></div><div class="connector"></div><div class="node"><h3>03 · Выбор времени</h3><label>Один слот на строку<textarea id="times" style="min-height:65px">' +
    esc(cfg.times) +
    '</textarea></label></div><div class="connector"></div><div class="node"><h3>04 · Подтверждение</h3><label>Финальное сообщение<input id="confirm" value="' +
    esc(cfg.confirm) +
    '"></label></div></section><aside><div class="cardhead"><h2>Тест диалога</h2><button id="restart">↻ Начать заново</button></div><div class="chatbox"><div class="chathead"><span class="avatar">A</span> Atlas Assistant</div><div class="chatlog" id="chat" aria-live="polite"></div><div class="chatchoices" id="choices"></div></div><p class="subtle">Сохранение сценария работает в браузере. Telegram API не подключён.</p></aside></div></div>';
  function current() {
    return Object.fromEntries(
      Object.keys(defaults).map((k) => [k, $("#" + k).value.trim()]),
    );
  }
  function list(s) {
    return s
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean)
      .slice(0, 12);
  }
  function bubble(s, me = false) {
    const e = document.createElement("div");
    e.className = "bubble" + (me ? " me" : "");
    e.textContent = s;
    $("#chat").append(e);
    $("#chat").scrollTop = $("#chat").scrollHeight;
  }
  function choices(a, cb) {
    $("#choices").replaceChildren();
    a.forEach((s) => {
      const b = document.createElement("button");
      b.textContent = s;
      b.onclick = () => {
        bubble(s, true);
        cb(s);
      };
      $("#choices").append(b);
    });
  }
  const start = appointments(current, list, bubble, choices);
  $("#restart").onclick = start;
  $("#save").onclick = () => {
    const c = current();
    if (Object.values(c).some((v) => !v)) {
      toast("Заполните все шаги");
      return;
    }
    cfg = c;
    save("atlas", cfg);
    start();
    toast("Сценарий сохранён локально");
  };
  $("#reset").onclick = () => {
    Object.entries(defaults).forEach(([k, v]) => ($("#" + k).value = v));
    save("atlas", defaults);
    start();
    toast("Восстановлен исходный сценарий");
  };
  $("#atlasExport").onclick = () =>
    download(
      "atlas-scenario.json",
      JSON.stringify({ version: 1, scenario: current() }, null, 2),
      "application/json",
    );
  start();
}
function deploy() {
  document.body.classList.add("dark");
  const seed = [
      { version: "v1.2.0", status: "Online", date: dayAgo(0) },
      { version: "v1.1.0", status: "Готов", date: dayAgo(3) },
      { version: "v1.0.0", status: "Готов", date: dayAgo(10) },
    ],
    state = () =>
      get(
        "releases-" + env,
        env === "staging"
          ? get("releases", structuredClone(seed))
          : structuredClone(seed),
      );
  let running = false,
    logs = [
      "[INFO] Environment: demo",
      "[OK] Previous release healthy",
      "[INFO] Waiting for a new deployment",
    ],
    stage = -1,
    failed = false,
    ver = "v1.3.0",
    env = "staging",
    releases = state();
  const phases = ["Build", "Container", "HTTPS", "Health check"];
  function render() {
    app.innerHTML =
      '<div class="full"><div class="pagehead"><div><h1>Deploy Console</h1><p>Управление релизами · симуляция, без реального VPS</p></div><div class="toolbar"><span class="tag">● ' +
      esc(
        releases.find((r) => r.status === "Online")?.version ?? "Нет релиза",
      ) +
      '</span><button id="logs">⇩ Логи</button></div></div><div class="metrics">' +
      [
        [
          "Активный релиз",
          releases.find((r) => r.status === "Online")?.version ?? "—",
        ],
        ["CPU (демо)", "18%"],
        ["RAM (демо)", "42%"],
        ["Релизов", releases.length],
      ]
        .map(
          (m) =>
            '<div class="card metric"><small>' +
            m[0] +
            "</small><strong>" +
            m[1] +
            "</strong></div>",
        )
        .join("") +
      '</div><div class="grid2"><div class="card"><div class="cardhead"><h2>Конфигурация релиза</h2><span class="subtle">Simulation</span></div><div class="formgrid"><label>Версия<input id="version" value="' +
      esc(ver) +
      '" placeholder="v1.3.0" ' +
      (running ? "disabled" : "") +
      '></label><label>Среда<select id="env" ' +
      (running ? "disabled" : "") +
      "><option " +
      (env === "staging" ? "selected" : "") +
      ">staging</option><option " +
      (env === "production" ? "selected" : "") +
      '>production</option></select></label></div><label style="margin-top:13px;display:flex;align-items:center"><input type="checkbox" id="simulate" style="width:auto" ' +
      (running ? "disabled" : "") +
      '> Симулировать ошибку проверки доступности</label><div class="pipeline">' +
      phases
        .map(
          (p, i) =>
            '<div class="stage ' +
            (i === stage && failed
              ? "fail"
              : i < stage || stage === 4
                ? "done"
                : i === stage
                  ? "run"
                  : "") +
            '">' +
            (i === stage && failed
              ? "× "
              : i < stage || stage === 4
                ? "✓ "
                : "") +
            p +
            "</div>",
        )
        .join("") +
      '</div><button class="primary" id="start" ' +
      (running ? "disabled" : "") +
      ">" +
      (running ? "Развёртывание…" : "Запустить демо-деплой") +
      '</button></div><div class="card"><div class="cardhead"><h2>Журнал</h2><small>Тестовые логи</small></div><pre class="codeblock" id="terminal">' +
      esc(logs.join("\n")) +
      '</pre></div></div><div class="card"><div class="cardhead"><h2>История релизов</h2><small>Локальные данные</small></div><div class="tablewrap"><table><thead><tr><th>Версия</th><th>Дата</th><th>Статус</th><th>Действие</th></tr></thead><tbody>' +
      releases
        .map(
          (r, i) =>
            "<tr><td>" +
            esc(r.version) +
            "</td><td>" +
            esc(r.date) +
            '</td><td><span class="tag ' +
            (r.status === "Ошибка" ? "cancel" : "") +
            '">' +
            esc(r.status) +
            "</span></td><td>" +
            (r.status === "Готов"
              ? '<button data-rollback="' +
                i +
                '" ' +
                (running ? "disabled" : "") +
                ">Откатить на версию</button>"
              : "—") +
            "</td></tr>",
        )
        .join("") +
      "</tbody></table></div></div></div>";
    monitor(running, failed);
    $("#version").oninput = (e) => (ver = e.target.value);
    $("#env").onchange = (e) => {
      env = e.target.value;
      releases = state();
      stage = -1;
      failed = false;
      logs = ["[INFO] " + env];
      render();
    };
    $("#start").onclick = launch;
    $("#logs").onclick = () => download("deploy-demo.log", logs.join("\n"));
    app.querySelectorAll("[data-rollback]").forEach(
      (b) =>
        (b.onclick = () => {
          const r = releases[+b.dataset.rollback];
          releases.forEach((x) => {
            if (x.status === "Online") x.status = "Готов";
          });
          r.status = "Online";
          logs.push("[OK] Rolled back to " + r.version + " (simulation)");
          save("releases-" + env, releases);
          render();
          toast("Демо-откат выполнен");
        }),
    );
    $("#terminal").scrollTop = $("#terminal").scrollHeight;
  }
  function launch() {
    if (running) return;
    if (
      !/^v?\d+\.\d+\.\d+$/.test(ver) ||
      releases.some((x) => x.version === ver && x.status !== "Ошибка")
    ) {
      toast("Укажите новую версию, например v1.4.0");
      return;
    }
    const fail = $("#simulate").checked;
    running = true;
    failed = false;
    stage = 0;
    logs = ["[INFO] Deploy " + ver + " to " + env + " (simulation)"];
    render();
    let i = 0;
    const timer = setInterval(() => {
      if (i === 3 && fail) {
        logs.push("[ERROR] Health check failed; prior release preserved");
        failed = true;
        stage = 3;
        running = false;
        releases.unshift({ version: ver, date: dayAgo(0), status: "Ошибка" });
        save("releases-" + env, releases);
        clearInterval(timer);
        render();
        return;
      }
      logs.push("[OK] " + phases[i]);
      i++;
      stage = i;
      if (i === 4) {
        clearInterval(timer);
        running = false;
        releases.forEach((r) => {
          if (r.status === "Online") r.status = "Готов";
        });
        releases.unshift({ version: ver, date: dayAgo(0), status: "Online" });
        logs.push("[OK] Release activated (simulation)");
        save("releases-" + env, releases);
        toast("Симуляция развёртывания завершена");
      }
      render();
    }, 650);
  }
  render();
}
document.body.classList.add(project);
({ pulse, forma: cafe, flow, atlas, deploy })[project]();
