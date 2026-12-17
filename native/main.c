#include <windows.h>
#include <shellapi.h>
#include <shlobj.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct ResourceFile {
    int id;
    const char* filename;
};

static struct ResourceFile embedded_files[] = {
    {100, "DOM_Digitalizador_Paquete_Oficina.zip"},
    {101, "dom_digitalizador.py"},
    {102, "Iniciar_DOM_Digitalizador.bat"},
    {103, "Iniciar_DOM_Digitalizador.vbs"},
    {104, "escudo_el_tabo.png"},
    {105, "escudo_el_tabo.ico"},
    {106, "Desbloquear_SmartScreen.bat"},
    {107, "Crear_Acceso_Directo_Escritorio.bat"},
    {108, "LEEME_OFICINA.txt"}
};

static int write_resource_to_disk(HINSTANCE hInst, int resId, const char* outPath) {
    HRSRC hRes = FindResourceA(hInst, MAKEINTRESOURCEA(resId), (LPCSTR)RT_RCDATA);
    if (!hRes) return 0;

    HGLOBAL hData = LoadResource(hInst, hRes);
    if (!hData) return 0;

    DWORD size = SizeofResource(hInst, hRes);
    void* pData = LockResource(hData);
    if (!pData || size == 0) return 0;

    FILE* f = fopen(outPath, "wb");
    if (!f) return 0;

    fwrite(pData, 1, size, f);
    fclose(f);
    return 1;
}

static int is_python_available() {
    // Check if python or pythonw is in PATH or registry
    char buf[MAX_PATH];
    DWORD res = SearchPathA(NULL, "pythonw.exe", NULL, MAX_PATH, buf, NULL);
    if (res > 0) return 1;
    res = SearchPathA(NULL, "python.exe", NULL, MAX_PATH, buf, NULL);
    if (res > 0) return 1;
    return 0;
}

int WINAPI WinMain(HINSTANCE hInstance, HINSTANCE hPrevInstance, LPSTR lpCmdLine, int nCmdShow) {
    char exePath[MAX_PATH] = {0};
    char workDir[MAX_PATH] = {0};
    GetModuleFileNameA(NULL, exePath, MAX_PATH);

    // Prefer creating a folder DOM_Digitalizador_App in the same directory as the EXE
    char* lastSlash = strrchr(exePath, '\\');
    int useLocalDir = 0;

    if (lastSlash) {
        *lastSlash = '\0';
        snprintf(workDir, sizeof(workDir), "%s\\DOM_Digitalizador_App", exePath);
        if (CreateDirectoryA(workDir, NULL) || GetLastError() == ERROR_ALREADY_EXISTS) {
            useLocalDir = 1;
        }
    }

    if (!useLocalDir) {
        // Fallback to %LOCALAPPDATA%\DOM_Digitalizador
        char localAppData[MAX_PATH] = {0};
        if (GetEnvironmentVariableA("LOCALAPPDATA", localAppData, MAX_PATH) > 0) {
            snprintf(workDir, sizeof(workDir), "%s\\DOM_Digitalizador", localAppData);
            CreateDirectoryA(workDir, NULL);
        } else {
            // Last resort: %TEMP%\DOM_Digitalizador
            char tempDir[MAX_PATH] = {0};
            GetTempPathA(MAX_PATH, tempDir);
            snprintf(workDir, sizeof(workDir), "%sDOM_Digitalizador", tempDir);
            CreateDirectoryA(workDir, NULL);
        }
    }

    // Extract all embedded files
    int numFiles = sizeof(embedded_files) / sizeof(embedded_files[0]);
    for (int i = 0; i < numFiles; i++) {
        char targetPath[MAX_PATH];
        snprintf(targetPath, sizeof(targetPath), "%s\\%s", workDir, embedded_files[i].filename);
        write_resource_to_disk(hInstance, embedded_files[i].id, targetPath);
    }

    // Check if Python is installed
    int hasPython = is_python_available();

    // Launch Iniciar_DOM_Digitalizador.bat
    char batPath[MAX_PATH];
    snprintf(batPath, sizeof(batPath), "%s\\Iniciar_DOM_Digitalizador.bat", workDir);

    HINSTANCE hExec = ShellExecuteA(NULL, "open", batPath, NULL, workDir, SW_SHOW);

    if ((INT_PTR)hExec <= 32 && !hasPython) {
        // If execution failed because Python is not found, inform the user with friendly municipal dialog
        char msg[1024];
        snprintf(msg, sizeof(msg),
            "DOM DIGITALIZADOR - I. MUNICIPALIDAD DE EL TABO\n\n"
            "Todos los archivos de la aplicacion se extrajeron con exito en:\n%s\n\n"
            "Aviso: Para abrir la version local se requiere tener Python instalado en este computador.\n\n"
            "- Para usar el programa de inmediato sin instalar nada, puedes abrir la version Web Oficial.\n"
            "- O puedes instalar Python gratis desde www.python.org marcando 'Add to PATH'.\n\n"
            "Deseas abrir la carpeta con los archivos extraidos?", workDir);

        int choice = MessageBoxA(NULL, msg, "DOM Digitalizador - Archivos Extraidos", MB_ICONINFORMATION | MB_YESNO);
        if (choice == IDYES) {
            ShellExecuteA(NULL, "explore", workDir, NULL, NULL, SW_SHOW);
        }
    }

    return 0;
}
