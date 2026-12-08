
// Stroke icons inherit the label colour in light, dark and collapsed navigation.
const workspaceIcon = (() => {
  const paths = {
    home: 'M3 10 12 3l9 7v10H15v-7H9v7H3z',
    overview: 'M3 3h7v8H3z M14 3h7v5h-7z M3 15h7v6H3z M14 12h7v9h-7z',
    director: 'M3 3v18h18 M7 16v-4 M12 16V9 M17 16V5',
    hr: 'M5 3h11l3 3v15H5z M8 10h8 M8 14h8 M8 18h5',
    recruit: 'M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M3 20v-2a6 6 0 0 1 10-4 M21 20l-3-3 M19 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    talent: 'M2 9l10-6 10 6-10 5z M6 12v5q6 5 12 0v-5 M22 9v7',
    paths: 'M5 5h11a4 4 0 0 1 0 8H8a3 3 0 0 0 0 6h11 M16 16l3 3-3 3',
    courses: 'M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1z M12 6v14',
    enrollments: 'M8 5H5v16h14V5h-3 M9 3h6v4H9z M8 14l3 3 5-6',
    onboarding: 'M4 21V3 M5 4h13l-3 4 3 4H5',
    knowledge: 'M3 4h4v16H3z M10 4h4v16h-4z M16 6l4-1 3 14-4 1z',
    assessment: 'M12 2l8 3v6q0 7-8 11-8-4-8-11V5z M8 11l3 3 5-6',
    idp: 'M4 20v-5h5v-5h5V5h6 M16 5h4v4',
    rules: 'M3 6h18v15H3z M7 3v5 M17 3v5 M3 11h18 M8 15h3',
    '360': 'M3 10a9 9 0 0 1 16-4l2 3 M21 4v5h-5 M21 14a9 9 0 0 1-16 4l-2-3 M3 20v-5h5',
    reserve: 'M9 3h6v5H9z M12 8v5 M5 16v-3h14v3 M2 16h6v5H2z M16 16h6v5h-6z',
    scorm: 'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10',
    reports: 'M5 3h10l4 4v14H5z M14 3v5h5 M8 16v-3 M12 16v-5 M16 16v-2',
    people: 'M15 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M5 21v-3a7 7 0 0 1 14 0v3',
    units: 'M3 21V7l9-4v18 M12 9h8v12 M1 21h22 M6 10h2 M6 14h2 M15 13h2',
    inbox: 'M2 16l4-11h12l4 11v4H2z M2 16h6l2 2h4l2-2h6',
    audit: 'M3 11a9 9 0 1 1 2 7 M3 5v6h6 M12 7v5l3 2',
    news: 'M4 4h13v16H4z M17 8h3v10a2 2 0 0 1-4 0z M7 8h7 M7 12h7 M7 16h5',
    notifications: 'M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6 M10 20a2 2 0 0 0 4 0',
    reviews: 'M12 3l3 6 6 1-4.5 4.4 1 6.1L12 17.5 6.5 20.5l1-6.1L3 10l6-1z',
    questions: 'M4 4h16v12H8l-4 4z M9 9h6 M9 12h4',
    gamification: 'M8 4h8v4a4 4 0 0 1-8 0z M8 6H4v2a4 4 0 0 0 4 4 M16 6h4v2a4 4 0 0 1-4 4 M12 12v5 M8 21h8 M9 17h6v4H9z'
  };
  paths.tasks = paths.enrollments;
  paths.advanced = paths.director;
  return id => `<svg class="workspace-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${paths[id] || paths.overview}"/></svg>`;
})();
