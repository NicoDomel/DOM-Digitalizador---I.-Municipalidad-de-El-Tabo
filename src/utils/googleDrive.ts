import { BitacoraRecord } from '../types';

export interface DriveItem {
  id: string;
  name: string;
  mimeType: string;
  webViewLink?: string;
  parents?: string[];
}

export interface SharedDriveItem {
  id: string;
  name: string;
}

/**
 * Escapes single quotes for Google Drive search queries.
 */
function escapeQuery(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

/**
 * Lists Shared Drives accessible by the user.
 */
export async function listSharedDrives(accessToken: string): Promise<SharedDriveItem[]> {
  try {
    const res = await fetch(
      'https://www.googleapis.com/drive/v3/drives?pageSize=100',
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    if (!res.ok) {
      const err = await res.text();
      console.warn('Error al listar unidades compartidas:', err);
      return [];
    }
    const data = await res.json();
    return (data.drives || []).map((d: any) => ({
      id: d.id,
      name: d.name,
    }));
  } catch (err) {
    console.error('Error listSharedDrives:', err);
    return [];
  }
}

/**
 * Lists folders inside a parent folder or Shared Drive.
 */
export async function listFolders(
  accessToken: string,
  parentId: string = 'root',
  driveId?: string
): Promise<DriveItem[]> {
  const queryParts = [
    `mimeType = 'application/vnd.google-apps.folder'`,
    `trashed = false`,
  ];

  if (parentId) {
    queryParts.push(`'${escapeQuery(parentId)}' in parents`);
  }

  const query = queryParts.join(' and ');
  const url = new URL('https://www.googleapis.com/drive/v3/files');
  url.searchParams.set('q', query);
  url.searchParams.set('fields', 'files(id, name, mimeType, webViewLink, parents)');
  url.searchParams.set('orderBy', 'name');
  url.searchParams.set('pageSize', '100');
  url.searchParams.set('supportsAllDrives', 'true');
  url.searchParams.set('includeItemsFromAllDrives', 'true');

  if (driveId) {
    url.searchParams.set('corpora', 'drive');
    url.searchParams.set('driveId', driveId);
  } else {
    url.searchParams.set('corpora', 'allDrives');
  }

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Error al listar carpetas en Google Drive: ${errText}`);
  }

  const data = await res.json();
  return data.files || [];
}

/**
 * Finds an existing folder by name or creates it if it doesn't exist.
 */
export async function getOrCreateFolder(
  accessToken: string,
  folderName: string,
  parentId: string,
  driveId?: string
): Promise<{ id: string; name: string; webViewLink?: string }> {
  const query = `name = '${escapeQuery(folderName)}' and '${escapeQuery(
    parentId
  )}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;

  const searchUrl = new URL('https://www.googleapis.com/drive/v3/files');
  searchUrl.searchParams.set('q', query);
  searchUrl.searchParams.set('fields', 'files(id, name, webViewLink)');
  searchUrl.searchParams.set('supportsAllDrives', 'true');
  searchUrl.searchParams.set('includeItemsFromAllDrives', 'true');
  if (driveId) {
    searchUrl.searchParams.set('corpora', 'drive');
    searchUrl.searchParams.set('driveId', driveId);
  } else {
    searchUrl.searchParams.set('corpora', 'allDrives');
  }

  const searchRes = await fetch(searchUrl.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (searchRes.ok) {
    const searchData = await searchRes.json();
    if (searchData.files && searchData.files.length > 0) {
      return searchData.files[0];
    }
  }

  // Create folder
  const createUrl = 'https://www.googleapis.com/drive/v3/files?supportsAllDrives=true';
  const createRes = await fetch(createUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentId],
    }),
  });

  if (!createRes.ok) {
    const err = await createRes.text();
    throw new Error(`No se pudo crear la carpeta '${folderName}' en Google Drive: ${err}`);
  }

  const createdData = await createRes.json();
  return createdData;
}

/**
 * Ensures the full DOM folder structure in Drive:
 * <rootFolder> / 1_ROL / <ROL> / <CATEGORIA> / <TRAMITE> /
 */
export async function ensureDOMDriveHierarchy(
  accessToken: string,
  rootFolderId: string,
  rol: string,
  categoria: string,
  tramite: string,
  driveId?: string
): Promise<{
  tramiteFolderId: string;
  tramiteFolderName: string;
  webViewLink?: string;
  fullPathString: string;
}> {
  // Level 1: 1_ROL
  const folder1Rol = await getOrCreateFolder(accessToken, '1_ROL', rootFolderId, driveId);

  // Level 2: <ROL>
  const folderRol = await getOrCreateFolder(accessToken, rol, folder1Rol.id, driveId);

  // Level 3: <CATEGORIA>
  const folderCat = await getOrCreateFolder(accessToken, categoria, folderRol.id, driveId);

  // Level 4: <TRAMITE>
  const folderTra = await getOrCreateFolder(accessToken, tramite, folderCat.id, driveId);

  return {
    tramiteFolderId: folderTra.id,
    tramiteFolderName: folderTra.name,
    webViewLink: folderTra.webViewLink,
    fullPathString: `1_ROL / ${rol} / ${categoria} / ${tramite}`,
  };
}

/**
 * Uploads a unified PDF file to the destination folder in Google Drive.
 */
export async function uploadPdfToDrive(
  accessToken: string,
  targetFolderId: string,
  fileName: string,
  pdfBytes: Uint8Array
): Promise<{ id: string; name: string; webViewLink: string }> {
  const boundary = '-------314159265358979323846';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const metadata = {
    name: fileName,
    parents: [targetFolderId],
    mimeType: 'application/pdf',
  };

  const metadataPart = `${delimiter}Content-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(
    metadata
  )}`;
  const mediaHeader = `${delimiter}Content-Type: application/pdf\r\nContent-Transfer-Encoding: base64\r\n\r\n`;

  // Convert Uint8Array to base64
  let binary = '';
  const len = pdfBytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(pdfBytes[i]);
  }
  const base64Data = btoa(binary);

  const multipartRequestBody =
    metadataPart + mediaHeader + base64Data + closeDelimiter;

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id,name,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartRequestBody,
    }
  );

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Error al subir el archivo PDF a Google Drive: ${err}`);
  }

  const fileData = await res.json();
  return {
    id: fileData.id,
    name: fileData.name,
    webViewLink: fileData.webViewLink || `https://drive.google.com/file/d/${fileData.id}/view`,
  };
}

/**
 * Creates or appends to MAESTRO_DIGITALIZACION_DOM Google Sheet in the root folder.
 */
export async function appendToMasterSheet(
  accessToken: string,
  rootFolderId: string,
  record: BitacoraRecord,
  pdfDriveUrl?: string,
  driveId?: string
): Promise<{ sheetId: string; sheetUrl: string }> {
  const spreadsheetName = 'MAESTRO_DIGITALIZACION_DOM';
  
  // 1. Check if spreadsheet already exists in root folder
  const query = `name = '${escapeQuery(spreadsheetName)}' and '${escapeQuery(
    rootFolderId
  )}' in parents and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false`;

  const searchUrl = new URL('https://www.googleapis.com/drive/v3/files');
  searchUrl.searchParams.set('q', query);
  searchUrl.searchParams.set('fields', 'files(id, name, webViewLink)');
  searchUrl.searchParams.set('supportsAllDrives', 'true');
  searchUrl.searchParams.set('includeItemsFromAllDrives', 'true');
  if (driveId) {
    searchUrl.searchParams.set('corpora', 'drive');
    searchUrl.searchParams.set('driveId', driveId);
  } else {
    searchUrl.searchParams.set('corpora', 'allDrives');
  }

  let spreadsheetId: string | null = null;
  let webViewLink: string = '';

  const searchRes = await fetch(searchUrl.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (searchRes.ok) {
    const sData = await searchRes.json();
    if (sData.files && sData.files.length > 0) {
      spreadsheetId = sData.files[0].id;
      webViewLink = sData.files[0].webViewLink;
    }
  }

  // 2. If it does not exist, create new Google Spreadsheet in that folder
  if (!spreadsheetId) {
    // Create empty spreadsheet via Sheets API
    const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        properties: {
          title: spreadsheetName,
        },
        sheets: [
          {
            properties: {
              title: 'BITACORA_DOM',
              gridProperties: {
                frozenRowCount: 1,
              },
            },
          },
        ],
      }),
    });

    if (!createRes.ok) {
      const err = await createRes.text();
      throw new Error(`Error creando planilla Google Sheets: ${err}`);
    }

    const createdSheet = await createRes.json();
    spreadsheetId = createdSheet.spreadsheetId;
    webViewLink = createdSheet.spreadsheetUrl;

    // Move created sheet into the rootFolderId
    await fetch(
      `https://www.googleapis.com/drive/v3/files/${spreadsheetId}?addParents=${rootFolderId}&supportsAllDrives=true`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    // Add Headers
    const headers = [
      [
        'FECHA Y HORA',
        'USUARIO DIGITALIZADOR',
        'TIPO',
        'ROL',
        'DIRECCIÓN O LOCALIDAD',
        'N° EXPEDIENTE',
        'AÑO EXPEDIENTE',
        'CATEGORÍA',
        'TRÁMITE ESPECÍFICO',
        'NOMBRE ARCHIVO FINAL',
        'ENLACE EXPEDIENTE GOOGLE DRIVE',
      ],
    ];

    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/BITACORA_DOM!A1:K1?valueInputOption=USER_ENTERED`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          values: headers,
        }),
      }
    );
  }

  // 3. Append the new record row
  const row = [
    record.fechaHora,
    record.usuarioPc,
    record.tipoRol,
    record.rol,
    record.direccionLocalidad,
    record.numExpediente,
    record.anoExp,
    record.categoria,
    record.tramite,
    record.nombreArchivoFinal,
    pdfDriveUrl || '',
  ];

  const appendRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/BITACORA_DOM!A:K:append?valueInputOption=USER_ENTERED`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: [row],
      }),
    }
  );

  if (!appendRes.ok) {
    const err = await appendRes.text();
    console.warn('Error al anexar fila a Google Sheets:', err);
  }

  if (!spreadsheetId) {
    throw new Error('No se pudo inicializar la planilla MAESTRO_DIGITALIZACION_DOM en Google Drive.');
  }

  return {
    sheetId: spreadsheetId,
    sheetUrl: webViewLink || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
  };
}

/**
 * Reads all digitalization records from MAESTRO_DIGITALIZACION_DOM (Sheet or .xlsx)
 * in the selected Google Drive folder and attaches direct links to the scanned files.
 */
export async function fetchMasterSheetRecords(
  accessToken: string,
  rootFolderId: string,
  driveId?: string
): Promise<BitacoraRecord[]> {
  const records: BitacoraRecord[] = [];

  try {
    // 1. Search for MAESTRO_DIGITALIZACION_DOM file (either Google Sheet or Excel .xlsx)
    const query = `name contains 'MAESTRO_DIGITALIZACION_DOM' and '${escapeQuery(
      rootFolderId
    )}' in parents and trashed = false`;

    const searchUrl = new URL('https://www.googleapis.com/drive/v3/files');
    searchUrl.searchParams.set('q', query);
    searchUrl.searchParams.set('fields', 'files(id, name, mimeType, webViewLink)');
    searchUrl.searchParams.set('supportsAllDrives', 'true');
    searchUrl.searchParams.set('includeItemsFromAllDrives', 'true');
    if (driveId) {
      searchUrl.searchParams.set('corpora', 'drive');
      searchUrl.searchParams.set('driveId', driveId);
    } else {
      searchUrl.searchParams.set('corpora', 'allDrives');
    }

    const searchRes = await fetch(searchUrl.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!searchRes.ok) {
      console.warn('Error buscando MAESTRO_DIGITALIZACION_DOM:', await searchRes.text());
      return [];
    }

    const searchData = await searchRes.json();
    const files = searchData.files || [];

    // Prioritize Google Spreadsheet first, then .xlsx file
    const gSheetFile = files.find(
      (f: any) => f.mimeType === 'application/vnd.google-apps.spreadsheet'
    );
    const xlsxFile = files.find(
      (f: any) => f.mimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || f.name.endsWith('.xlsx')
    );

    if (gSheetFile) {
      // 2. Read from Google Sheet
      const metaRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${gSheetFile.id}?fields=sheets.properties.title`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      let sheetName = 'BITACORA_DOM';
      if (metaRes.ok) {
        const metaData = await metaRes.json();
        const sheetList = metaData.sheets || [];
        const found = sheetList.find(
          (s: any) => s.properties?.title?.toLowerCase().includes('bitacora')
        );
        sheetName = found ? found.properties.title : (sheetList[0]?.properties?.title || 'BITACORA_DOM');
      }

      const valRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${gSheetFile.id}/values/${encodeURIComponent(
          sheetName
        )}!A2:K2000`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      if (valRes.ok) {
        const valData = await valRes.json();
        const rows: any[][] = valData.values || [];

        rows.forEach((row, idx) => {
          if (!row || row.length === 0 || !row[0]) return;
          records.push({
            id: `gsheet-rec-${idx}`,
            fechaHora: String(row[0] || ''),
            usuarioPc: String(row[1] || ''),
            tipoRol: String(row[2] || 'ROL'),
            rol: String(row[3] || ''),
            direccionLocalidad: String(row[4] || ''),
            numExpediente: String(row[5] || ''),
            anoExp: String(row[6] || ''),
            categoria: String(row[7] || ''),
            tramite: String(row[8] || ''),
            nombreArchivoFinal: String(row[9] || ''),
            driveLink: String(row[10] || ''),
          });
        });
      }
    } else if (xlsxFile) {
      // 3. Read from binary .xlsx file
      const downloadRes = await fetch(
        `https://www.googleapis.com/drive/v3/files/${xlsxFile.id}?alt=media&supportsAllDrives=true`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      if (downloadRes.ok) {
        const buffer = await downloadRes.arrayBuffer();
        const XLSX = await import('xlsx');
        const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });
        const sheetTarget = workbook.SheetNames.find(s => s.toLowerCase().includes('bitacora')) || workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetTarget];

        if (sheet) {
          const rawRows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1 });
          // Skip header row if index 0
          const dataRows = rawRows.slice(1);
          dataRows.forEach((row, idx) => {
            if (!row || row.length === 0 || !row[0]) return;
            records.push({
              id: `xlsx-rec-${idx}`,
              fechaHora: String(row[0] || ''),
              usuarioPc: String(row[1] || ''),
              tipoRol: String(row[2] || 'ROL'),
              rol: String(row[3] || ''),
              direccionLocalidad: String(row[4] || ''),
              numExpediente: String(row[5] || ''),
              anoExp: String(row[6] || ''),
              categoria: String(row[7] || ''),
              tramite: String(row[8] || ''),
              nombreArchivoFinal: String(row[9] || ''),
              driveLink: String(row[10] || ''),
            });
          });
        }
      }
    }

    // 4. Also scan Drive for PDF files in the workspace to ensure every record has a live working link to the scanned file
    const pdfSearchUrl = new URL('https://www.googleapis.com/drive/v3/files');
    pdfSearchUrl.searchParams.set(
      'q',
      `mimeType = 'application/pdf' and trashed = false`
    );
    pdfSearchUrl.searchParams.set('fields', 'files(id, name, webViewLink)');
    pdfSearchUrl.searchParams.set('pageSize', '150');
    pdfSearchUrl.searchParams.set('supportsAllDrives', 'true');
    pdfSearchUrl.searchParams.set('includeItemsFromAllDrives', 'true');
    if (driveId) {
      pdfSearchUrl.searchParams.set('corpora', 'drive');
      pdfSearchUrl.searchParams.set('driveId', driveId);
    } else {
      pdfSearchUrl.searchParams.set('corpora', 'allDrives');
    }

    const pdfRes = await fetch(pdfSearchUrl.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (pdfRes.ok) {
      const pdfData = await pdfRes.json();
      const drivePdfMap = new Map<string, string>();
      (pdfData.files || []).forEach((f: any) => {
        const link = f.webViewLink || `https://drive.google.com/file/d/${f.id}/view`;
        drivePdfMap.set(f.name.toLowerCase().trim(), link);
      });

      // Link any records missing links
      records.forEach(r => {
        if (!r.driveLink || r.driveLink.trim() === '') {
          const matched = drivePdfMap.get(r.nombreArchivoFinal.toLowerCase().trim());
          if (matched) {
            r.driveLink = matched;
          }
        }
      });
    }

    return records;
  } catch (err) {
    console.error('Error al leer bitácora de Google Drive:', err);
    return [];
  }
}

