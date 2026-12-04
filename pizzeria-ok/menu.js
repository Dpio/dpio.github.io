const menuIndex = document.querySelector(".k-index");
const compactIndex = menuIndex.querySelector("details");
const jumpLinks = [...menuIndex.querySelectorAll("a[href^='#']")];
const menuSections = [...document.querySelectorAll(".k-category[id]")];

menuIndex.addEventListener("click", event => {
  const link = event.target.closest("a[href^='#']");
  if (link && compactIndex.open) {
    compactIndex.open = false;
    document.getElementById(link.hash.slice(1))?.focus({ preventScroll: true });
  }
});

function updateCategory() {
  const margin = parseFloat(getComputedStyle(menuSections[0]).scrollMarginTop);
  const visible = menuSections.filter(section => !section.hidden);
  const current = visible.filter(section => section.getBoundingClientRect().top <= margin + 10).pop() || visible[0];
  for (const link of jumpLinks) {
    if (current && link.hash === "#" + current.id) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}

let scheduled = false;
function scheduleUpdate() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => { updateCategory(); scheduled = false; });
}
window.addEventListener("scroll", scheduleUpdate, { passive: true });
window.addEventListener("resize", scheduleUpdate);
updateCategory();

const toolsBar = document.querySelector("#menu-tools");
const search = document.querySelector("#dish-query");
const filterButtons = [...toolsBar.querySelectorAll("[data-filter]")];
const reset = toolsBar.querySelector(".shop-reset");
const dialog = document.querySelector(".basket");
const lines = dialog.querySelector(".basket-list");
const empty = dialog.querySelector(".basket-empty");
const summary = dialog.querySelector(".basket-summary");
const announcer = document.querySelector("#basket-status");
const floatingCart = document.querySelector(".shop-float");
const money = new Intl.NumberFormat("pl-PL", {style: "currency", currency: "PLN"});
const legacyKey = "pizzeria-ok:przy-stole:koszyk:v1:" + dialog.dataset.city;
const picker = document.querySelector(".branch-picker");
const storageKey = picker ? "pizzeria-ok:przy-stole:koszyk:v2:gorzow" : legacyKey;
const preferenceKey = "pizzeria-ok:przy-stole:gorzow:lokal";
const branches = {ken: "K.E.N.", panorama: "Panorama"};
const previous = document.querySelector(".previous-basket");
const assign = previous?.querySelector("[data-assign]");
const phones = [...dialog.querySelectorAll(".basket-contact a")];
let branch = "ken";
let cityBaskets = {ken: {}, panorama: {}, pending: {}};
const catalog = new Map();
let basket = new Map();
let canStore = true;

function fold(text) {
  return text.toLocaleLowerCase("pl").replaceAll("ł", "l").normalize("NFD").replace(/\p{M}/gu, "");
}

function makeButton(label, text) {
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-label", label);
  button.textContent = text;
  return button;
}

for (const section of menuSections) {
  const category = section.querySelector("h2").textContent;
  for (const row of section.querySelectorAll(".k-item")) {
    const name = row.querySelector("h3").firstChild.textContent.trim();
    const id = section.id + "/" + name;
    const price = row.querySelector(".k-price");
    const cents = Math.round(Number.parseFloat(price.textContent.replace(",", ".")) * 100);
    const text = fold([category, row.querySelector("h3").textContent, row.querySelector("p")?.textContent || ""].join(" "));
    const item = {id, name, category, cents, row, section, text, hot: !!row.querySelector(".k-tag-hot"), veg: !!row.querySelector(".k-tag:not(.k-tag-hot)")};
    catalog.set(id, item);
    const add = makeButton("Dodaj do koszyka: " + name, "+");
    add.className = "shop-add";
    add.addEventListener("click", () => changeQuantity(item, 1));
    row.querySelector(".k-item-heading").append(add);
  }
}

function filterMenu() {
  const terms = fold(search.value.trim()).split(/\s+/).filter(Boolean);
  const tags = filterButtons.filter(b => b.getAttribute("aria-pressed") === "true").map(b => b.dataset.filter);
  const active = terms.length > 0 || tags.length > 0;
  let matches = 0;
  const matchingSections = new Set();
  for (const item of catalog.values()) {
    const show = terms.every(term => item.text.includes(term)) && tags.every(tag => item[tag]);
    item.row.hidden = !show;
    if (show) {
      matchingSections.add(item.section);
      matches++;
    }
  }
  for (const section of menuSections) section.hidden = active && !matchingSections.has(section);
  for (const link of jumpLinks) link.parentElement.hidden = document.getElementById(link.hash.slice(1)).hidden;
  reset.hidden = !active;
  menuIndex.hidden = !matches;
  document.querySelector("#no-results").hidden = matches > 0;
  document.querySelector("#results").textContent = "Pozycje: " + matches;
  updateCategory();
}

search.addEventListener("input", filterMenu);
for (const button of filterButtons) {
  button.addEventListener("click", () => {
    button.setAttribute("aria-pressed", String(button.getAttribute("aria-pressed") !== "true"));
    filterMenu();
  });
}
reset.addEventListener("click", () => {
  search.value = "";
  for (const button of filterButtons) button.setAttribute("aria-pressed", "false");
  filterMenu();
  search.focus();
});

function validItems(records) {
  return new Map(Object.entries(records || {}).filter(([id, n]) => catalog.has(id) && Number.isInteger(n) && n > 0 && n <= 99));
}

function loadBasket() {
  if (canStore) {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (picker) {
        cityBaskets = saved || {ken: {}, panorama: {}, pending: JSON.parse(localStorage.getItem(legacyKey)) || {}};
      } else {
        basket = validItems(saved);
      }
    } catch { /* The in-memory baskets also work when storage is disabled. */ }
  }
  if (picker) basket = validItems(cityBaskets[branch]);
}

function writeBasket(target, update) {
  function commit() {
    loadBasket();
    const items = picker ? validItems(cityBaskets[target]) : basket;
    update(items);
    const records = Object.fromEntries(items);
    if (picker) cityBaskets[target] = records;
    try { localStorage.setItem(storageKey, JSON.stringify(picker ? cityBaskets : records)); }
    catch { canStore = false; }
    basket = picker ? validItems(cityBaskets[branch]) : items;
    renderBasket();
  }
  if (navigator.locks && canStore) return navigator.locks.request(storageKey, commit);
  commit();
}

function changeQuantity(item, delta) {
  const target = branch;
  writeBasket(target, items => {
    const next = Math.min(99, Math.max(0, (items.get(item.id) || 0) + delta));
    if (next) items.set(item.id, next);
    else items.delete(item.id);
    announcer.textContent = item.name + " — " + (picker ? branches[target] : "Szczecin") + ", w koszyku: " + next;
  });
}

function selectBranch(value) {
  branch = Object.hasOwn(branches, value) ? value : "ken";
  for (const radio of picker.querySelectorAll("input")) radio.checked = radio.value === branch;
  for (const label of document.querySelectorAll("[data-branch-name]")) label.textContent = branches[branch];
  for (const phone of phones) phone.hidden = phone.dataset.branch !== branch;
  assign.textContent = "Przypisz do " + branches[branch];
  try { localStorage.setItem(preferenceKey, branch); } catch { /* Selection stays active in this page. */ }
  if (location.protocol !== "file:") {
    const url = new URL(location.href);
    url.searchParams.set("lokal", branch);
    history.replaceState(null, "", url);
  }
  loadBasket();
  renderBasket();
}

if (picker) {
  let initial = new URLSearchParams(location.search).get("lokal");
  if (!Object.hasOwn(branches, initial)) {
    try { initial = localStorage.getItem(preferenceKey); } catch { /* Default to K.E.N. */ }
  }
  selectBranch(initial);
  picker.hidden = false;
  picker.addEventListener("change", event => selectBranch(event.target.value));
  assign.addEventListener("click", () => writeBasket(branch, items => {
    for (const [id, n] of validItems(cityBaskets.pending)) {
      const space = 99 - (items.get(id) || 0);
      items.set(id, (items.get(id) || 0) + Math.min(n, space));
      if (n > space) cityBaskets.pending[id] = n - space;
      else delete cityBaskets.pending[id];
    }
    announcer.textContent = "Zaktualizowano koszyk lokalu " + branches[branch];
  }));
}

function renderBasket() {
  if (previous) previous.hidden = !validItems(cityBaskets.pending).size;
  let total = 0;
  let count = 0;
  const focused = document.activeElement;
  const focusKey = focused?.closest("li")?.dataset.id;
  const action = focused?.dataset.action;
  const rows = document.createDocumentFragment();
  for (const [id, quantity] of basket) {
    const item = catalog.get(id);
    count += quantity;
    total += item.cents * quantity;
    const line = document.createElement("li");
    line.dataset.id = id;
    const name = document.createElement("strong");
    name.textContent = item.name;
    const amount = document.createElement("span");
    amount.textContent = money.format(item.cents * quantity / 100);
    const details = document.createElement("small");
    details.textContent = item.category + " · " + money.format(item.cents / 100) + " / szt.";
    const controls = document.createElement("div");
    controls.className = "basket-quantity";
    for (const [key, label, sign, difference] of [["less","Zmniejsz ilość","−",-1],["more","Zwiększ ilość","+",1]]) {
      const button = makeButton(label + ": " + item.name, sign);
      button.dataset.action = key;
      button.disabled = difference > 0 && quantity === 99;
      button.addEventListener("click", () => changeQuantity(item, difference));
      controls.append(button);
      if (key === "less") controls.append(String(quantity));
    }
    const remove = makeButton("Usuń z koszyka: " + item.name, "Usuń");
    remove.dataset.action = "remove";
    remove.addEventListener("click", () => changeQuantity(item, -99));
    controls.append(remove);
    line.append(name, amount, details, controls);
    rows.append(line);
  }
  lines.replaceChildren(rows);
  empty.hidden = count > 0;
  summary.hidden = !count;
  floatingCart.hidden = !count;
  dialog.querySelector("[data-total]").textContent = money.format(total / 100);
  for (const counter of document.querySelectorAll("[data-count]")) counter.textContent = count;
  if (dialog.open && focusKey) {
    const line = [...lines.children].find(entry => entry.dataset.id === focusKey) || lines.firstElementChild;
    const target = line?.querySelector('[data-action="' + action + '"]:not(:disabled)') || dialog.querySelector("[data-close]");
    target.focus();
  }
}

for (const button of document.querySelectorAll(".shop-open")) {
  button.addEventListener("click", () => { loadBasket(); renderBasket(); dialog.showModal(); });
}
dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => {
  if (floatingCart.hidden && document.activeElement === document.body) toolsBar.querySelector(".shop-open").focus();
});
window.addEventListener("storage", event => {
  if (event.key === storageKey || event.key === null) { loadBasket(); renderBasket(); }
});
window.addEventListener("pageshow", () => { loadBasket(); renderBasket(); });
loadBasket();
renderBasket();
filterMenu();
toolsBar.hidden = false;
