export interface TramiteHierarchy {
  [categoria: string]: string[];
}

export interface BitacoraRecord {
  id: string;
  fechaHora: string;
  usuarioPc: string;
  tipoRol: string;
  rol: string;
  direccionLocalidad: string;
  numExpediente: string;
  anoExp: string;
  categoria: string;
  tramite: string;
  nombreArchivoFinal: string;
  driveLink?: string;
  folderDriveLink?: string;
}

export interface FileItem {
  id: string;
  name: string;
  size: number;
  type: string;
  category: 'DOC' | 'PLANO';
  rawFile?: File;
}

export interface DriveFolderInfo {
  id: string;
  name: string;
  driveId?: string;
  driveName?: string;
  isSharedDrive?: boolean;
  webViewLink?: string;
}
