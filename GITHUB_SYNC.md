# Updating the portfolio on GitHub

Repository: https://github.com/Midewhiz/kesi-creates

This is the job-application duplicate in `kesi2`. The original portfolio remains
in the sibling `kesi` folder and uses a different repository.

Open a terminal in this website folder. To publish your latest changes:

```powershell
git status
git add .
git commit -m "Update portfolio"
git push
```

Git sends the changed files. The website images and compressed videos live in
`asset/` and are included with the project.

If you also edit files on GitHub or another computer, run `git pull` before
starting your next local changes.

You can also ask Codex to commit and push the latest website changes for you.
Saving a file locally does not push it automatically.
