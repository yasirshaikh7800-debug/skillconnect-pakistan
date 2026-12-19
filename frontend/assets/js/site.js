// ---------------------------------------------------------------------------
// Shared layout: injects the top bar, navigation and footer on every page.
// Keeping them in one place means a menu change is made only once.
// ---------------------------------------------------------------------------
(function () {
  const SCHOOL = 'Sunrise Public School';
  const TAGLINE = 'Learning today, leading tomorrow';

  const links = [
    { href: 'index.html', label: 'Home' },
    { href: 'admission.html', label: 'Admission' },
    { href: 'fees.html', label: 'Fees' },
    { href: 'attendance.html', label: 'Attendance' },
    { href: 'result.html', label: 'Result' },
    { href: 'contact.html', label: 'Contact' },
  ];

  // "/" or "/index.html" both count as the home page.
  const current = window.location.pathname.split('/').pop() || 'index.html';

  // Right-hand buttons change with the signed-in role.
  function authButtons() {
    if (Session.isParent()) {
      return `
        <a class="btn btn-brand btn-sm" href="fees.html"><i class="bi bi-person-badge me-1"></i>My Portal</a>
        <button class="btn btn-outline-brand btn-sm" type="button" data-sms-logout>Logout</button>`;
    }
    if (Session.isAdmin()) {
      return `
        <a class="btn btn-brand btn-sm" href="admin-dashboard.html"><i class="bi bi-speedometer2 me-1"></i>Dashboard</a>
        <button class="btn btn-outline-brand btn-sm" type="button" data-sms-logout>Logout</button>`;
    }
    return `
      <a class="btn btn-outline-brand btn-sm" href="parent-login.html">Parent Portal</a>
      <a class="btn btn-brand btn-sm" href="admin-login.html">Admin Login</a>`;
  }

  // --- Navigation ----------------------------------------------------------
  const navHost = document.getElementById('site-nav');
  if (navHost) {
    navHost.innerHTML = `
      <div class="topbar d-none d-md-block">
        <div class="container">
          <div>
            <span><i class="bi bi-telephone-fill"></i>+92 42 111 222 333</span>
            <span class="ms-4"><i class="bi bi-envelope-fill"></i>info@sunriseschool.edu.pk</span>
          </div>
          <div><span><i class="bi bi-clock-fill"></i>Mon - Sat, 8:00 AM - 2:30 PM</span></div>
        </div>
      </div>
      <nav class="navbar navbar-expand-lg sms-navbar sticky-top">
        <div class="container">
          <a class="navbar-brand" href="index.html">
            <!-- Logo placeholder: swap this span for <img src="assets/img/logo.png" alt="School logo"> -->
            <span class="brand-mark"><i class="bi bi-mortarboard-fill"></i></span>
            <span>
              <span class="brand-name">${SCHOOL}</span>
              <span class="brand-sub">${TAGLINE}</span>
            </span>
          </a>
          <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav"
                  aria-controls="mainNav" aria-expanded="false" aria-label="Toggle navigation">
            <span class="navbar-toggler-icon"></span>
          </button>
          <div class="collapse navbar-collapse" id="mainNav">
            <ul class="navbar-nav mx-auto">
              ${links
                .map(
                  (link) => `
                <li class="nav-item">
                  <a class="nav-link ${link.href === current ? 'active' : ''}"
                     ${link.href === current ? 'aria-current="page"' : ''}
                     href="${link.href}">${link.label}</a>
                </li>`
                )
                .join('')}
            </ul>
            <div class="d-flex flex-wrap gap-2 py-3 py-lg-0">${authButtons()}</div>
          </div>
        </div>
      </nav>`;
  }

  // --- Footer --------------------------------------------------------------
  const footerHost = document.getElementById('site-footer');
  if (footerHost) {
    footerHost.innerHTML = `
      <footer class="sms-footer">
        <div class="container">
          <div class="row g-4">
            <div class="col-lg-4">
              <div class="d-flex align-items-center gap-2 mb-3">
                <span class="brand-mark"><i class="bi bi-mortarboard-fill"></i></span>
                <span>
                  <span class="brand-name">${SCHOOL}</span>
                  <span class="brand-sub">${TAGLINE}</span>
                </span>
              </div>
              <p>A caring school community offering quality education from Playgroup to Class 10,
                 with a focus on character, curiosity and confidence.</p>
            </div>
            <div class="col-6 col-lg-2">
              <h4>Quick Links</h4>
              <a href="index.html">Home</a><br>
              <a href="admission.html">Admission</a><br>
              <a href="fees.html">Fees</a><br>
              <a href="contact.html">Contact</a>
            </div>
            <div class="col-6 col-lg-3">
              <h4>Portals</h4>
              <a href="parent-login.html">Parent Portal</a><br>
              <a href="admin-login.html">Admin Login</a><br>
              <a href="result.html">Exam Results</a><br>
              <a href="attendance.html">Attendance</a>
            </div>
            <div class="col-lg-3">
              <h4>Contact</h4>
              <p class="mb-1"><i class="bi bi-geo-alt-fill me-2"></i>12-A, Model Town, Lahore</p>
              <p class="mb-1"><i class="bi bi-telephone-fill me-2"></i>+92 42 111 222 333</p>
              <p class="mb-0"><i class="bi bi-envelope-fill me-2"></i>info@sunriseschool.edu.pk</p>
            </div>
          </div>
          <div class="footer-bottom">
            <span>&copy; ${new Date().getFullYear()} ${SCHOOL}. All rights reserved.</span>
            <span>Admissions open for the 2026-27 session</span>
          </div>
        </div>
      </footer>`;
  }

  // --- Logout (works on any page) ------------------------------------------
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-sms-logout]');
    if (!button) return;
    Session.clear();
    window.location.href = 'index.html';
  });
})();
