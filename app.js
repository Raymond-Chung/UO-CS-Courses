const TERMS = [
  { key: 'fall', alt: 'F' },
  { key: 'winter', alt: 'W' },
  { key: 'spring', alt: 'S' },
  { key: 'summer', alt: 'U' },
];

let availableYears = [];

/**
 * Reads ?year=YYYY-YY from the URL, falling back to the newest year in years.json.
 */
function getSelectedYear(years) {
  const params = new URLSearchParams(window.location.search);
  const year = params.get('year');
  return year && years.includes(year) ? year : years[0];
}

/**
 * Converts "2026-27" into "2026/27" for tab labels.
 */
function formatShortYearLabel(yearKey) {
  return yearKey.replace('-', '/');
}

/**
 * Converts a year key like "2024-25" into "CS 2024/2025 Courses".
 */
function formatAcademicTitle(yearKey) {
  const [startYear, endShort] = yearKey.split('-');
  const endYear = `${startYear.slice(0, 2)}${endShort}`;
  return `CS ${startYear}/${endYear} Courses`;
}

/**
 * Builds the 4 quick year tabs and the "Choose" dropdown from years.json.
 */
function renderYearTabs(years, activeYear) {
  const list = document.getElementById('year-tabs');
  if (!list) return;

  const fragment = document.createDocumentFragment();

  for (const yearKey of years.slice(0, 4)) {
    const li = document.createElement('li');
    li.className = `tabitem ${yearKey === activeYear ? 'current' : 'other'}`;

    const link = document.createElement('a');
    link.href = `?year=${encodeURIComponent(yearKey)}`;
    link.dataset.year = yearKey;
    link.textContent = formatShortYearLabel(yearKey);

    li.appendChild(link);
    fragment.appendChild(li);
  }

  const chooseItem = document.createElement('li');
  chooseItem.className = 'tabitem';
  chooseItem.appendChild(document.createTextNode('Choose'));

  const dropdown = document.createElement('ul');
  for (const yearKey of years) {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = `?year=${encodeURIComponent(yearKey)}`;
    link.dataset.year = yearKey;
    link.textContent = formatShortYearLabel(yearKey);
    item.appendChild(link);
    dropdown.appendChild(item);
  }

  chooseItem.appendChild(dropdown);
  fragment.appendChild(chooseItem);
  list.replaceChildren(fragment);
}

/**
 * Updates the page title, heading, term column links, and active year tab.
 */
function updateHeaderForYear(yearKey) {
  const title = formatAcademicTitle(yearKey);
  document.title = title;

  const heading = document.getElementById('page-heading');
  if (heading) {
    heading.textContent = title;
  }

  const [startYear, endShort] = yearKey.split('-');
  const startShort = startYear.slice(2);
  const termCodes = {
    'term-fall': `${startShort}F`,
    'term-winter': `${endShort}W`,
    'term-spring': `${endShort}S`,
    'term-summer': `${endShort}U`,
  };

  for (const [id, code] of Object.entries(termCodes)) {
    const link = document.getElementById(id);
    if (link) {
      link.href = `https://classes.cs.uoregon.edu/index.php?term=${code}`;
    }
  }

  const topTabs = document.querySelectorAll('#year-tabs > li.tabitem');
  for (const tab of topTabs) {
    const link = tab.querySelector(':scope > a[data-year]');
    if (!link) continue;
    const isCurrent = link.dataset.year === yearKey;
    tab.classList.toggle('current', isCurrent);
    tab.classList.toggle('other', !isCurrent);
  }
}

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
  img.src = 'images/checkmark.gif';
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
 * Builds one course row (<tr>) from a course object in the year's JSON file.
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
 * Displays a helpful error row inside the table body.
 */
function renderTableError(tbody, message) {
  const row = document.createElement('tr');
  const cell = document.createElement('td');
  cell.colSpan = 6;
  cell.textContent = message;
  row.appendChild(cell);
  tbody.replaceChildren(row);
}

/**
 * Fetches School Year/<yearKey>.json and renders the schedule table.
 */
async function loadCourses(yearKey) {
  const tbody = document.getElementById('course-rows');
  if (!tbody) return;

  updateHeaderForYear(yearKey);

  const filePath = encodeURI(`School Year/${yearKey}.json`);
  try {
    const response = await fetch(filePath);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const sections = await response.json();
    renderCourseTable(tbody, sections);
  } catch (error) {
    renderTableError(
      tbody,
      `Could not load ${filePath}. If you opened index.html directly as a file, start a local server (for example: python3 -m http.server).`
    );
    console.error(`Failed to load ${filePath}:`, error);
  }
}

/**
 * Handles clicks on the year tabs and "Choose" dropdown without full page reloads.
 */
function setupYearNavigation() {
  const tabContainer = document.querySelector('.tab');
  if (tabContainer) {
    tabContainer.addEventListener('click', (event) => {
      const link = event.target.closest('a[data-year]');
      if (!link) return;

      event.preventDefault();
      const yearKey = link.dataset.year;
      const nextUrl = `${window.location.pathname}?year=${encodeURIComponent(yearKey)}`;
      window.history.pushState({ year: yearKey }, '', nextUrl);
      loadCourses(yearKey);
    });
  }

  window.addEventListener('popstate', () => {
    if (availableYears.length > 0) {
      loadCourses(getSelectedYear(availableYears));
    }
  });
}

/**
 * Loads years.json first, builds the year tabs, then loads the selected year's courses.
 */
async function init() {
  setupYearNavigation();

  const tbody = document.getElementById('course-rows');
  try {
    const response = await fetch('years.json');
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const years = await response.json();
    if (!Array.isArray(years) || years.length === 0) {
      throw new Error('years.json must be a non-empty array');
    }

    availableYears = years;
    const selectedYear = getSelectedYear(availableYears);
    renderYearTabs(availableYears, selectedYear);
    await loadCourses(selectedYear);
  } catch (error) {
    if (tbody) {
      renderTableError(
        tbody,
        'Could not load years.json. If you opened index.html directly as a file, start a local server (for example: python3 -m http.server).'
      );
    }
    console.error('Failed to load years.json:', error);
  }
}

init();
