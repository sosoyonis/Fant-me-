@echo off
rem Lance le simulateur dans Chrome (ou Edge) avec la VSync du navigateur coupee.
rem Profil separe et persistant : les reglages sont conserves entre deux parties.
set "PAGE=file:///%~dp0simulateur.html"
set "PAGE=%PAGE:\=/%"
for %%B in ("%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe") do if exist %%B (
  start "" %%B --user-data-dir="%LOCALAPPDATA%\BuildSim" --disable-gpu-vsync --disable-frame-rate-limit --no-first-run --start-fullscreen "--app=%PAGE%"
  exit /b
)
echo Chrome ou Edge introuvable. Ouvre simulateur.html dans ton navigateur.
pause
