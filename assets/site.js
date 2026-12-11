// Start buttons: the Start Game menu in the header, the phone bar, and click counts in Plausible ("Start button" goal).
(function () {
  var closeMenus = function (except) {
    document.querySelectorAll('details.navstart[open]').forEach(function (d) { if (d !== except) d.removeAttribute('open'); });
  };
  document.addEventListener('click', function (e) {
    var t = e.target;
    closeMenus(t.closest ? t.closest('details.navstart') : null);
    var a = t.closest ? t.closest('[data-start]') : null;
    if (a && window.plausible) plausible('Start button', { props: { where: a.getAttribute('data-start'), game: a.getAttribute('data-game') } });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenus(null); });
  // Phone bar: shows once the big start buttons at the top of the page have scrolled out of view.
  var bar = document.querySelector('.startbar'); if (!bar) return;
  var show = function (on) { bar.classList.toggle('on', on); document.body.classList.toggle('bar-on', on); };
  var top = document.querySelector('.hero .duo');
  if (top && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { var en = es[0]; show(!en.isIntersecting && en.boundingClientRect.top < 0); }).observe(top);
  } else {
    var onScroll = function () { show(window.scrollY > 400); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }
})();
