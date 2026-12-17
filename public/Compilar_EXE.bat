@echo off
chcp 65001 >nul
title Compilador DOM Digitalizador EXE - I. Municipalidad de El Tabo
echo ====================================================================
echo   CREADOR DE EJECUTABLE .EXE - DOM DIGITALIZADOR
echo   I. Municipalidad de El Tabo
echo ====================================================================
echo.

where python >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] No se encontro Python en este equipo.
    echo Instala Python desde https://www.python.org/ marcando "Add to PATH".
    pause
    exit /b 1
)

echo [1/3] Verificando e instalando dependencias necesarias (customtkinter, pyinstaller, pillow)...
pip install customtkinter pillow pyinstaller --quiet

echo [2/3] Generando DOM_Digitalizador.exe con el icono oficial...
pyinstaller --noconfirm --onedir --windowed --icon "escudo_el_tabo.ico" --name "DOM_Digitalizador" dom_digitalizador.py

if %errorlevel% neq 0 (
    echo.
    echo [!] Hubo un error al compilar con PyInstaller.
    pause
    exit /b 1
)

echo.
echo [3/3] Desbloqueando ejecutable para evitar alerta de SmartScreen...
powershell -Command "Unblock-File -Path 'dist\DOM_Digitalizador\DOM_Digitalizador.exe'" >nul 2>&1

echo.
echo ====================================================================
echo  ¡COMPILACION EXITOSA!
echo  Tu ejecutable esta listo en la carpeta:
echo  dist\DOM_Digitalizador\DOM_Digitalizador.exe
echo ====================================================================
echo.
pause
