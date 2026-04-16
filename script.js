function $(selector, root = document) {
  return root.querySelector(selector);
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function daysBetween(a, b) {
  const ms = 24 * 60 * 60 * 1000;
  const start = new Date(a.getFullYear(), a.getMonth(), a.getDate());
  const end = new Date(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((end - start) / ms);
}

function formatMoney(n) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

function roomBaseRate(room) {
  switch (room) {
    case "city-queen":
      return 149;
    case "family-suite":
      return 239;
    case "harbor-king":
    default:
      return 179;
  }
}

function estimateTotal({ room, nights, guests }) {
  const base = roomBaseRate(room);
  const guestFactor = guests <= 2 ? 1 : 1 + (guests - 2) * 0.12;
  const lengthDiscount = nights >= 5 ? 0.92 : nights >= 3 ? 0.96 : 1;
  const subtotal = base * nights * guestFactor * lengthDiscount;
  const taxes = subtotal * 0.11;
  return Math.round(subtotal + taxes);
}

function setMinDate(input, date) {
  const yyyy = String(date.getFullYear());
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  input.min = `${yyyy}-${mm}-${dd}`;
}

function setFooterYear() {
  const el = document.querySelector("[data-year]");
  if (el) el.textContent = String(new Date().getFullYear());
}

function setupHeaderElevation() {
  const header = document.querySelector("[data-elevate-on-scroll]");
  if (!header) return;

  const onScroll = () => {
    const elevated = window.scrollY > 6;
    header.classList.toggle("is-elevated", elevated);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

function setupMobileNav() {
  const header = document.querySelector(".site-header");
  const btn = document.querySelector("[data-nav-toggle]");
  const nav = document.querySelector("[data-nav]");
  if (!header || !btn || !nav) return;

  const setOpen = (open) => {
    header.classList.toggle("nav-open", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };

  btn.addEventListener("click", () => {
    const open = !header.classList.contains("nav-open");
    setOpen(open);
  });

  nav.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a) return;
    setOpen(false);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setOpen(false);
  });

  document.addEventListener("click", (e) => {
    if (!header.classList.contains("nav-open")) return;
    const inside = header.contains(e.target);
    if (!inside) setOpen(false);
  });
}

function setupBookingForm() {
  const form = document.querySelector("[data-booking-form]");
  if (!form) return;

  const checkin = $("#checkin", form);
  const checkout = $("#checkout", form);
  const guests = $("#guests", form);
  const room = $("#room", form);
  const status = $("[data-form-status]", form);

  const today = new Date();
  setMinDate(checkin, today);
  setMinDate(checkout, today);

  const setStatus = (msg, type = "info") => {
    status.textContent = msg;
    status.classList.remove("is-error", "is-success");
    if (type === "error") status.classList.add("is-error");
    if (type === "success") status.classList.add("is-success");
  };

  const compute = () => {
    if (!checkin.value || !checkout.value) {
      setStatus("Tip: pick dates to see a price estimate.");
      return null;
    }

    const inDate = new Date(checkin.value);
    const outDate = new Date(checkout.value);
    const nights = daysBetween(inDate, outDate);

    if (!(nights > 0)) {
      setStatus("Check‑out must be after check‑in.", "error");
      return null;
    }

    const nightsClamped = clamp(nights, 1, 30);
    const guestCount = Number(guests.value || 2);
    const total = estimateTotal({
      room: room.value,
      nights: nightsClamped,
      guests: guestCount,
    });

    const note =
      nights !== nightsClamped
        ? `Estimate based on ${nightsClamped} nights (max 30).`
        : `Estimated total for ${nightsClamped} night${nightsClamped === 1 ? "" : "s"}: ${formatMoney(total)} (incl. taxes).`;

    setStatus(note, "success");
    return { nights: nightsClamped, total };
  };

  checkin.addEventListener("change", () => {
    if (checkin.value) {
      const inDate = new Date(checkin.value);
      const minOut = new Date(inDate);
      minOut.setDate(minOut.getDate() + 1);
      setMinDate(checkout, minOut);
      if (checkout.value) {
        const outDate = new Date(checkout.value);
        if (!(daysBetween(inDate, outDate) > 0)) checkout.value = "";
      }
    }
    compute();
  });

  checkout.addEventListener("change", compute);
  guests.addEventListener("change", compute);
  room.addEventListener("change", compute);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const result = compute();
    if (!result) return;

    setStatus(
      `Looks good — request received. Your estimate is ${formatMoney(
        result.total
      )}. (Demo only)`,
      "success"
    );
  });
}

function setupMessageForm() {
  const form = document.querySelector("[data-message-form]");
  if (!form) return;

  const status = $("[data-message-status]", form);
  const setStatus = (msg, type = "info") => {
    status.textContent = msg;
    status.classList.remove("is-error", "is-success");
    if (type === "error") status.classList.add("is-error");
    if (type === "success") status.classList.add("is-success");
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!form.reportValidity()) {
      setStatus("Please fill out the required fields.", "error");
      return;
    }
    form.reset();
    setStatus("Thanks — your message was sent. (Demo only)", "success");
  });
}

setFooterYear();
setupHeaderElevation();
setupMobileNav();
setupBookingForm();
setupMessageForm();
