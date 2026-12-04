const photos = Array.from(document.querySelectorAll("[data-photo]"));
const viewer = document.querySelector(".viewer");
const closeButton = viewer.querySelector(".viewer-close");
const fullImage = viewer.querySelector("#photo-full");
const caption = viewer.querySelector("#photo-title");
const counter = viewer.querySelector("#photo-count");
let current = 0;
let returnFocus;

function displayPhoto(index) {
  current = (index + photos.length) % photos.length;
  const link = photos[current];
  fullImage.alt = link.querySelector("img").alt;
  fullImage.src = link.href;
  counter.textContent = `Zdjęcie ${current + 1} z ${photos.length}`;
  caption.textContent = link.querySelector("figcaption").textContent;
}

function openPhoto(index) {
  returnFocus = photos[index];
  displayPhoto(index);
  viewer.showModal();
}

if (typeof viewer.showModal === "function") {
  photos.forEach((link, index) => {
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openPhoto(index);
    });
  });
  const requested = photos.findIndex(link => "#" + link.id === location.hash);
  if (requested >= 0) openPhoto(requested);
}

closeButton.addEventListener("click", () => viewer.close());
viewer.addEventListener("click", event => {
  const button = event.target.closest("[data-step]");
  if (button) displayPhoto(current + Number(button.dataset.step));
  if (event.target !== viewer) return;
  const box = viewer.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) viewer.close();
});
viewer.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    displayPhoto(current + (event.key === "ArrowRight" ? 1 : -1));
  }
});
viewer.addEventListener("close", () => {
  if (location.hash && photos.some(link => "#" + link.id === location.hash)) {
    const url = new URL(location.href);
    url.hash = "";
    history.replaceState(null, "", url);
  }
  returnFocus?.focus();
});

