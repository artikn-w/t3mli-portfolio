let limit = 0;
const budget = $("#budget");
budget.oninput = () => {
  window.maxBudget = limit = +budget.value;
  $("#amount").textContent = limit ? fmt(limit) : "Без лимита";
  update();
};
function configure(o) {
  const g = +$("#guests").value,
    n = nights();
  const options = [
    ["Завтрак на всех", 650 * g * n],
    ["Баня на вечер", 3500],
    ["Трансфер", 2400],
  ];
  const btn = $("[data-reserve]");
  const total = $(".summary-row.total");
  total.insertAdjacentHTML(
    "beforebegin",
    options
      .map(
        ([name, price], i) =>
          `<label class="extra"><input type="checkbox" value="${price}" data-extra="${i}">${name}<span>+ ${fmt(price)}</span></label>`,
      )
      .join(""),
  );
  total.insertAdjacentHTML("afterend", '<small id="each"></small>');
  const calc = () => {
    let price = o.price * n;
    const extras = [];
    document.querySelectorAll("[data-extra]:checked").forEach((x) => {
      extras.push(options[x.dataset.extra][0]);
      price += Number(x.value);
    });
    total.lastElementChild.textContent = fmt(price);
    $("#each").textContent =
      fmt(Math.ceil(price / g)) + " с человека · гостей " + g;
    btn.disabled = g > o.guests;
    btn.textContent = btn.disabled ? "Не хватает мест" : "Забронировать в демо";
    return {
      name: o.n,
      price,
      extras,
      g,
      start: $("#arrive").value,
      end: $("#depart").value,
    };
  };
  document.querySelectorAll("[data-extra]").forEach((x) => (x.onchange = calc));
  calc();
  btn.onclick = (e) => {
    e.stopPropagation();
    const trip = calc();
    try {
      localStorage.nordTrip = JSON.stringify(trip);
    } catch {}
    itinerary(trip);
  };
}
function itinerary(trip) {
  const date = (s) => s.split("-").reverse().join(".");
  $("#dialog").innerHTML =
    `<button data-close class="close" aria-label="Закрыть">×</button><div class="success"><div class="location">Моя поездка · Демо</div><h2>${trip.name}</h2><p>${date(trip.start)} — ${date(trip.end)} · гостей ${trip.g}</p><p>${trip.extras.join(" · ") || "Проживание"} · ${fmt(trip.price)}</p><button class="solid" id="calendar">Скачать для календаря</button><p>Бронирование тестовое. Данные сохранены в браузере.</p><button id="forget">Удалить поездку</button></div>`;
  openDialog();
  $("#calendar").onclick = () => {
    const link = document.createElement("a");
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Norden//Trip//RU",
      "BEGIN:VEVENT",
      "UID:" + Date.now() + "@norden.demo",
      "DTSTAMP:" +
        new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) +
        "Z",
      "DTSTART;VALUE=DATE:" + trip.start.replaceAll("-", ""),
      "DTEND;VALUE=DATE:" + trip.end.replaceAll("-", ""),
      "SUMMARY:Norden (демо) — " + trip.name,
      "DESCRIPTION:" + fmt(trip.price) + " " + trip.extras.join(" / "),
      "END:VEVENT",
      "END:VCALENDAR",
      "",
    ];
    link.href = URL.createObjectURL(
      new Blob([lines.join("\r\n")], { type: "text/calendar" }),
    );
    link.download = "Norden.ics";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  $("#forget").onclick = () => {
    try {
      localStorage.removeItem("nordTrip");
    } catch {}
    closeDialog();
  };
}
$("#myTrip").onclick = () => {
  let trip;
  try {
    trip = JSON.parse(localStorage.nordTrip);
  } catch {}
  if (
    trip &&
    data.some((o) => o.n === trip.name) &&
    Number.isFinite(trip.price) &&
    [trip.start, trip.end].every((v) => /^\d{4}-\d\d-\d\d$/.test(v)) &&
    Array.isArray(trip.extras) &&
    trip.extras.every((v) =>
      ["Завтрак на всех", "Баня на вечер", "Трансфер"].includes(v),
    ) &&
    Number.isInteger(trip.g)
  )
    return itinerary(trip);
  $("#dialog").innerHTML =
    '<div class="success"><h2>Пока нет поездок</h2><p>Выберите домик и сохраните демобронирование.</p><button class="solid" id="choose">Выбрать дом</button></div>';
  openDialog();
  $("#choose").onclick = () => {
    closeDialog();
    $("#stays").scrollIntoView();
  };
};
$("#guests").addEventListener("change", () => {
  capacity = +$("#guests").value;
  update();
});
for (const x of ["#arrive", "#depart"])
  $(x).addEventListener("change", () => {
    if (valid()) update();
  });
update();
