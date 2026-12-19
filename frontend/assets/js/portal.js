// ---------------------------------------------------------------------------
// Shared helpers for the parent portal pages (fees, attendance, result).
// ---------------------------------------------------------------------------

// Fill a "student card" element with the signed-in child's details.
function renderStudentCard(student, hostId) {
  const host = document.getElementById(hostId || 'student-card');
  if (!host) return;

  const initials = (student.name || '?')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  host.innerHTML = '';

  const avatar = document.createElement('div');
  avatar.className = 'avatar-initials';
  avatar.textContent = initials;

  const body = document.createElement('div');
  const name = document.createElement('h2');
  name.textContent = student.name;
  const meta = document.createElement('p');
  meta.textContent = `${student.className} - Section ${student.section || 'A'}  |  Roll No ${
    student.rollNo || '-'
  }  |  App No ${student.applicationNumber}`;
  body.appendChild(name);
  body.appendChild(meta);

  const badge = document.createElement('span');
  badge.className = 'pill pill-info ms-auto';
  badge.textContent = 'Parent Portal';

  host.appendChild(avatar);
  host.appendChild(body);
  host.appendChild(badge);
}

// Show the "please sign in" panel or the portal content, based on the session.
function setupPortalPage() {
  const guest = document.getElementById('portal-guest');
  const content = document.getElementById('portal-content');
  const isParent = Session.isParent();

  if (guest) guest.hidden = isParent;
  if (content) content.hidden = !isParent;
  return isParent;
}
