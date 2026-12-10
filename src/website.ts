import './brand-tokens.css';
import './website.css';

const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const film = document.querySelector<HTMLVideoElement>('#logo-film');
const filmButton = document.querySelector<HTMLButtonElement>('.film-button');

if (film && filmButton) {
  filmButton.hidden = false;

  function playFilm() {
    if (!film!.hasAttribute('src')) film!.src = film!.dataset.source!;
    void film!.play().catch(() => {
      filmButton!.textContent = 'Play animation';
    });
  }

  filmButton.addEventListener('click', () => {
    if (film.paused || film.ended) playFilm();
    else film.pause();
  });
  film.addEventListener('playing', () => {
    film.classList.add('has-played');
    filmButton.textContent = 'Pause animation';
  });
  film.addEventListener('pause', () => {
    filmButton.textContent = film.ended ? 'Replay animation' : 'Play animation';
  });
  film.addEventListener('ended', () => {
    filmButton.textContent = 'Replay animation';
  });
  film.addEventListener('error', () => {
    film.classList.remove('has-played');
    filmButton.hidden = true;
  });
  motionPreference.addEventListener('change', () => {
    if (motionPreference.matches) film.pause();
  });

  if (!motionPreference.matches) playFilm();
}

const layers = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'), (node) => ({
  node,
  speed: Number(node.dataset.parallax),
}));
let frame = 0;

function updateLayers() {
  frame = 0;
  const midpoint = window.innerHeight / 2;
  for (const { node, speed } of layers) {
    const bounds = node.parentElement!.getBoundingClientRect();
    const distance = midpoint - (bounds.top + bounds.height / 2);
    const offset = motionPreference.matches ? 0 : Math.max(-38, Math.min(38, distance * speed));
    node.style.setProperty('--parallax-y', `${offset}px`);
  }
}

function requestUpdate() {
  if (!frame) frame = window.requestAnimationFrame(updateLayers);
}

window.addEventListener('scroll', requestUpdate, { passive: true });
window.addEventListener('resize', requestUpdate, { passive: true });
motionPreference.addEventListener('change', requestUpdate);
requestUpdate();
