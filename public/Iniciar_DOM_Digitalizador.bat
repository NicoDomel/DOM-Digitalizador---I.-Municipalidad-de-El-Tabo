@echo off
chcp 65001 >nul
title DOM Digitalizador - I. Municipalidad de El Tabo
echo ====================================================================
echo  Iniciando DOM Digitalizador - I. Municipalidad de El Tabo
echo ====================================================================
echo.

where pythonw >nul 2>&1
if %errorlevel% equ 0 (
    start "" pythonw dom_digitalizador.py
    exit /b
)

where python >nul 2>&1
if %errorlevel% equ 0 (
    python dom_digitalizador.py
    if %errorlevel% neq 0 (
        echo.
        echo Hubo un problema al ejecutar el programa.
        pause
    )
    exit /b
)

echo [!] No se encontro Python en este computador.
echo Puede usar la version Web / PWA que no requiere instalar nada
echo o instalar Python desde https://www.python.org/
echo.
pause
