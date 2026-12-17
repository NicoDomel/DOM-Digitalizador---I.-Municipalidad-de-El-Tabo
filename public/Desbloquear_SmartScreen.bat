@echo off
chcp 65001 >nul
title Desbloquear SmartScreen - DOM El Tabo
echo ====================================================================
echo   DESBLOQUEADOR DE ARCHIVOS WINDOWS SMARTSCREEN
echo   I. Municipalidad de El Tabo
echo ====================================================================
echo.
echo Eliminando la marca "Zone.Identifier" (Mark of the Web) de todos
echo los archivos en esta carpeta para que Windows no muestre advertencias...
echo.

powershell -Command "Get-ChildItem -Recurse | Unblock-File -ErrorAction SilentlyContinue"

echo.
echo ====================================================================
echo  ¡Listo! Todos los archivos han sido desbloqueados con exito.
echo  Ya puedes abrir la aplicacion sin el mensaje de SmartScreen.
echo ====================================================================
echo.
timeout /t 3 >nul
