# Faculty Curriculum Management System

A static faculty portal (HTML, CSS, vanilla JavaScript, local JSON). No build, no installs. All names, codes and materials are **fictional demo data**.

## Run locally
Browsers block JSON loading from `file://`. Serve the folder over HTTP:
- VS Code: install **Live Server**, right-click `index.html`, choose *Open with Live Server*; or
- Terminal: `python3 -m http.server 8000` in this folder, then open http://localhost:8000

## Structure
```
index.html subjects.html subject.html archive.html profile.html
css/style.css   js/config.js (your details)   js/app.js (logic, do not edit)
assets/faculty-photo.jpg  assets/college-logo.png   (placeholders)
materials/academic-index.json
materials/<year>/<branch>/<semester>/<subject-folder>/
    subject.json  materials.json  syllabus/ modules/module-01.. assignments/ lab-materials/
    sample-programs/ question-papers/{internal-examinations,previous-university-papers}/ references/ additional-resources/
```

## Personalise
Edit `js/config.js` (name, bio, colours, current academic year, links). Empty values hide that section.
Replace `assets/faculty-photo.jpg` and `assets/college-logo.png` with your own files (same names), or change the paths in `config.js`. Use the official college logo only with permission.

## Add a subject (also covers a new year, branch or semester)
1. Create `materials/<year>/<BRANCH>/<SEM>/<subject-name-with-hyphens>/` with the folders above. A new year, branch or semester is just a new folder level.
2. Copy `subject.json` from the sample and edit it. Add one `{ "id": "module-06", "name": "..." }` entry per module, and create the matching `modules/module-06/` folder.
3. Create `materials.json` (start with `{ "materials": [] }`).
4. Register the subject in `materials/academic-index.json` with a **unique** `id`, e.g. `2026-2027-ece-s3-python`, and its `path`.
Filters and archive years appear automatically. Years earlier than `currentAcademicYear` go to the archive.

## Add, rename or remove a material
Put the file in the subject folder, then add an entry to that subject's `materials.json`:
```
{ "title": "Module 3 Notes", "category": "modules", "module": "module-03", "type": "Lecture Notes",
  "file": "modules/module-03/notes.pdf", "description": "Short summary" }
```
Use `"category"` values like `assignments`, `lab-materials`, `sample-programs`, `question-papers`, `references`, `additional-resources`, `syllabus`. Paths are relative to the subject folder; `..` and absolute paths are rejected. Renaming or deleting a file means updating or removing its entry. Previews work for PDF, images, TXT, MD, code, SQL and CSV; other types download.

## Troubleshooting
- Blank page or "Could not load": you opened the file directly; use a server.
- Subject missing: check the `id` is unique and `path` ends with `/`.
- Material missing: check the `file` path and spelling (case-sensitive on servers).
- Publish only materials you are authorised to share: no confidential exam papers, answer keys or student data.
