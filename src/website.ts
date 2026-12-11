import { gsap } from 'gsap';
import { animate } from 'motion';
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
    filmButton.textContent = 'Play animation';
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


const heroContent = document.querySelector<HTMLElement>('.hero-content');
if (heroContent && !motionPreference.matches) {
  animate(heroContent, { opacity: [0.65, 1], y: [10, 0] }, {
    duration: 0.45,
    ease: [0.22, 1, 0.36, 1],
  });
}

const carousel = document.querySelector<HTMLElement>('.photo-carousel');
const controls = carousel?.querySelector<HTMLElement>('.carousel-controls');
const position = carousel?.querySelector<HTMLElement>('.carousel-position');
const slides = Array.from(carousel?.querySelectorAll<HTMLElement>('.carousel-slide') ?? []);

if (carousel && controls && position && slides.length > 1) {
  controls.hidden = false;
  let activeIndex = 0;

  const move = (direction: number) => {
    const currentSlide = slides[activeIndex];
    gsap.killTweensOf(currentSlide);
    gsap.set(currentSlide, { clearProps: 'opacity,transform' });
    currentSlide.hidden = true;

    activeIndex = (activeIndex + direction + slides.length) % slides.length;
    const nextSlide = slides[activeIndex];
    nextSlide.hidden = false;
    position.textContent = `Photo ${activeIndex + 1} of ${slides.length}`;
    if (!motionPreference.matches) {
      gsap.fromTo(nextSlide, { opacity: 0.45, x: direction * 14 }, {
        opacity: 1, x: 0, duration: 0.32, ease: 'power2.out', clearProps: 'opacity,transform',
      });
    }
  };

  controls.querySelector('.carousel-previous')?.addEventListener('click', () => move(-1));
  controls.querySelector('.carousel-next')?.addEventListener('click', () => move(1));
  carousel.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowRight' ? 1 : -1);
  });
}
