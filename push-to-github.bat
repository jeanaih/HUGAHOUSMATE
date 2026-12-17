@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ============================================
echo   Hug a Housemate - Push to GitHub
echo ============================================
echo.

git add -A

git diff --cached --quiet
if %errorlevel%==0 (
    echo Walang bagong changes. Lahat ay na-push na.
) else (
    for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd_HH-mm"') do set TS=%%i
    git commit -m "Update %TS%"
    git push
    echo.
    echo Na-push na sa GitHub!
)

echo.
pause
