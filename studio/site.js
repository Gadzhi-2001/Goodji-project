(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const rooms = [
    {
      n: "За столом",
      p: 3963,
      alt: 3947,
      extra: 3979,
      v: "0656",
      text: "Два кресла и микрофоны за одним столом. Для подкаста с гостем или интервью.",
      x: 50,
    },
    {
      n: "Терракота",
      p: 4121,
      alt: 4115,
      extra: 4102,
      v: "8883",
      text: "Тёплый свет, плотные шторы и кресло. Для личной истории или разговора в кадре.",
      x: 56,
    },
    {
      n: "Мягкий свет",
      p: 4163,
      alt: 4143,
      extra: 4145,
      v: "0413",
      text: "Светлая ткань и мягкая тень от окна. Для видеокурса, знакомства или ответов на вопросы.",
      x: 42,
    },
    {
      n: "Кабинет",
      p: 4051,
      alt: 4029,
      extra: 4026,
      v: "0669",
      text: "Книги, кресло и оранжевая лампа. Для экспертного ролика или рассказа о проекте.",
      x: 49,
    },
    {
      n: "Два цвета",
      p: 4165,
      alt: 4176,
      extra: 4170,
      v: "0132",
      text: "Синий и бордовый бархат. Поворот камеры меняет соотношение цветов в кадре.",
      x: 51,
    },
    {
      n: "Тёмный фон",
      p: 4057,
      alt: 4067,
      extra: null,
      v: "0714",
      text: "Минимум деталей за спиной. Свет выделяет лицо и жесты спикера.",
      x: 50,
    },
  ];
  let room = 0,
    slide = 0;
  const money = (x) => x.toLocaleString("ru-RU") + " ₽";
  const img = (n, alt = "", cls = "") =>
    '<img class="' + cls + '" src="./studio/media/' + n + '.webp" alt="' + alt + '">';
  const arrow = (back = false) =>
    '<svg width="22" height="22" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="transform:rotate(' +
    (back ? 180 : 0) +
    'deg)"><path d="M3 12h17M13 5l7 7-7 7"/></svg>';
  const play =
    '<svg width="17" height="17" aria-hidden="true" viewBox="0 0 20 20" fill="currentColor"><path d="M5 2l13 8-13 8z"/></svg>';
  const arrows = (action, prev = "Назад", next = "Вперёд") =>
    `<div class="arrows"><button class="round" data-${action}="-1" aria-label="${prev}">${arrow(true)}</button><button class="round" data-${action}="1" aria-label="${next}">${arrow()}</button></div>`;
  const clip = (v) =>
    `<button class="clip" data-play aria-label="Смотреть пример съёмки без звука"><video muted playsinline preload="none" poster="./studio/media/${v}.jpg" src="./studio/media/${v}.mp4"></video><span class="play">${play}</span></button>`;
  const carousel = $(".lead-visual");
  const roomBook = $(".room-book", carousel);
  const film = $(".room-film", carousel);
  const frames = $(".room-frames", carousel);
  const pad = (n) => String(n).padStart(2, "0");

  function initCarousel() {
    frames.innerHTML = rooms.map((r) => img(r.p)).join("");
    frames.firstElementChild.fetchPriority = "high";
    $(".room-nav", carousel).innerHTML = arrows("browse", "Предыдущая локация", "Следующая локация");
    film.innerHTML = rooms.map((r, i) =>
      `<button data-preview="${i}" aria-label="${r.n}" title="${r.n}">${img(r.p)}</button>`
    ).join("");
    carousel.addEventListener("keydown", (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const positions = { ArrowLeft: room - 1, ArrowRight: room + 1, Home: 0, End: rooms.length - 1 };
      if (!Object.hasOwn(positions, e.key)) return;
      e.preventDefault();
      selectRoom(positions[e.key]);
      if (film.contains(e.target)) film.children[room].focus({ preventScroll: true });
    });

    // Свайп листает фотографии. Обычное касание открывает запись.
    let start = null, dragged = false;
    roomBook.addEventListener("pointerdown", (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      dragged = false;
      start = { x: e.clientX, y: e.clientY, id: e.pointerId };
      roomBook.setPointerCapture(e.pointerId);
    });
    roomBook.addEventListener("pointerup", (e) => {
      if (start?.id !== e.pointerId) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      start = null;
      dragged = Math.hypot(dx, dy) > 12;
      if (Math.abs(dx) >= 36 && Math.abs(dx) > Math.abs(dy)) selectRoom(room - Math.sign(dx));
    });
    roomBook.addEventListener("pointercancel", () => { start = null; });
    roomBook.addEventListener("click", (e) => {
      if (dragged && e.detail) e.stopPropagation();
    });
  }

  function selectRoom(index) {
    room = (index + rooms.length) % rooms.length;
    const r = rooms[room];
    $(".room-index span", carousel).textContent = pad(room + 1) + " / " + pad(rooms.length);
    $(".room-name", carousel).textContent = r.n;
    roomBook.setAttribute("aria-label", `Записаться на съёмку в локации «${r.n}»`);
    rooms.forEach((_, i) => {
      frames.children[i].classList.toggle("current", i === room);
      film.children[i].setAttribute("aria-pressed", i === room);
      film.children[i].tabIndex = i === room ? 0 : -1;
    });
    if (view === "studio") drawPair();
  }

  function drawPair() {
    const r = rooms[room];
    $("#pairMain").innerHTML =
      `<div class="pairMedia"><button class="roomPhoto" data-open="${room}" aria-label="Рассмотреть локацию ${r.n}" style="--x:${r.x}%">${img(r.p, r.n)}<span class="tag">В студии</span><span class="expand round">⤢</span></button>
 <div class="movie">${clip(r.v)}<span class="tag">В кадре</span></div></div>
 <div class="pairName"><div aria-live="polite"><small>${pad(room + 1)} / ${pad(rooms.length)}</small><h2>${r.n}</h2></div>${arrows("step")}</div>`;
    $$(".thumbs button").forEach((a, i) => a.setAttribute("aria-pressed", i === room));
    $("#pairNote").innerHTML =
      `<p>${r.text}</p><button class="btn" data-save="room">Выбрать эту локацию ${arrow()}</button>`;
  }
  function drawModal() {
    const r = rooms[room],
      photos = [r.p, r.alt, r.extra].filter(Boolean);
    $(".inside").innerHTML =
      `<div class="pairMedia"><div class="roomPhoto ${[4067, 4102, 4145, 4170].includes(photos[slide]) ? "upright" : ""}">${img(photos[slide], r.n)}<span class="tag">Фото ${slide + 1} / ${photos.length}</span>${arrows("photo")}</div><div class="movie">${clip(r.v)}<span class="tag">Пример</span></div></div>
 <div class="modalText"><div><h2>${r.n}</h2><p>${r.text}</p><small>На видео показан пример. Расстановка и свет могут отличаться.</small></div><button class="btn" data-save="room">Выбрать локацию ${arrow()}</button></div>`;
  }
  function pauseAll() {
    $$("video").forEach((v) => v.pause());
  }
  function menu(open) {
    $("#toggle").setAttribute("aria-expanded", open);
    document.body.classList.toggle("opened", open);
  }
  const dialog = $("#detail");
  const [studio, ...sections] = window.lumaServices;
  const ai = sections.find((s) => s.id === "ai");
  const categories = sections.filter((s) => s !== ai);
  let rates = [];
  let category = categories[0];
  function element(tag, cls, content) {
    const node = document.createElement(tag);
    node.className = cls;
    if (content !== undefined) node.textContent = content;
    return node;
  }
  function link(text, href, style) {
    const a = element("a", style, text);
    a.href = href;
    if (href.startsWith("https:")) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
    return a;
  }
  const messengers = {
    whatsapp: "https://wa.me/79887727222?text=",
    telegram: "https://t.me/+79887727222?text=",
  };
  // Сохраняем заполненные поля при переключении услуг, только пока открыта страница.
  const brief = $("#reels-template").content.querySelector("form");
  const briefError = $("#brief-error", brief);
  function clearBriefError() {
    const invalid = $('[aria-invalid="true"]', brief);
    invalid?.removeAttribute("aria-invalid");
    invalid?.removeAttribute("aria-describedby");
    briefError.hidden = true;
    briefError.textContent = "";
  }
  function showBriefError(field, message) {
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-describedby", briefError.id);
    briefError.hidden = false;
    briefError.textContent = message;
    field.focus();
  }
  function profileUrl(value) {
    if (!value || /[\s\\]/.test(value)) return null;
    try {
      const url = new URL(/^https?:\/\//i.test(value) ? value : "https://" + value);
      if (url.username || url.password || !/^([a-z0-9-]+\.)+([a-z]{2,}|xn--[a-z0-9-]+)$/i.test(url.hostname)) return null;
      if (/^(www\.)?(instagram\.com|t\.me|vk\.com|youtube\.com)$/i.test(url.hostname) && url.pathname === "/") return null;
      return url.href;
    } catch {
      return null;
    }
  }
  brief.addEventListener("input", (event) => {
    if (event.target.hasAttribute("aria-invalid")) clearBriefError();
  });
  brief.addEventListener("submit", (event) => {
    event.preventDefault();
    clearBriefError();
    const { niche, profile, request } = brief.elements;
    if (!niche.value.trim()) return showBriefError(niche, "Укажите, в какой сфере вы работаете.");
    const url = profileUrl(profile.value.trim());
    if (!url) return showBriefError(profile, "Добавьте ссылку на вашу страницу или сайт, например https://example.ru.");
    if (!request.value.trim()) return showBriefError(request, "Опишите, что хотите снять и для чего.");
    const message = [
      "Здравствуйте! Меня интересуют Reels под ключ.",
      "Ниша — " + niche.value.trim(),
      "Страница — " + url,
      "Запрос — " + request.value.trim(),
    ].join("\n");
    const target = messengers[event.submitter?.value] || messengers.whatsapp;
    window.open(target + encodeURIComponent(message), "_blank", "noopener,noreferrer");
  });
  function flatRate(s, hour) {
    return s.options.every((o) => o.price === hour.price * (o.minutes / 60));
  }
  function formatPrice(s) {
    if (!s || !s.options.length) return "Уточнить цену";
    const hour = s.options.find((o) => o.minutes === 60);
    if (hour && s.id.startsWith("rent_"))
      return money(hour.price) + (flatRate(s, hour) ? " за час" : " за первый час");
    if (s.id === "podcast_shoot" && hour && s.options.length > 1)
      return "от " + money(hour.price) + " за запись";
    if (s.id === "podcast_shoot" && s.options.length === 1 && s.options[0].minutes === 120)
      return money(s.options[0].price) + " до 2 часов";
    if (s.id.startsWith("podcast_") && hour && s.options.length > 1)
      return "от " + money(hour.price) + " за выпуск";
    const first = Math.min(...s.options.map((o) => o.price));
    return (s.options.length > 1 ? "от " : "") + money(first);
  }
  // Авторская векторная иллюстрация. Линии формируют профиль, как дорожки записи.
  $$(".portrait").forEach((frame, i) => {
    const profile = "M 455 523 C 405 470 389 427 400 384 C 418 323 498 260 453 160 C 414 69 277 32 205 98 C 181 121 171 148 169 184 C 169 194 176 199 172 208 L 161 230 C 154 244 128 266 136 272 L 158 279 Q 163 282 156 294 Q 149 303 166 307 Q 154 316 164 322 Q 174 328 171 340 C 160 387 221 358 260 367 C 278 370 268 433 245 460 Q 220 489 97 523";
    const lines = Array.from({length: 55}, (_,j) => {
      const t = j/54;
      const x = t * 144, y = 16*Math.sin(t*5);
      return '<path d="'+profile+'" stroke="url(#gold'+i+')" opacity="'+(1-.8*t)+'" transform="translate('+x+' '+y+') rotate('+(t*14)+' 294 253) scale('+(1-.25*t)+' '+(1-.04*t)+')" />';
    }).join("");
    const wave = Array.from({length:78}, (_,j) => {
      const x = j*7.9;
      const h = Math.abs(Math.sin(j*.55)*Math.cos(j*.17))*(20+46*Math.sin(j/14)**2) + 2;
      return '<path d="M'+x+' '+(273-h)+'v'+2*h+'" />';
    }).join("");
    frame.innerHTML = '<svg width="634" height="520" viewBox="0 0 634 520" fill="none" xmlns="http://www.w3.org/2000/svg"><defs>' +
      '<linearGradient id="gold'+i+'" x1="0" x2="1" y1=".15" y2=".6"><stop stop-color="#fff5c3"/><stop offset=".34" stop-color="#f8b365"/><stop offset=".73" stop-color="#784c37"/><stop offset="1" stop-color="#ffd49d"/></linearGradient></defs>' +
      '<g stroke="#ffc476" stroke-linecap="round" stroke-width="2.3" opacity=".37">'+wave+'</g><g stroke-width="1.45">'+lines+'</g></svg>';
  });

  function cover(id) {
    const panel = element("span", "cover");
    panel.setAttribute("aria-hidden", "true");
    const paths = Array.from({length: 26}, (_,i) => {
      if (id === "ai-video") return '<ellipse cx="200" cy="87" rx="112" ry="50" transform="rotate('+i*5.2+' 200 87)"/>';
      if (id === "ai-series") return '<path d="M-5 '+(92+i*3)+' Q65 '+(30-i*2)+' 145 '+(85+i*3)+' T295 '+(76+i*2)+' T430 '+(80+i*3)+'"/>';
      if (id === "ai-inserts") return '<rect width="126" height="126" x="'+(35+i*8)+'" y="23" rx="16" transform="rotate('+(i*3.6)+' '+(98+i*8)+' 86)"/>';
      return "";
    }).join("");
    panel.innerHTML = '<svg viewBox="0 0 400 170" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" stroke-width="1.2">' + paths + '</svg>';
    return panel;
  }

  function sign(id) {
    const paths = {
      rent: "M3 5h18v14H3z M9 5V3m6 2V3M8 16l5-6 4 5",
      reels: "M2 5h13v14H2zM15 10l7-4v12l-7-4",
      hours: "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18m0 4v5l4 2",
      short: "M7 2h10v20H7zM11 9l4 3-4 3z",
      "creative-edit":"M13 2l-9 12h7l-1 8 10-13h-8z",
      long:"M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 10v2a7 7 0 0 0 14 0v-2m-7 9v3",
      extracts:"M3 5h18v5H3zM3 14h6v5H3zM13 14h8v5h-8z",
      "episode-services":"M4 3h16v18H4zM8 8h8M8 12h8M8 16h4",
      promo:"M3 9h6l11-6v18L9 15H3zM6 15v6",
      "avatar-shoot": "M2 6h5l2-3h6l2 3h5v14H2zM8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0",
      "avatar-source":"M3 14v6h18v-6M12 16V3m-6 6 6-6 6 6",
      avatar:"M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6M9 10a3 3 0 1 0 6 0 3 3 0 1 0-6 0m-2 7q5-6 10 0",
      "telegram-bot":"M3 6h18v13H3zM12 6V2M8 11v2m8-2v2M10 16h4",
      "site-card":"M2 4h20v16H2zM2 9h20M6 14h6",
      landing:"M3 4h18v16H3zM3 9h18M10 9v11",
      "business-site":"M3 21h18M5 21V3h9v18m0-14h5v14M9 7h1M9 11h1M9 15h1",
      shop:"M3 8h18v13H3zM8 11V7a4 4 0 1 1 8 0v4",
      automation:"M3 3h7v7H3zM14 14h7v7h-7zM14 6h4v4M6 14v4h4",
    };
    const glyph = element("span", "glyph");
    glyph.setAttribute("aria-hidden", "true");
    glyph.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[id]+'"/></svg>';
    return paths[id] ? glyph : null;
  }

  const items = Object.fromEntries(window.lumaServices.flatMap((s) => s.items).map((s) => [s.id, s]));
  const rateFor = (item) => rates.find((s) => item.bookingId && s.id === item.bookingId);
  let length = 60;
  let quantity = 0;
  let view = "home";
  const picture = (filename) => "./studio/media/" + filename;
  $$("[data-photo-src]").forEach((node) => { node.src = picture(node.dataset.photoSrc); });

  function enquire(item, extra = "") {
    const message = encodeURIComponent("Здравствуйте! Интересует услуга «" + item.title + "»." + extra);
    const actions = element("div", "service-actions");
    actions.append(link("WhatsApp ↗", messengers.whatsapp + message, "btn"),
      link("Telegram ↗", messengers.telegram + message, "line"));
    return actions;
  }

  function book(rate, option) {
    const a = link("Выбрать время ↗", "#booking", "btn");
    a.dataset.bookService = rate.id;
    a.dataset.bookOption = String(option);
    return a;
  }

  function priceTable(lines) {
    const table = element("dl", "service-lines");
    for (const [label, value] of lines) {
      const row = element("div", "");
      row.append(element("dt", "", label), element("dd", "", value));
      table.append(row);
    }
    return table;
  }

  function serviceCard(id) {
    const item = items[id];
    const rate = rateFor(item);
    const card = element("details", "service");
    card.id = id;
    const summary = element("summary", "service-head");
    const above = element("span", "overview");
    const glyph = sign(id);
    if (glyph) above.append(glyph);
    if (["ai-video","ai-series","ai-inserts"].includes(id)) above.append(cover(id));
    above.append(element("b", "", item.title), element("span", "", item.subtitle));
    const price = item.bookingId ? formatPrice(rate) : item.price || "По запросу";
    if (item.showDurations || (id === "podcast" && rate?.options.length)) {
      const durations = element("span", "price durations");
      const lines = item.lines || rate.options.map((o) => [o.label.split(" — ")[0], money(o.price)]);
      for (const [label, value] of lines) durations.append(element("span", "", label + " — " + value));
      above.append(durations);
    } else above.append(element("span", "price", price));
    summary.append(above);
    const inner = element("div", "service-body");
    if (item.lines && !item.showDurations) inner.append(priceTable(item.lines));
    inner.append(element("p", "", item.description), element("p", "needed", item.ask));
    if (rate?.options.length) {
      const actions = element("div", "service-actions");
      const select = book(rate, 0);
      if (rate.options.length > 1) {
        const duration = element("select", "duration");
        duration.setAttribute("aria-label", "Длительность и стоимость");
        rate.options.forEach((o, i) => duration.add(new Option(o.label, i)));
        duration.onchange = () => { select.dataset.bookOption = duration.value; };
        actions.append(duration);
      }
      actions.append(select, link("Задать вопрос ↗", messengers.whatsapp + encodeURIComponent("Здравствуйте! " + item.title + ". "), "line"));
      inner.append(actions);
    } else inner.append(enquire(item));
    card.append(summary, inner);
    return card;
  }

  // Кнопки используют тот же индекс варианта, что и форма записи. Время может различаться у разных услуг.
  function showOffers() {
    const offers = ["turnkey", "series", "podcast"].map((id) => items[id]);
    const durations = [...new Set(offers.flatMap((item) => rateFor(item)?.options.map((opt) => opt.minutes) || []))]
      .sort((a, b) => a - b);
    if (!durations.includes(length)) length = durations[0] || 60;
    const picker = $(".term-switch");
    $(".term").hidden = durations.length < 2;
    if (picker.dataset.durations !== durations.join()) {
      picker.dataset.durations = durations.join();
      picker.replaceChildren(...durations.map((minutes) => {
        const button = element("button", "", minutes === 60 ? "1 час" : minutes === 120 ? "2 часа" : minutes + " мин");
        button.dataset.length = minutes;
        button.onclick = () => { length = minutes; showOffers(); };
        return button;
      }));
    }
    $$("button", picker).forEach((b) => b.setAttribute("aria-pressed", Number(b.dataset.length) === length));
    const pro = rateFor(items.series);
    $("#lead-price").textContent = pro?.options.length ? "от " + money(Math.min(...pro.options.map((o) => o.price))) : "";
    const reelsIn = (item) => item.subtitle.match(/(\d+)\s+(?:Reels\b|рилс[а-яё]*)/i)?.[1];
    const proCount = reelsIn(items.series);
    $(".lead-bundle").hidden = !proCount;
    $("#lead-count").textContent = proCount || "";
    const parts = offers.map((item) => {
      const rate = rateFor(item);
      const raw = item.id === "podcast";
      const plan = element("article", "plan");
      plan.id = raw ? "raw" : item.id;
      const selected = rate?.options.findIndex((o) => o.minutes === length) ?? -1;
      const option = rate?.options[selected];
      const title = raw ? "Только запись" : item.title.replace(/^Подкаст под ключ · /, "");
      const label = element("div", "plan-label", raw ? "Без монтажа" : "Под ключ");
      const count = !raw && reelsIn(item);
      const heading = element("h3", "", count ? title + " · " + count + " Reels" : title);
      const amount = element("strong", "price", option ? money(option.price) : rate ? "Другая длительность" : "Уточнить цену");
      const copy = element("p", "", raw ? "Три камеры, оператор, свет и звук. Вы получаете исходники и монтируете сами."
        : item.subtitle.replace(/\d+\s+Reels с субтитрами/i, "ролики с субтитрами"));
      if (item.id === "series" && count === "10") {
        copy.append(" Этого хватит на пять недель, если публиковать по два ролика в неделю.");
      }
      const next = option ? book(rate, selected) : (raw && rate ? link("Выбрать длительность →", "#podcast", "btn")
        : link("Обсудить в WhatsApp ↗", messengers.whatsapp + encodeURIComponent("Здравствуйте! Интересует " + item.title), "btn"));
      next.setAttribute("aria-label", next.textContent.replace(/[↗→]/, "").trim() + " · " + item.title);
      plan.append(label, heading, amount, copy, next);
      if (!raw) {
        const more = element("details", "plan-more");
        more.append(element("summary", "", "Подробнее о пакете"),
          element("p", "", item.description + " " + item.ask),
          link("Что входит в стоимость ↓", "#pack", "line"),
          enquire(item, " Длительность записи — " + (length / 60) + " ч."));
        plan.append(more);
      } else plan.append(link("Другие варианты записи →","#recording","plan-raw"));
      return plan;
    });
    const included = element("div", "");
    included.id = "pack";
    const list = element("ul", "");
    for (const [label] of items["episode-services"].lines) list.append(element("li", "", label));
    included.append(element("h3", "", "В «Базу» и PRO уже входят"), list);
    $("#packages").replaceChildren(...parts, included);
  }

  function showAvatars() {
    const full = items["avatar-full"];
    const offer = element("div", "avatar-pitch");
    offer.id = full.id;
    offer.append(element("h2", "", full.title), element("strong", "price", full.price || "По запросу"), enquire(full));
    const info = element("details", "");
    info.append(element("summary", "", "Все условия пакета"), element("p", "", full.description),
      element("p", "", full.ask));
    offer.append(info);
    $("#ai-offer").replaceChildren(offer);

    const repeat = items["avatar-series"];
    const panel = element("article", "repeat-offer");
    panel.id = repeat.id;
    const text = element("div", "");
    text.append(element("h2", "", "Аватар уже есть?"), element("p", "", repeat.description));
    const order = element("div", "repeat-order");
    order.append(element("h3", "", "Сколько роликов нужно?"));
    const choices = element("div", "quantities");
    choices.setAttribute("role", "group");
    choices.setAttribute("aria-label", "Количество роликов с готовым аватаром");
    const result = element("div", "repeat-total");
    result.setAttribute("aria-live", "polite");
    function refresh() {
      const [n, sum] = repeat.lines[quantity];
      $$("button", choices).forEach((b, i) => b.setAttribute("aria-pressed", i === quantity));
      result.replaceChildren(element("strong", "price", sum), element("span", "", "за " + n));
      order.replaceChildren(order.firstElementChild, choices, result, enquire(repeat, " Нужны видео с готовым аватаром — " + n + " за " + sum + "."));
    }
    repeat.lines.forEach(([label], i) => {
      const b = element("button", "", label.split(" ")[0]);
      b.setAttribute("aria-label", label);
      b.onclick = () => { quantity = i; refresh(); };
      choices.append(b);
    });
    refresh();
    panel.append(text, order);
    $("#repeat").replaceChildren(panel);
    $("#aiCatalog").replaceChildren(...["avatar-shoot","avatar-source","avatar"].map(serviceCard));
    $("#aiFilms").replaceChildren(...["ai-video","ai-series","ai-inserts"].map(serviceCard));
  }

  function reelsPanel() {
    const item = items["reels-full"];
    const wrap = element("article", "reel-showcase");
    wrap.id = item.id;
    const copy = element("div", "reel-copy");
    copy.append(element("h2", "", item.title), element("strong", "price", item.price || "По запросу"),
      element("p", "", item.subtitle + " " + item.description));
    const example = element("div", "examples");
    example.innerHTML = clip(rooms[3].v) + clip(rooms[2].v) + clip(rooms[4].v);
    copy.append(example, link("Смотреть готовые Reels ↗", "#verticals", "line"));
    $("#brief-heading", brief).textContent = item.ask;
    wrap.append(copy, brief);
    return wrap;
  }
  // Тексты цен можно менять в редакторе. Свободные формулировки не складываем.
  function rubles(value) {
    const match = /^(?:от\s+)?([\d\s]+)\s*₽?$/i.exec(value.trim());
    return match ? Number(match[1].replace(/\s/g, "")) : null;
  }

  let editCount = 1;
  let editStyle = 0;
  function editQuote() {
    const quote = element("div","quote");
    const input = element("div","quote-input");
    input.innerHTML = '<h2>Сколько стоит монтаж?</h2><div class="quote-fields"><label>Стиль<select class="duration"><option>Простой</option><option>Динамичный</option><option>С анимацией</option></select></label>' +
      '<label>Роликов<input type="number" class="duration" inputmode="numeric" min="1" step="1" required></label></div>';
    const count = $("input", input), style = $("select", input);
    count.value = editCount;
    style.selectedIndex = editStyle;
    const out = element("div", "quote-output");
    out.setAttribute("aria-live","polite");
    function refresh() {
      if (!count.checkValidity() || !Number.isSafeInteger(count.valueAsNumber)) {
        out.replaceChildren(element("p", "", "Укажите целое число роликов от одного."));
        return;
      }
      editCount = count.valueAsNumber;
      editStyle = style.selectedIndex;
      const item = editStyle ? items["creative-edit"] : items.short;
      const line = editStyle ? editStyle - 1 : editCount >= 10 ? 2 : editCount >= 5 ? 1 : 0;
      const value = item.lines[line][1];
      const unit = rubles(value);
      const total = unit && Number.isSafeInteger(unit * editCount) ? "от " + money(unit * editCount) : "По запросу";
      const estimate = element("div", "estimate");
      estimate.append("За весь заказ ", element("strong", "", total));
      out.replaceChildren(element("span", "", value + " за ролик"),estimate,
        enquire(item, " Стиль — " + style.selectedOptions[0].textContent.toLowerCase() + ". Количество роликов — " + editCount + "."));
    }
    count.oninput = style.onchange = refresh;
    refresh();
    quote.append(input,out);
    return quote;
  }

  const webGoals = {
    "site-card": "Представить себя",
    "telegram-bot": "Принимать заявки в Telegram",
    landing: "Продать одну услугу",
    "business-site": "Рассказать о компании",
    shop: "Показать товары",
    automation: "Автоматизировать запись",
  };
  let webChoice = "site-card";
  function webPanel() {
    const grid = element("div", "web-tools");
    const questions = element("div", "");
    const choices = element("div", "web-goals");
    questions.append(element("h2", "", "Какая у вас задача?"), choices);
    const answer = element("div", "web-result");
    answer.setAttribute("aria-live", "polite");
    for (const [id,label] of Object.entries(webGoals)) {
      const a = link("", "#"+id, "");
      a.append(sign(id), label);
      choices.append(a);
    }
    grid.append(questions, answer);
    return grid;
  }
  function selectWeb(id) {
    webChoice = id;
    const item = items[id];
    $$(".web-goals a").forEach((a) => a.setAttribute("aria-current", String(a.hash === "#" + id)));
    const pane = element("article", "solution");
    pane.id = id;
    const price = item.lines ? item.lines[0][1] : item.price;
    pane.append(element("h3", "", item.title), element("strong", "price", price || "По запросу"),
      element("p", "", item.description));
    if (item.lines) pane.append(priceTable(item.lines));
    pane.append(element("p","needed",item.ask),enquire(item));
    $(".web-result").replaceChildren(pane);
  }


  function showCategory(next) {
    category = next;
    $$(".categories a").forEach((t) => t.setAttribute("aria-current", t.hash === "#" + next.id ? "true" : "false"));
    const catalog = $("#catalog");
    if (next.id === "production") return catalog.replaceChildren(reelsPanel());
    if (next.id === "web") {
      catalog.replaceChildren(webPanel());
      return selectWeb(webChoice);
    }
    const grid = element("div", "service-grid");
    grid.append(...next.items.map((s) => serviceCard(s.id)));
    catalog.replaceChildren(editQuote(), grid);
  }
  function updateRates(values) {
    rates = values;
    const rent = rateFor(items.rent);
    const first = $(".firstprice");
    first.textContent = "Аренда и съёмка ↓";
    if (rent?.options.length) {
      const one = rent.options.find((o) => o.minutes === 60);
      const two = rent.options.find((o) => o.minutes === 120);
      if (one) {
        const flat = flatRate(rent, one);
        first.replaceChildren("Аренда ", element("b", "", money(one.price)), flat ? " за час ↓" : " за первый час");
        if (!flat && two && two.price > one.price) {
          const delta = two.price - one.price;
          const uniform = rent.options.every((o) => o.price === one.price + delta * (o.minutes / 60 - 1));
          first.append(document.createElement("br"),element("span", "", uniform ? "Дальше по " + money(delta) + " за час" : "Два часа за " + money(two.price)));
        }
      }
    }
    const opened = $$("main details[open][id]").map((t) => t.id);
    showOffers();
    $("#studioCatalog").replaceChildren(...["rent","reels","hours"].map(serviceCard));
    $("#cameraCatalog").replaceChildren(...["two-cameras","podcast","four-cameras"].map(serviceCard));
    $("#equipment-shelf").replaceChildren(serviceCard("equipment"));
    showAvatars();
    showCategory(category);
    opened.forEach((id) => {
      const n = document.getElementById(id);
      if (n) n.open = true;
    });
  }

  const telegram = document.documentElement.classList.contains("tg-app");
  let fromCarousel = false;
  function route(hash) {
    const key = hash === "#reels-ten" ? "reels-full" : hash.slice(1);
    const owns = (group) => group.id === key || group.items.some((i) => i.id === key);
    const group = categories.find(owns);
    const previous = view;
    const shared = ["contacts","faq","process"].includes(key);
    if (key === "booking" || telegram || (!hash && new URLSearchParams(location.search).has("service"))) view = "book";
    else if (shared) view = key === "process" && !["home","studio","book"].includes(view) ? "home" : view;
    else if (owns(studio) || ["pricing","recording","studio","gear","loyalty","studioCatalog","cameraCatalog","equipment-shelf"].includes(key)) view = "studio";
    else if (owns(ai) || ["repeat", "avatar-process","aiFilms","aiCatalog","ai-offer"].includes(key)) view = "ai";
    else if (key === "team" || (group && !["turnkey","series"].includes(key))) view = "team";
    else view = "home";
    if (view === "studio" && previous !== "studio") drawPair();
    if (view === "book" && previous !== "book") {
      const back = $("#back-to-choice");
      back.href = fromCarousel ? "#top" : previous === "studio" ? "#pricing" : previous === "team" ? "#team" : previous === "ai" ? "#ai" : "#podcasts";
      back.textContent = fromCarousel ? "← К локациям" : "← Вернуться к выбору";
    }
    if (view === "team" && group && group !== category) showCategory(group);
    if (view === "team" && Object.hasOwn(webGoals, key) && category.id === "web") selectWeb(key);
    $$("[data-page]").forEach((el) => { el.hidden = el.dataset.page !== view; });
    $$("[data-faq]").forEach((el) => { el.hidden = !el.dataset.faq.split(" ").includes(view); });
    const active = ["cases","verticals","episodes"].includes(key) ? "#cases" : key === "contacts" ? "#contacts" : null;
    $$("#nav a").forEach((a) => {
      if (active ? active === a.hash : a.dataset.tab === view) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    if (telegram) return;
    if (previous !== view) pauseAll();
    if (key === "episodes" || key === "verticals" || key === "cases") {
      $(key === "verticals" ? '[aria-controls="verticals"]' : '[aria-controls="episodes"]').click();
    }
    if (!key && previous === view && view === "home") return;
    if (category.id === "web" && Object.hasOwn(webGoals, key) && previous === "team" && matchMedia("(min-width:721px)").matches) {
      $(".web-tools").scrollIntoView({block:"nearest"});
      return;
    }
    const targetKey = ["episodes","verticals"].includes(key) ? "cases"
      : ["production","edit","web"].includes(key) ? "team"
      : ["turnkey","series","raw"].includes(key) ? "podcasts" : key;
    let target = document.getElementById(targetKey);
    if (!target || target.hidden || target.closest("[hidden]")) target = $('[data-page="' + view + '"]');
    if (target.matches("details")) target.open = true;
    if (["top","team","pricing","ai","booking","start",""].includes(key))
      window.scrollTo({top:0,behavior:"instant"});
    else target.scrollIntoView({block:"start",behavior:previous === view ? "auto" : "instant"});
  }
  document.addEventListener("luma:services", (e) => updateRates(e.detail));
  updateRates([]);

  const track = $(".episodes");
  function syncArrows() {
    $('[data-direction="-1"]').disabled = track.scrollLeft < 1;
    $('[data-direction="1"]').disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
  }
  track.addEventListener("scroll", syncArrows, { passive: true });
  new ResizeObserver(syncArrows).observe(track);
  $$(".work-switch button").forEach((button) =>
    button.addEventListener("click", () => {
      $$(".work-switch button").forEach((tab) => {
        tab.setAttribute("aria-pressed", String(tab === button));
        document.getElementById(tab.getAttribute("aria-controls")).hidden = tab !== button;
      });
      syncArrows();
    }),
  );
  $$("[data-direction]").forEach((button) =>
    button.addEventListener("click", () => {
      const step = track.children[1].offsetLeft - track.children[0].offsetLeft;
      const count = Math.max(1, Math.round(track.clientWidth / step));
      track.scrollBy({
        left: Number(button.dataset.direction) * step * count,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
    }),
  );
  if (!document.documentElement.classList.contains("tg-app")) {
    $(".thumbs").innerHTML = rooms
      .map((r, i) => `<button data-room="${i}">${img(r.p)}<span>${r.n}</span></button>`)
      .join("");
    initCarousel();
    selectRoom(0);
    route(location.hash);
  }
  window.addEventListener("hashchange", () => route(location.hash));
  document.addEventListener("click", (e) => {
    const t = e.target.closest("button,a");
    if (e.target === dialog) dialog.close();
    if (t?.id === "toggle") return menu(!document.body.classList.contains("opened"));
    menu(false);
    if (!t) return;
    const d = t.dataset;
    if (t.hash === "#booking" || d.save) fromCarousel = t === roomBook;
    if (d.bookService) $("#step-service").classList.add("preset");
    if (t.id === "change-service" || t.id === "booking-restart" || d.save) {
      $("#step-service").classList.remove("preset");
      if (t.id === "change-service") $('#step-service [aria-pressed=true]')?.focus();
    }
    if (d.play !== undefined) {
      const v = $("video", t);
      if (!v.paused) return v.pause();
      pauseAll();
      v.muted = true;
      v.onplay = () => {
        t.classList.add("playing");
        t.setAttribute("aria-label", "Пауза");
      };
      v.onpause = () => {
        t.classList.remove("playing");
        t.setAttribute("aria-label", "Смотреть пример съёмки без звука");
      };
      v.play().catch(() => {
        t.replaceWith(link("Открыть видео ↗", v.src, "btn"));
      });
      return;
    }
    if (t.closest(".booking")) return;
    pauseAll();
    if (t.tagName === "A" && t.hash && location.hash === t.hash) route(t.hash);
    if (d.preview !== undefined || d.room !== undefined) selectRoom(Number(d.preview ?? d.room));
    if (d.browse) selectRoom(room + Number(d.browse));
    if (d.step) {
      selectRoom(room + Number(d.step));
      $('[data-step="' + d.step + '"]').focus({ preventScroll: true });
    }
    if (d.open !== undefined) {
      slide = 0;
      drawModal();
      dialog.showModal();
    }
    if (d.photo) {
      const count = rooms[room].extra ? 3 : 2;
      slide = (slide + Number(d.photo) + count) % count;
      drawModal();
      $('[data-photo="' + d.photo + '"]').focus({ preventScroll: true });
    }
    if (t.classList.contains("close")) dialog.close();
    if (d.save) {
      if (dialog.open) dialog.close();
      const selected = $(".selected-room");
      selected.src = frames.children[room].src;
      selected.classList.toggle("dark", rooms[room].p === 4057);
      document.dispatchEvent(new CustomEvent("luma:room", { detail: rooms[room].n }));
      location.hash = "booking";
    }
  });
  dialog.addEventListener("close", () => $(".inside").replaceChildren());
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") menu(false);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseAll();
  });
})();
