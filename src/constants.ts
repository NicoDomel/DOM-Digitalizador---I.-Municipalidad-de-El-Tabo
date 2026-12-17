import { TramiteHierarchy, BitacoraRecord } from './types';

export const USUARIOS_RESPONSABLES: string[] = [
  "Matias T.",
  "Felipe O.",
  "Maria Jesús",
  "Paulina N.",
  "Fabiola C.",
  "Nicolás A.",
  "Sebastián A.",
  "Carla E.",
  "Juan",
];

export const TRAMITES_HIERARCHY: TramiteHierarchy = {
  "Certificados": [
    "Certificado de Afectación a Utilidad Pública",
    "Certificado de Asignación de Número",
    "Certificado de Copropiedad Inmobiliaria",
    "Certificado de Informaciones Previas",
    "Certificado de Número",
    "Certificado de Obras de Urb. Garantizadas",
    "Certificado de Recepción Definitiva",
    "Certificado de Vivienda social",
    "Certificado de Zonificación",
  ],
  "Autorizaciones y/o aprobaciones": [
    "Rectificación de Deslindes",
    "Obra preliminar",
    "Cambio de Destino",
    "Modificación de Deslindes",
  ],
  "Obra Menor": [
    "Ampliación menor o igual a 100 m²",
    "Ampliación vivienda social",
    "Modificación sin alterar estructura",
    "Regularización edificación antigua",
  ],
  "Permisos de Edificación": [
    "Obra nueva",
    "Ampliación mayor a 100 M2",
    "Alteración",
  ],
  "Regularización": [
    "Regularización Ley N°20.898",
    "Regularización Ley N°21.031",
    "Regularización Ley N°19.583",
  ],
  "Subdivisión y Urbanización": [
    "Fusión",
    "Loteo",
    "Loteo DFL2 con construcción simultánea",
    "Obras de urbanización, Copropiedad inmobiliaria",
    "Subdivisión",
    "Subdivisión afecta a la utilidad pública",
  ],
  "Zonas Catástrofe": [
    "Regularización de construcciones existentes",
  ],
};

export const ABREV_MAP: Record<string, string> = {
  "Certificado de Copropiedad Inmobiliaria": "CI",
  "Certificado de Informaciones Previas": "CIP",
  "Certificado de Número": "CN",
  "Certificado de Recepción Definitiva": "RD",
  "Obra preliminar": "OP",
  "Ampliación menor o igual a 100 m²": "OM",
  "Ampliación vivienda social": "OM",
  "Modificación sin alterar estructura": "OM",
  "Regularización edificación antigua": "OM",
  "Obra nueva": "ON",
  "Ampliación mayor a 100 M2": "AM",
  "Alteración": "AL",
  "Regularización Ley N°19.583": "L19583",
  "Regularización Ley N°20.898": "L20898",
  "Regularización Ley N°21.031": "L21031",
  "Fusión": "FUS",
  "Subdivisión": "SUB",
  "Regularización de construcciones existentes": "CAT",
  "Anteproyecto": "AP",
  "Loteo 20.234": "L20234",
  "Recepción Antena": "RA",
  "Reparación": "RE",
  "Reconstrucción": "RC",
  "Modificación de Proyecto": "MP",
};

export const CATEGORIAS_ROL: Record<string, string> = {
  "ROL": "1_ROL",
  "MATRIZ": "2_ROL_MATRIZ",
  "TRIBUTARIO": "3_ROL_TRIBUTARIO",
};

export function getAbrev(tramite: string): string {
  if (ABREV_MAP[tramite]) {
    return ABREV_MAP[tramite];
  }
  return tramite
    .split(/\s+/)
    .filter(w => w.length > 0 && /^[a-zA-ZáéíóúÁÉÍÓÚñÑ]/.test(w))
    .map(w => w[0].toUpperCase())
    .join('')
    .slice(0, 4);
}

export function cleanName(text: string): string {
  return text
    .replace(/\s+/g, '-')
    .split('')
    .filter(c => /^[a-zA-Z0-9\-]/.test(c))
    .join('')
    .toUpperCase();
}

export const INITIAL_BITACORA: BitacoraRecord[] = [
  {
    id: '1',
    fechaHora: '2026-11-10 09:15:22',
    usuarioPc: 'Nicolas A.',
    tipoRol: 'ROL',
    rol: '123-45',
    direccionLocalidad: 'AV LAS CRUCES 123',
    numExpediente: '16122',
    anoExp: '2026',
    categoria: 'Permisos de Edificación',
    tramite: 'Obra nueva',
    nombreArchivoFinal: 'ON_16122_123-45_2026_AV-LAS-CRUCES-123.pdf',
  },
  {
    id: '2',
    fechaHora: '2026-11-09 16:40:11',
    usuarioPc: 'Nicolas A.',
    tipoRol: 'ROL',
    rol: '88-12',
    direccionLocalidad: 'PLAYA BLANCA 450',
    numExpediente: '15980',
    anoExp: '2026',
    categoria: 'Certificados',
    tramite: 'Certificado de Informaciones Previas',
    nombreArchivoFinal: 'CIP_15980_88-12_2026_PLAYA-BLANCA-450.pdf',
  },
  {
    id: '3',
    fechaHora: '2026-11-09 11:05:48',
    usuarioPc: 'DOM_Admin',
    tipoRol: 'ROL',
    rol: '402-9',
    direccionLocalidad: 'EL TABITO SECTOR SUR',
    numExpediente: '14820',
    anoExp: '2025',
    categoria: 'Obra Menor',
    tramite: 'Ampliación menor o igual a 100 m²',
    nombreArchivoFinal: 'OM_14820_402-9_2025_EL-TABITO-SECTOR-SUR.pdf',
  },
  {
    id: '4',
    fechaHora: '2026-11-08 14:22:03',
    usuarioPc: 'DOM_Admin',
    tipoRol: 'ROL',
    rol: '650-3',
    direccionLocalidad: 'LOS COPIHUES 89',
    numExpediente: '13910',
    anoExp: '2025',
    categoria: 'Regularización',
    tramite: 'Regularización Ley N°20.898',
    nombreArchivoFinal: 'L20898_13910_650-3_2025_LOS-COPIHUES-89.pdf',
  },
];
