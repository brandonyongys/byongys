# Components Reference

All components live in `src/components/`.

- `ErrorBoundary.jsx` — two-layer error boundary. Outer wraps the whole app (catches provider errors), inner wraps routes (catches render errors). Already wired in `App.jsx` — do not remove.
- `Footer.jsx` — site footer.
- `LatestPostList.jsx` — shows latest N posts. Limited by `PAGINATION.LATEST_POSTS_LIMIT` from `src/config/constants.js`. Used on Home page.
- `LoadingSpinner.jsx` — generic loading state component.
- `MermaidDiagram.jsx` — exports `MarkdownPre` and `MermaidDiagram`. `MarkdownPre` is the `pre` override for `ReactMarkdown`: routes `language-mermaid` code blocks to `MermaidDiagram`, otherwise renders a plain `pre`. `MermaidDiagram` takes a `source` prop; lazy-loads `mermaid` once, serializes renders, and falls back to the source `pre` plus a muted error line on failure. The `ref.innerHTML` exception lives here.
- `MissingPage.jsx` — renders "X not found" UI. Accepts `pageName` prop. Use when a slug lookup returns nothing.
- `Navbar.jsx` — site navigation. Add nav links here when adding new pages.
- `ProjectCard.jsx` — card for project listings. Uses `project.image` as a low-opacity background if present.
- `ScrollToTop.jsx` — scrolls to top on route change. Already wired in `App.jsx`.
- `SearchResults.jsx` — renders search result items. Used by `SearchPage`.
