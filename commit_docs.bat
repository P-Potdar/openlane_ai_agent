@echo off
REM Git commit script for documentation files

cd /d "C:\Users\Harshal Advane\openlane_ai_agent"

REM Initialize git if needed
git status >nul 2>&1
if errorlevel 1 (
    echo Git not found or repository not initialized
    exit /b 1
)

REM Check if there are changes
git status --short | findstr . >nul
if errorlevel 1 (
    echo No changes to commit
    exit /b 0
)

REM Add documentation files
git add docs/README.md docs/READTHEDOCS.md docs/OPENWIKI.md docs/WIKI_SIDEBAR.md README.md

REM Commit changes
git commit -m "docs: Add documentation landing page, ReadTheDocs page, OpenWiki page, and wiki sidebar template

- Add docs/README.md with documentation site landing page
- Add docs/READTHEDOCS.md for ReadTheDocs publishing
- Add docs/OPENWIKI.md for GitHub wiki knowledge base
- Add docs/WIKI_SIDEBAR.md for wiki navigation template
- Update README.md with documentation links and colorful badges"

REM Display status
git log -1 --oneline
echo.
echo Documentation files committed successfully!
