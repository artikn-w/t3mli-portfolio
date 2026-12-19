(function roomPlanner() {
  const dims = [
    [214, 96],
    [67, 74],
    [150, 78],
    [52, 55],
    [196, 92],
    [114, 47],
  ];
  const dialog = document.createElement("dialog");
  document.body.append(dialog);
  dialog.id = "planner";
  dialog.innerHTML = `<div class="roomhead"><h2>План комнаты</h2><button id="leave">Закрыть ×</button></div><div class="roomgrid"><div>
 <div class="roomhead"><label>Ширина <select id="rw"></select></label><label>Глубина <select id="rh"></select></label></div>
 <div id="floor"></div><p id="message" role="status"></p><div class="roomhead"><button id="rotate">Повернуть 90°</button><button id="remove">Убрать</button><button id="clearRoom">Очистить</button></div></div>
 <div><div id="shelf"></div><h3 id="cost"></h3><button class="btn" id="buyRoom">Добавить комплект в корзину</button></div></div>`;
  let room = {
    w: 500,
    h: 400,
    items: [
      { i: 0, x: 35, y: 24 },
      { i: 2, x: 66, y: 173 },
      { i: 1, x: 327, y: 165 },
    ],
  };
  try {
    room = JSON.parse(localStorage.room08) || room;
  } catch {}
  let selected = 0;
  const floor = $("#floor");
  for (const [id, key] of [
    ["rw", "w"],
    ["rh", "h"],
  ]) {
    const el = $("#" + id);
    for (let v = 300; v <= 700; v += 50)
      el.add(new Option(v / 100 + " м", v, false, v === room[key]));
    el.onchange = () => {
      room[key] = +el.value;
      draw();
    };
  }
  $("#shelf").innerHTML = data
    .map(
      (p, i) =>
        `<button data-place="${i}"><img src="${image(p)}" alt=""><span>${p.n}<small>${dims[i].join(" × ")} см · ${money(p.p)}</small></span>＋</button>`,
    )
    .join("");
  function size(o) {
    const [w, h] = dims[o.i];
    return o.rot ? [h, w] : [w, h];
  }
  function clamp(o) {
    const [w, h] = size(o);
    o.x = Math.round(Math.max(0, Math.min(o.x, room.w - w)));
    o.y = Math.round(Math.max(0, Math.min(o.y, room.h - h)));
  }
  function position(el, o) {
    const [w, h] = size(o);
    Object.assign(el.style, {
      left: (o.x / room.w) * 100 + "%",
      top: (o.y / room.h) * 100 + "%",
      width: (w / room.w) * 100 + "%",
      height: (h / room.h) * 100 + "%",
    });
  }
  function check() {
    const collides = room.items.map((a, i) =>
      room.items.some(
        (b, j) =>
          i !== j &&
          a.x < b.x + size(b)[0] &&
          b.x < a.x + size(a)[0] &&
          a.y < b.y + size(b)[1] &&
          b.y < a.y + size(a)[1],
      ),
    );
    Array.from(floor.children).forEach((el, i) =>
      el.classList.toggle("overlap", collides[i]),
    );
    $("#message").textContent = collides.includes(true)
      ? "Предметы пересекаются. Раздвиньте их на плане."
      : "Перетащите предметы или используйте стрелки. Клетка — 50 см.";
    $("#buyRoom").disabled = !room.items.length || collides.includes(true);
    try {
      localStorage.room08 = JSON.stringify(room);
    } catch {}
  }
  function draw() {
    floor.style.aspectRatio = room.w + "/" + room.h;
    floor.style.backgroundSize = 5000 / room.w + "% " + 5000 / room.h + "%";
    floor.style.width = "min(100%," + (48 * room.w) / room.h + "vh)";
    floor.replaceChildren();
    room.items.forEach((o, i) => {
      clamp(o);
      const el = document.createElement("button"),
        p = data[o.i];
      const [w,h]=dims[o.i];
      const seats=p.cat==='sofas'?3:1;
      const shape=p.cat==='tables'
      ? '<path d="M8 8H142V70H8Z M12 11H138 M12 67H138"/>'
      :p.cat==='storage'?'<path d="M4 5H110V42H4Z M38 5V42 M76 5V42"/>'
      :Array.from({length:seats},(_,j)=>`<rect x="${6+j*(w-12)/seats}" y="14" width="${(w-12)/seats}" height="${h-16}" rx="5" fill="#ffffff1f"/>`).join('')+`<rect x="3" y="2" width="${w-6}" height="12" rx="4" fill="#fff2"/>`;
      el.innerHTML=`<svg aria-hidden="true" viewBox="0 0 ${o.rot?h:w} ${o.rot?w:h}"><g transform="${o.rot?'translate('+h+' 0) rotate(90)':''}" stroke="#34271870" fill="none">${shape}</g></svg><span>${p.n.split(" ").pop()}</span>`;
      el.title=p.n+' · '+w+' × '+h+' см';
      el.style.backgroundColor = p.colors[0];
      floor.append(el);
      position(el, o);
      el.classList.toggle("chosen", selected === i);
      el.onpointerdown = (e) => {
        selected = i;
        Array.from(floor.children).forEach((b) =>
          b.classList.toggle("chosen", b === el),
        );
        el.setPointerCapture(e.pointerId);
        const x = o.x,
          y = o.y;
        el.onpointermove = (m) => {
          o.x = x + ((m.clientX - e.clientX) * room.w) / floor.clientWidth;
          o.y = y + ((m.clientY - e.clientY) * room.h) / floor.clientHeight;
          clamp(o);
          position(el, o);
          check();
        };
        el.onlostpointercapture = () => (el.onpointermove = null);
      };
      el.onkeydown = (e) => {
        if (!e.key.startsWith("Arrow")) return;
        e.preventDefault();
        selected = i;
        o.x += 5 * ((e.key === "ArrowRight") - (e.key === "ArrowLeft"));
        o.y += 5 * ((e.key === "ArrowDown") - (e.key === "ArrowUp"));
        draw();
        floor.children[i].focus();
      };
    });
    $("#cost").textContent =
      "Комплект · " + money(room.items.reduce((s, o) => s + data[o.i].p, 0));
    check();
  }
  dialog.querySelectorAll("[data-place]").forEach(
    (b) =>
      (b.onclick = () => {
        room.items.push({ i: +b.dataset.place, x: room.w, y: room.h });
        selected = room.items.length - 1;
        draw();
      }),
  );
  $("#rotate").onclick = () => {
    const o = room.items[selected];
    if (o) {
      o.rot = !o.rot;
      draw();
    }
  };
  $("#remove").onclick = () => {
    room.items.splice(selected, 1);
    selected = 0;
    draw();
  };
  $("#clearRoom").onclick = () => {
    room.items = [];
    selected = 0;
    draw();
  };
  $("#buyRoom").onclick = () => {
    for (const o of room.items) {
      let p = data[o.i];
      add(p.id, p.colors[0]);
    }
    dialog.close();
    $("#bag").click();
  };
  $("#leave").onclick = () => dialog.close();
  $("#plan").onclick = () => {
    dialog.showModal();
    draw();
  };
})();
