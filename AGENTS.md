# Project Rules for AI Agents

Guidelines for AI agents working on this portfolio/blog site migration and development.

---

## Project Context

Portfolio and technical blog built with Astro 5, deployed to GitHub Pages.

Key documentation:

- **`docs/architecture/`** - Architecture Decision Records
- **`docs/architecture/architecture.md`** - Current architecture reference
- **`.agents/plugins/igorkonovalov.github.io/skills/`** - Specialized agent skills (synced in from the private LLM_Skills repo, not tracked here)

Review existing architecture decisions and feature specs before making significant changes.

---

## Specialized Agent Skills

Skills in `.agents/plugins/igorkonovalov.github.io/skills/` provide domain-specific guidance. They are not tracked in this
repository: they live in the private LLM_Skills repo and are synced in locally.

| Skill              | Purpose                                                 |
| ------------------ | ------------------------------------------------------- |
| `designer`         | UI design, styling, layout, visual components           |
| `business-analyst` | Feature discovery, requirements analysis, feature specs |
| `architect`        | Technical architecture, code health, evolution guidance |
| `dev`              | Code implementation, bug fixes, content migration       |

---

## Git Commit Rules

### Message Structure

```
Short summary (50 chars or less)

Detailed description wrapped at 72 characters.
Explain what changed and why.
```

### Summary Line

- **Max 50 characters**, imperative present tense, capitalized, no trailing period
- Use prefixes: `feat:`, `fix:`, `docs:`, `style:`, `refactor:`, `chore:`, `ci:`

### Best Practices

- One logical change per commit
- Small, frequent commits over large batches
- Test before committing
- Never commit: secrets, debug logs, build artifacts, commented-out code

---

## Dependency Management

- **Use exact versions** in `package.json` — no `^` or `~` prefixes (e.g., `"astro": "5.17.3"`, not `"^5.0.0"`)
- When adding dependencies, use `yarn add --exact` (or `yarn add --dev --exact` for devDependencies)
- Use **Yarn** as the package manager (not npm/pnpm)

---

## Code Quality Rules

### General

- Write clean, readable code; follow existing patterns
- Keep functions small and single-purpose
- Comment complex logic (explain why, not what)

### TypeScript

- Use TypeScript for all new code
- Prefer explicit types for public APIs; avoid `any`
- Use destructured imports
- Prefer absolute imports when project supports path aliases

### CSS / Styling

- Use CSS custom properties from the design system (`.agents/plugins/igorkonovalov.github.io/skills/designer/references/design-system.md`)
- Mobile-first media queries
- No magic numbers; use spacing/sizing tokens
- Breakpoints: 640px, 768px, 1024px, 1280px

### Components

- One component per file, max 300 lines
- Handle loading, error, and empty states
- Clean up side effects on unmount
- Semantic HTML, accessible (ARIA labels, keyboard navigation)

### Error Handling

- Never swallow errors silently
- Validate input at system boundaries
- Provide context in error messages

---

## Content Rules

### Blog Posts

Required frontmatter:

```yaml
title: 'Post Title'
date: 2024-01-15
description: 'Brief description for SEO'
tags: [javascript, generative-art]
```

Optional: `draft`, `demo` (related demo slug), `image` (featured image)

A post an agent drafts from research goes through the **write → critique → questions → fix** loop
(`.agents/plugins/igorkonovalov.github.io/skills/blog-writer/references/review-loop.md`): the point in one sentence first,
parallel EN/RU critics plus a cold reader with no context, then
questions to the author for anything only the author knows, then fixes to both versions.

### Post Length

**Range: 1,500–3,000 body words (English) / 1,300–2,700 (Russian)** for a long-form
post. Measure, do not estimate:

```
node scripts/check-post-length.mjs [en|ru]
```

**Why a ceiling.** Until 2026-12-07 this was a 3,500-word floor with no upper bound, and
posts drifted to a mean of about 4,000 words. The 12-04 post on agent verbosity ran 4,611
and a reader called it verbose itself: they lost the thread, the facts read as a pile, and
the conclusion was unclear. A floor only ever asks for more; the reader pays for every word.

**Over 3,000 needs a reason** the author agrees to, such as a diary covering many days.
"More examples of the same point" is not one: keep the two or three strongest and link the
rest. Under 1,500 is fine for a small subject; never pad.

**Russian** runs at 0.889 of identical English content (measured over seven 2026 pairs,
range 0.855–0.926), so its numbers are the English ones × 0.889, rounded.

The script counts **body prose only** (no frontmatter, code, Mermaid, tables, images,
imports), so it reads 10–15% below `wc -w`. It applies to posts from 2026 without a `demo:`
field; the ceiling only flags posts dated 2026-12-07 or later. **It warns, never fails:**
the author decides.

### Interactive Demos

- Lazy-loadable: no side effects at module level
- Self-contained: all logic within the component directory
- Responsive: adapts to container width
- Clean: cancels animations and listeners on unmount
- Accessible: includes descriptive text for screen readers

### Images

- Use optimized formats (WebP with fallback)
- Provide alt text for all images
- Use responsive image sizes where supported
- Lazy-load below the fold

---

## File Organization

### Naming Conventions

| Type       | Convention | Example                              |
| ---------- | ---------- | ------------------------------------ |
| Components | PascalCase | `Header.astro`, `BlogCard.tsx`       |
| Pages      | kebab-case | `about.astro`, `game-of-life.astro`  |
| Styles     | kebab-case | `global.css`, `blog-post.module.css` |
| Content    | kebab-case | `game-of-life.md`                    |
| Utilities  | camelCase  | `formatDate.ts`, `slugify.ts`        |

### Structure Principles

- Group by feature, not by file type
- Colocate related files (component, styles, tests)
- Shared code in `shared/` or `common/`
- Keep files under 300 lines

---

## Security Rules

- Never commit secrets or API keys
- Validate all external input
- Sanitize output to prevent XSS
- Keep dependencies updated

---

## Deployment

- **Target**: GitHub Pages (static files only)
- **Build**: GitHub Actions CI/CD
- **Branch**: source on `main`/`master`, deploy via Actions
- Verify `yarn build` succeeds before pushing
- Preserve or redirect existing URLs during migration

---

**Last Updated**: 2026-02-23
