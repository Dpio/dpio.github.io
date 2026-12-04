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
  const current = menuSections.filter(section => section.getBoundingClientRect().top <= margin + 10).pop() || menuSections[0];
  for (const link of jumpLinks) {
    if (link.hash === "#" + current.id) link.setAttribute("aria-current", "location");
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
