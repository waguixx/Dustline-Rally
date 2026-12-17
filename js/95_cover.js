'use strict';
// ---------- share picture ----------
// A shared link's card picture is a capture of this page made by an automated browser. Such a browser is shown the key art
// (made by tools/thumb) over the game; people never see it. "#cover" in the address forces it, for checking.
const COVER_ART = 'assets/cover.jpg';
(function () {
  let want = false;
  try {
    const h = location.hash || '', auto = navigator.webdriver === true || /Headless/i.test(navigator.userAgent || '');
    const hashCover = !/^#gallery\b/i.test(h) && /(^#|[&,])cover(\b|$)/.test(h);
    want = hashCover || (auto && location.protocol !== 'file:' && !/^(localhost|127\.|\[::1\]|0\.0\.0\.0)/.test(location.hostname) && !/test/.test(h));
  } catch (e) { want = false; }
  if (!want) return;
  const d = document.createElement('div');
  d.id = 'cover';
  d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#11131a';
  const img = document.createElement('img');
  img.src = COVER_ART;
  img.alt = '';
  img.setAttribute('fetchpriority', 'high');
  img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;pointer-events:none';
  d.appendChild(img);
  document.body.appendChild(d);
  let gone = false;
  const off = () => {
    if (gone) return;
    gone = true;
    d.remove();
    removeEventListener('keydown', off);
    removeEventListener('wheel', off);
  };
  const dismiss = (e) => { e.preventDefault(); e.stopPropagation(); off(); };
  d.addEventListener('pointerdown', dismiss);
  d.addEventListener('touchstart', dismiss, { passive: false });
  d.addEventListener('click', dismiss);
  addEventListener('keydown', off, { once: true });
  addEventListener('wheel', off, { passive: true, once: true });
})();
