@echo off

echo Installing...

mkdir C:\SIEM-Agent 2>nul

copy /Y "%~dp0agent.exe" "C:\SIEM-Agent\"
copy /Y "%~dp0config.json" "C:\SIEM-Agent\"

dir C:\SIEM-Agent

schtasks /create ^
/tn "SIEM Agent" ^
/tr "C:\SIEM-Agent\agent.exe" ^
/sc onstart ^
/ru SYSTEM ^
/f

pause