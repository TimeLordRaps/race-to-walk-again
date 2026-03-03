/* Race to Walk Again — site-wide navigation bar
 * Include via <script src="[relative]/nav.js"></script> at end of <body>.
 * Auto-detects depth from root by checking its own script src. */
(function () {
  var s = document.currentScript;
  var base = '';
  if (s && s.src) {
    var parts = new URL(s.src).pathname.split('/');
    // nav.js lives at root — count how many dirs deep the page is
    var idx = parts.lastIndexOf('nav.js');
    if (idx > 0) {
      var pageParts = window.location.pathname.split('/');
      var navParts = new URL(s.src).pathname.split('/');
      // both share a common prefix up to the repo root
      var depth = pageParts.length - navParts.length;
      for (var i = 0; i < depth; i++) base += '../';
    }
  }
  // Fallback: use script src attribute directly
  if (!base && s) {
    var attr = s.getAttribute('src') || '';
    base = attr.replace('nav.js', '');
  }

  var currentPath = window.location.pathname;
  function isActive(href) {
    var full = new URL(base + href, window.location.href).pathname;
    return currentPath === full || currentPath.endsWith('/' + href);
  }

  var links = [
    { label: 'Home',        href: 'index.html' },
    { label: 'Protocols',   href: 'protocols.html' },
    { label: 'Simulator',   href: 'sim/index.html' },
    { label: 'Optimizer',    href: 'protocol_optimizer/renderer.html' },
    { label: 'Builder',     href: 'docs/index.html' },
    { label: 'Leaderboard', href: 'docs/leaderboard.html' },
    { label: 'Papers',      href: 'papers/paper_catalogue_index.html' },
    { label: 'Tips',        href: 'docs/tips.html' },
    { label: 'Share',       href: 'share.html' },
  ];

  var nav = document.createElement('nav');
  nav.id = 'site-nav';
  nav.innerHTML =
    '<div class="nav-inner">' +
      '<a class="nav-brand" href="' + base + 'index.html">Race to Walk Again</a>' +
      '<button class="nav-toggle" aria-label="Menu" onclick="this.parentElement.classList.toggle(\'open\')">' +
        '<span></span><span></span><span></span>' +
      '</button>' +
      '<div class="nav-links">' +
        links.map(function (l) {
          return '<a href="' + base + l.href + '"' +
            (isActive(l.href) ? ' class="active"' : '') +
            '>' + l.label + '</a>';
        }).join('') +
      '</div>' +
    '</div>';

  var style = document.createElement('style');
  style.textContent =
    '#site-nav{position:fixed;top:0;left:0;right:0;z-index:10000;' +
    'background:#060a12ee;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);' +
    'border-bottom:1px solid #1e293b;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif}' +
    '.nav-inner{max-width:1100px;margin:0 auto;display:flex;align-items:center;padding:0 20px;height:52px;gap:8px}' +
    '.nav-brand{color:#4ade80;font-weight:800;font-size:.95rem;text-decoration:none;letter-spacing:-.02em;white-space:nowrap;margin-right:auto}' +
    '.nav-links{display:flex;gap:4px;align-items:center}' +
    '.nav-links a{color:#94a3b8;font-size:.82rem;font-weight:500;text-decoration:none;padding:6px 12px;border-radius:6px;transition:color .15s,background .15s;white-space:nowrap}' +
    '.nav-links a:hover{color:#f1f5f9;background:#1e293b}' +
    '.nav-links a.active{color:#38bdf8;background:#0c1a2e}' +
    '.nav-toggle{display:none;background:none;border:none;cursor:pointer;padding:6px;flex-direction:column;gap:4px}' +
    '.nav-toggle span{display:block;width:20px;height:2px;background:#94a3b8;border-radius:1px;transition:transform .2s}' +
    '@media(max-width:720px){' +
      '.nav-toggle{display:flex}' +
      '.nav-links{display:none;position:absolute;top:52px;left:0;right:0;background:#0a0f1aee;backdrop-filter:blur(12px);' +
        'flex-direction:column;padding:8px 16px 16px;border-bottom:1px solid #1e293b;gap:2px}' +
      '.nav-inner.open .nav-links{display:flex}' +
      '.nav-links a{padding:10px 14px;font-size:.9rem}' +
    '}';

  document.head.appendChild(style);
  document.body.insertBefore(nav, document.body.firstChild);

  // Push body content down so it doesn't hide behind fixed nav
  var spacer = document.createElement('div');
  spacer.style.height = '52px';
  document.body.insertBefore(spacer, nav.nextSibling);
})();
