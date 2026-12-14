'use strict';

const cinema = document.querySelector('.cinema');
const exposures = Array.from(cinema.querySelectorAll('.exposure'));
const sceneButtons = Array.from(cinema.querySelectorAll('[data-scene]'));
const scenes = [
  ['At the counter', 'An iced coffee rests on a worn café counter.'],
  ['On the menu', 'A phone showing a plated dish lies among handwritten notes.'],
  ['In print', 'Printed photographs and proofs are stacked on a dark tabletop.']
];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
let selected = 0;

function selectScene(index) {
  if (index === selected) return;
  exposures[selected].classList.remove('active');
  sceneButtons[selected].setAttribute('aria-pressed', 'false');
  selected = index;
  exposures[index].classList.add('active');
  sceneButtons[index].setAttribute('aria-pressed', 'true');
  document.querySelector('#shot-number').textContent = String(index + 1).padStart(2, '0');
  document.querySelector('#shot-name').textContent = scenes[index][0];
  document.querySelector('#shot-description').textContent = scenes[index][1];
}

sceneButtons.forEach((button, index) => {
  button.addEventListener('click', () => selectScene(index));
  button.addEventListener('keydown', (event) => {
    const offsets = {ArrowLeft: -1, ArrowRight: 1};
    if (!(event.key in offsets)) return;
    event.preventDefault();
    const next = (index + offsets[event.key] + sceneButtons.length) % sceneButtons.length;
    sceneButtons[next].focus();
    selectScene(next);
  });
});

cinema.classList.add('scenes-ready');
const camera = cinema.querySelector('.camera');
let frame = 0;
let x = 0;
let y = 0;
function paintCamera() {
  frame = 0;
  if (reduceMotion.matches || !finePointer.matches) {
    camera.style.removeProperty('transform');
    return;
  }
  camera.style.transform = 'perspective(1300px) scale(1.025) rotateX(' + (-y * .65) + 'deg) rotateY(' + (x * .85) + 'deg) translate3d(' + (x * -3) + 'px,' + (y * -2) + 'px,0)';
}
function schedulePaint() {
  if (!frame) frame = requestAnimationFrame(paintCamera);
}
cinema.addEventListener('pointermove', (event) => {
  if (reduceMotion.matches || !finePointer.matches) return;
  const bounds = cinema.getBoundingClientRect();
  x = 2 * (event.clientX - bounds.left) / bounds.width - 1;
  y = 2 * (event.clientY - bounds.top) / bounds.height - 1;
  schedulePaint();
}, {passive:true});
function centerCamera() { x = 0; y = 0; schedulePaint(); }
cinema.addEventListener('pointerleave', centerCamera);
reduceMotion.addEventListener('change', centerCamera);
finePointer.addEventListener('change', centerCamera);

const menu = document.querySelector('.nav-toggle');
const panel = document.getElementById('mobile-panel');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  panel.hidden = !open;
}
setMenu(false);
document.querySelector('.mast').classList.add('menu-ready');
menu.addEventListener('click', () => setMenu(panel.hidden));
panel.addEventListener('click', (event) => { if (event.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !panel.hidden) { setMenu(false); menu.focus(); }
});
window.matchMedia('(max-width:680px)').addEventListener('change', () => setMenu(false));

// Closing a tall sibling above the newly opened service can leave its summary
// above the viewport. Only correct a visible summary's own native activation.
document.querySelectorAll('.service-list > details[name="studio-service"] > summary').forEach((summary) => {
  summary.addEventListener('click', () => {
    const service = summary.parentElement;
    if (service.open) return;
    const before = summary.getBoundingClientRect();
    if (before.bottom <= 0 || before.top >= window.innerHeight) return;
    requestAnimationFrame(() => {
      if (!service.open) return;
      const after = summary.getBoundingClientRect();
      if (after.top >= 0 && after.bottom <= window.innerHeight) return;
      const readingPosition = Math.min(Math.max(16, before.top), window.innerHeight * 0.2);
      window.scrollBy({top: after.top - readingPosition, behavior: 'instant'});
    });
  });
});

// Open a targeted disclosure before the browser scrolls to its fragment.
const disclosureSelector = '.service-list > details[name="studio-service"], .prices > details';

function revealDisclosure(hash, alignAfterOpening = false) {
  if (!hash) return;
  let id;
  try {
    id = decodeURIComponent(hash.slice(1));
  } catch {
    return;
  }
  const target = document.getElementById(id);
  const disclosure = target?.closest(disclosureSelector);
  if (!disclosure || disclosure.open) return;
  disclosure.open = true;
  if (alignAfterOpening) {
    requestAnimationFrame(() => {
      if (location.hash === hash && disclosure.open) {
        target.scrollIntoView({block: 'start', behavior: 'instant'});
      }
    });
  }
}

// Same-fragment clicks have no hashchange event. Keep the browser's focus,
// scroll, history, and native details keyboard behavior for local links.
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href*="#"]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey || (link.target && link.target !== '_self')) return;
  if (link.origin === location.origin && link.pathname === location.pathname && link.search === location.search) {
    revealDisclosure(link.hash);
  }
});
function revealCurrentDisclosure() {
  revealDisclosure(location.hash, true);
}
window.addEventListener('hashchange', revealCurrentDisclosure);
window.addEventListener('pageshow', (event) => {
  if (event.persisted) revealCurrentDisclosure();
});
revealCurrentDisclosure();

const form = document.getElementById('project-form');
const email = document.getElementById('email');
const businessUrl = document.getElementById('url');
const goal = document.getElementById('goal');
const submit = document.getElementById('contact-submit');
const result = document.getElementById('form-result');
const draftLink = document.getElementById('draft-open');

function clearDraft() {
  draftLink.hidden = true;
  draftLink.removeAttribute('href');
  result.textContent = '';
  for (const field of [email, businessUrl, goal]) field.setCustomValidity('');
}

function validBusinessLink(value) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password;
  } catch {
    return false;
  }
}

form.addEventListener('input', clearDraft);
form.addEventListener('change', clearDraft);
form.addEventListener('submit', event => {
  event.preventDefault();
  clearDraft();
  const address = email.value.trim();
  const website = businessUrl.value.trim();
  const message = goal.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || address.length > 254) {
    email.setCustomValidity('Enter a valid business email address.');
  }
  if (website.length > 300 || !validBusinessLink(website)) {
    businessUrl.setCustomValidity('Enter a full http or https link without a username or password.');
  }
  if (message.length < 8 || goal.value.length > 500) {
    goal.setCustomValidity('Describe your project in 8 to 500 characters.');
  }
  if (!form.reportValidity()) return;

  const body = 'My business email: ' + address + '\r\n\r\nBusiness link: ' +
    (website || 'Not provided') + '\r\n\r\nProject details:\r\n' + message.replace(/\r?\n/g, '\r\n');
  try {
    const encodedBody = encodeURIComponent(body);
    draftLink.href = 'mailto:officialvyrecreative@gmail.com?subject=VYRE%20business%20inquiry&body=' + encodedBody;
  } catch {
    result.textContent = 'Please retype any incomplete characters and prepare the draft again.';
    return;
  }
  result.textContent = 'Your draft is ready. You can edit these details or open it in your email app.';
  draftLink.hidden = false;
  draftLink.focus();
});
window.addEventListener('pageshow', event => {
  if (event.persisted) clearDraft();
});

// Keep the native controls unavailable until their submit handler is attached.
submit.disabled = false;
form.removeAttribute('inert');
form.hidden = false;

// Website concepts remain ordinary linked articles without scripting.
(() => {
 const stage = document.querySelector('.folio-stage');
 if (!stage) return;
 const list = stage.querySelector('.folio-picks');
 const tabs = [...list.querySelectorAll('button')];
 const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
 const narrow = matchMedia('(max-width:970px)');
 let current = 0;
 function selectPortfolio(index, animate = true) {
   const forward = index > current;
   current = index;
   tabs.forEach((tab, i) => {
     tab.setAttribute('aria-selected', String(i === index));
     tab.tabIndex = i === index ? 0 : -1;
     panels[i].hidden = i !== index;
   });
   if (animate && !reduceMotion.matches && Element.prototype.animate) {
     panels[index].querySelector('.folio-screen img').animate([
       {clipPath: forward ? 'inset(0 92% 0 0)' : 'inset(0 0 0 92%)', transform:'scale(1.04)'},
       {clipPath:'inset(0 0 0 0)',transform:'scale(1)'}
     ], {duration:490,easing:'cubic-bezier(.16,1,.3,1)'});
   }
 }
 list.setAttribute('role','tablist');
 const orient = () => list.setAttribute('aria-orientation', narrow.matches ? 'horizontal' : 'vertical');
 orient();
 narrow.addEventListener('change',orient);
 tabs.forEach((tab,i) => {
   tab.setAttribute('role','tab');
   panels[i].setAttribute('role','tabpanel');
   panels[i].setAttribute('aria-labelledby',tab.id);
   tab.addEventListener('click',() => { if (i !== current) selectPortfolio(i); });
   tab.addEventListener('keydown', e => {
     const keys = narrow.matches ? ['ArrowLeft','ArrowRight'] : ['ArrowUp','ArrowDown'];
     const dest = {Home:0,End:tabs.length-1,[keys[0]]:(i+tabs.length-1)%tabs.length,[keys[1]]:(i+1)%tabs.length}[e.key];
     if (!Number.isInteger(dest)) return;
     e.preventDefault();
     selectPortfolio(dest);
     tabs[dest].focus();
   });
 });
 selectPortfolio(0,false);
 list.hidden=false;
 stage.classList.add('ready');
})();
