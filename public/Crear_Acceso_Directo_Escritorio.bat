@echo off
chcp 65001 >nul
title Crear Acceso Directo - DOM El Tabo
echo ====================================================================
echo   CREANDO ACCESO DIRECTO EN EL ESCRITORIO
echo   DOM Digitalizador - I. Municipalidad de El Tabo
echo ====================================================================
echo.

set SCRIPT_DIR=%~dp0
set TARGET_PY=%SCRIPT_DIR%dom_digitalizador.py
set ICON_PATH=%SCRIPT_DIR%escudo_el_tabo.ico

powershell -Command "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut([Environment]::GetFolderPath('Desktop') + '\DOM Digitalizador.lnk'); $s.TargetPath = 'pythonw.exe'; $s.Arguments = '\"%TARGET_PY%\"'; $s.WorkingDirectory = '%SCRIPT_DIR%'; $s.IconLocation = '%ICON_PATH%'; $s.Description = 'DOM Digitalizador - I. Municipalidad de El Tabo'; $s.Save()"

echo.
echo ====================================================================
echo  ¡Acceso directo creado en tu Escritorio con el Escudo de El Tabo!
echo ====================================================================
echo.
timeout /t 3 >nul
