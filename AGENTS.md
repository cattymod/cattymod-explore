# Project conventions
- Keep the pinned Padlet migration guide as a separate frontend card, not a database project, so it never enters project counts, embeds or collections.
- Store avatars under `avatars/<user-id>/<unique-id>.<extension>` and notify mounted profile consumers after saving so account pictures refresh immediately.
- Keep public comments and community posts separate from members-only chat with database-enforced access, so signed-out visitors cannot read chat.
- Store shared JavaScript as inert text; never execute community-supplied code in the app, to protect accounts.
- Validate project archives with JSZip on both initial selection and upload/replacement; filenames and MIME types are not archive validity checks.
- Read public follower totals through the counts-only function, not raw follow rows, to keep individual relationships private.
- Save project hearts through `toggle_project_like`, never direct like-table writes or separate counter updates, so access checks and counts stay consistent.
- Scope collection membership reads to visible parent collections and projects, so all listings inherit their access rules.