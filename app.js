const TERMS = [
  { key: 'fall', alt: 'F' },
  { key: 'winter', alt: 'W' },
  { key: 'spring', alt: 'S' },
  { key: 'summer', alt: 'U' },
];

/**
 * Builds a single term checkmark cell (or blank placeholder if not offered).
 */
function createTermCell(term, alt) {
  const td = document.createElement('td');
  td.className = 'check';

  if (!term) {
    td.textContent = '\u00a0';
    return td;
  }

  const link = document.createElement('a');
  link.href = term.url;
  if (term.target) {
    link.target = term.target;
  }

  const img = document.createElement('img');
  img.src = 'i/checkmark.gif';
  img.alt = alt;

  link.appendChild(img);
  td.appendChild(link);
  return td;
}

/**
 * Builds the prerequisites cell from plain-text strings and { label, url } link objects.
 */
function createPrerequisitesCell(prerequisites) {
  const td = document.createElement('td');

  for (const part of prerequisites) {
    if (typeof part === 'string') {
      td.appendChild(document.createTextNode(part));
    } else {
      const link = document.createElement('a');
      link.href = part.url;
      link.textContent = part.label;
      td.appendChild(link);
    }
  }

  return td;
}

/**
 * Builds one course row (<tr>) from a course object in courses.json.
 */
function createCourseRow(course) {
  const tr = document.createElement('tr');

  const nameCell = document.createElement('td');
  nameCell.className = 'cname';
  const nameLink = document.createElement('a');
  nameLink.href = course.url;
  nameLink.textContent = course.title;
  nameCell.appendChild(nameLink);
  tr.appendChild(nameCell);

  for (const term of TERMS) {
    tr.appendChild(createTermCell(course.terms[term.key], term.alt));
  }

  tr.appendChild(createPrerequisitesCell(course.prerequisites));
  return tr;
}

/**
 * Renders all course sections and rows into the table body.
 */
function renderCourseTable(tbody, sections) {
  const fragment = document.createDocumentFragment();

  for (const section of sections) {
    const headingRow = document.createElement('tr');
    const headingCell = document.createElement('th');
    headingCell.className = 'heading';
    headingCell.colSpan = 6;
    headingCell.textContent = section.heading;
    headingRow.appendChild(headingCell);
    fragment.appendChild(headingRow);

    for (const course of section.courses) {
      fragment.appendChild(createCourseRow(course));
    }
  }

  tbody.replaceChildren(fragment);
}

/**
 * Fetches courses.json and renders the schedule table on page load.
 */
async function loadCourses() {
  const tbody = document.getElementById('course-rows');
  if (!tbody) return;

  try {
    const response = await fetch('courses.json');
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const sections = await response.json();
    renderCourseTable(tbody, sections);
  } catch (error) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 6;
    cell.textContent =
      'Could not load courses.json. If you opened index.html directly as a file, start a local server (for example: python3 -m http.server).';
    row.appendChild(cell);
    tbody.replaceChildren(row);
    console.error('Failed to load courses.json:', error);
  }
}

loadCourses();
