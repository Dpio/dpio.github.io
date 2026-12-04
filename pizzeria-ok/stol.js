const slides = [
  { title: "Pizza z rukolą", file: "pizza.webp", small: "pizza-mobile.webp", alt: "Pizza z rukolą, pomidorkami i wiórkami sera" },
  { title: "Za barem", file: "album/przy-ladzie.webp", small: "album/przy-ladzie-mini.webp", alt: "Szklane butelki i wiszące lampy przy ladzie w restauracji" },
  { title: "Na deser", file: "album/deser.webp", small: "deser.webp", alt: "Deser z owocami na niebieskim talerzu" }
];
const controls = document.querySelector(".slide-control");
const photo = document.querySelector(".cover-photo");
let active = 0;
controls.hidden = false;
controls.addEventListener("click", event => {
  const button = event.target.closest("button[data-step]");
  if (!button) return;
  active = (active + Number(button.dataset.step) + slides.length) % slides.length;
  const slide = slides[active];
  photo.querySelector("source").srcset = "assets/" + slide.small;
  const img = photo.querySelector("img");
  img.alt = slide.alt;
  img.src = "assets/" + slide.file;
  controls.querySelector(".slide-caption").textContent = slide.title;
});

