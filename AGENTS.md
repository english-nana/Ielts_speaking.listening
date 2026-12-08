# PROJECT RULES

Keep this project clean, simple, organized, scalable, and easy for both a beginner and an AI coding assistant to understand and maintain.

## 1. Project Structure
- Organize files by their purpose and responsibility.
- Pages and screens go in `pages/`.
- Reusable UI elements go in `components/`.
- Feature-specific code goes in `features/` when needed.
- Stylesheets go in `styles/`.
- Static content, question banks, and structured datasets go in `data/`.
- API calls, database operations, saving, and loading go in `services/`.
- Reusable helper functions go in `utils/`.
- Configuration files go in `config/`, unless the framework requires another location.
- Images, audio, videos, fonts, and other media go in `assets/`, organized into appropriate subfolders.
- Documentation and reference materials go in `docs/`.
- Tests go in `tests/` or follow the project's existing testing conventions.
- Keep backend code separate from frontend code.
- Follow framework-specific directory conventions when required.
- Only create folders that are actually needed.

## 2. File Size and Responsibility
- Follow the single responsibility principle: one clear purpose per file.
- Aim to keep manually written source files under 200 lines.
- Avoid source files exceeding 300 lines. Split large files into smaller, meaningful modules when practical.
- Large datasets, generated files, and necessary framework-specific files may be exceptions.
- Keep functions short, focused, and easy to understand.
- Do not split files unnecessarily just to meet a line limit.
- Avoid large files that contain unrelated functionality.

## 3. Naming Conventions
- Use clear, descriptive, and consistent file, folder, variable, and function names.
- Follow the project's existing naming conventions.
- For plain HTML, CSS, and JavaScript projects, prefer lowercase kebab-case for files and folders.
- Avoid vague names such as `new.js`, `temp.js`, `final2.js`, or `misc.js`.
- File names should make their purpose obvious without opening them.

## 4. Code Reuse and Simplicity
- Before creating anything new, check whether similar code, components, styles, functions, or features already exist.
- Reuse and improve existing code instead of duplicating it.
- Maintain a single source of truth for shared data, settings, and business logic.
- Prefer simple, readable solutions over clever or unnecessarily complex ones.
- Do not introduce new frameworks, libraries, or dependencies unless they provide a clear benefit.
- Avoid overengineering and premature abstraction.

## 5. Safe Editing and Refactoring
- Read and understand the relevant existing code before making changes.
- Identify affected files, dependencies, and potential side effects.
- Make the smallest necessary changes to complete the requested task.
- Do not rewrite an entire file or feature when a targeted edit is sufficient.
- Preserve existing functionality, data, user interfaces, and workflows unless changes are explicitly requested.
- Do not modify unrelated code.
- Do not delete files or remove working features without verifying that they are no longer needed.
- When moving or renaming files, update all imports, links, routes, and asset references.
- Refactor large sections incrementally and verify functionality after each major step.
- Ask for approval before making destructive changes, major architectural changes, or irreversible database changes.

## 6. Frontend and UI Consistency
- Reuse existing UI components and design patterns.
- Keep colors, typography, spacing, buttons, and other visual elements consistent.
- Use shared styles and CSS variables for recurring design values.
- Keep HTML, CSS, and JavaScript separate when practical.
- Avoid unnecessary inline styles and inline JavaScript.
- Make interfaces responsive, accessible, and mobile-friendly.
- Handle loading, empty, success, and error states where appropriate.

## 7. Backend, Database, and Security
- Keep database queries and API operations separate from UI logic.
- Never hardcode private API keys, passwords, access tokens, or secrets in frontend code.
- Store private credentials in secure environment variables or server-side secret storage.
- Never expose Supabase service role keys or private AI API keys to the browser.
- Use proper authentication, authorization, and database access policies.
- Validate user input and handle API and database errors safely.
- Keep database schema changes in versioned migration files when applicable.
- Never delete or overwrite existing user data without explicit permission.

## 8. Testing and Verification
- Verify that changes work before considering a task complete.
- Test the modified feature and any existing features that may be affected.
- Check for broken imports, links, asset paths, console errors, and failed API requests.
- Test important user workflows on desktop and mobile when possible.
- Do not claim that something has been tested if it has not actually been tested.
- Clearly report any remaining errors, limitations, or unverified behavior.

## 9. Documentation and AI Context
- Maintain a concise and up-to-date `README.md` explaining the project, technology stack, setup instructions, and how to run it.
- Maintain a `docs/PROJECT_MAP.md` describing the folder structure, major modules, important files, and their responsibilities.
- Document important architectural decisions, dependencies, and data flows when necessary.
- Update documentation whenever the project structure or major functionality changes.
- Write comments that explain why something is done, rather than repeating what the code already says.
- Keep documentation concise, accurate, and useful for future coding sessions.

## 10. AI Coding Workflow
Before making changes:
1. Read the project rules and relevant documentation.
2. Inspect the relevant files and existing implementations.
3. Identify reusable code and potential conflicts.
4. Prepare a brief implementation plan for complex tasks.

While making changes:
1. Follow the existing project structure.
2. Make focused, incremental changes.
3. Avoid unnecessary files, dependencies, and duplicate code.
4. Preserve existing functionality.

After making changes:
1. Verify the implementation.
2. Update affected documentation.
3. Summarize what was changed and why.
4. List important files created, modified, moved, or deleted.
5. Report any remaining issues or limitations.

## 11. Permanent Project Rules
Save these rules in the project's persistent AI instructions file, such as `AGENTS.md` or the coding tool's designated rules file.
Read and follow these rules at the beginning of every coding session.
These rules apply to all future development, bug fixes, new features, and refactoring tasks.
Do not silently ignore or modify these rules. If a task requires an exception, explain the reason.
Always prioritize simplicity, readability, maintainability, security, and existing functionality over unnecessary complexity.
