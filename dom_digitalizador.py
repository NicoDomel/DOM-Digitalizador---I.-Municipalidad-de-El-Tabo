import sys
import time
import tkinter as tk
from tkinter import filedialog, messagebox
import customtkinter as ctk
import shutil
import datetime
import os
import getpass
import json
import re
import zlib
import zipfile
import posixpath
import collections
import xml.etree.ElementTree as ET
from xml.sax.saxutils import escape as _esc_xml
from pathlib import Path


TRAMITES_HIERARCHY = {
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
}


# Nomenclatura estándar del nombre de archivo.
# Clave = nombre EXACTO del trámite tal como aparece en TRAMITES_HIERARCHY.
# Los trámites que no estén aquí usan siglas automáticas (iniciales, máx. 4 letras).
ABREV_MAP = {
    # Certificados
    "Certificado de Copropiedad Inmobiliaria": "CI",
    "Certificado de Informaciones Previas": "CIP",
    "Certificado de Número": "CN",
    "Certificado de Recepción Definitiva": "RD",
    # Autorizaciones y/o aprobaciones
    "Obra preliminar": "OP",
    # Obra Menor
    "Ampliación menor o igual a 100 m²": "OM",
    "Ampliación vivienda social": "OM",
    "Modificación sin alterar estructura": "OM",
    "Regularización edificación antigua": "OM",
    # Permisos de Edificación
    "Obra nueva": "ON",
    "Ampliación mayor a 100 M2": "AM",
    "Alteración": "AL",
    # Regularización
    "Regularización Ley N°19.583": "L19583",
    "Regularización Ley N°20.898": "L20898",
    "Regularización Ley N°21.031": "L21031",
    # Subdivisión y Urbanización
    "Fusión": "FUS",
    "Subdivisión": "SUB",
    # Zonas Catástrofe
    "Regularización de construcciones existentes": "CAT",
    # --- Nomenclaturas de la tabla que todavía no existen como trámite en el
    # --- combo "Clasificación". Quedan listas para cuando se agreguen a
    # --- TRAMITES_HIERARCHY (el nombre debe coincidir exactamente).
    "Anteproyecto": "AP",
    "Loteo 20.234": "L20234",
    "Recepción Antena": "RA",
    "Reparación": "RE",
    "Reconstrucción": "RC",
    "Modificación de Proyecto": "MP",
}



USUARIOS_RESPONSABLES = [
    "Matias T.",
    "Felipe O.",
    "Maria Jesús",
    "Paulina N.",
    "Fabiola C.",
    "Nicolás A.",
    "Sebastián A.",
    "Carla E.",
    "Juan",
]

CATEGORIAS_ROL = {
    "ROL": "1_ROL",
    "MATRIZ": "2_ROL_MATRIZ",
    "TRIBUTARIO": "3_ROL_TRIBUTARIO",
}


def ruta_config():
    """Ubicación del archivo de preferencias (último usuario).

    Se guarda en %APPDATA%, que es una carpeta del propio usuario y siempre se puede
    escribir sin permisos de administrador. Junto al programa podría estar en una
    carpeta de solo lectura (servidor, Program Files) y no se recordaría el usuario.
    """
    base = os.environ.get("APPDATA") or str(Path.home())
    carpeta = Path(base) / "DigitalizadorDOM"
    try:
        carpeta.mkdir(parents=True, exist_ok=True)
        return carpeta / "config_user.json"
    except Exception:
        return Path("config_user.json")


CONFIG_FILE = ruta_config()
HOJA_BITACORA = "Bitacora Digitalizacion"
HEADERS_BITACORA = [
    "Fecha Hora",
    "Usuario PC",
    "Tipo Rol",
    "Rol",
    "Direccion_Localidad",
    "N Expediente",
    "Año Exp",
    "Categoria",
    "Tramite",
    "Nombre Archivo Final",
]
NOMBRE_PENDIENTES = ".pendientes_bitacora.json"


# ============================================================================
#  UNIÓN DE PDF  (sin librerías externas: solo la biblioteca estándar)
# ============================================================================
# Lee cada PDF, toma sus páginas y las escribe una tras otra en un PDF nuevo.
# No decodifica ni modifica el contenido de las páginas (imágenes, fuentes,
# etc.): solo las copia, por lo que no hay pérdida de calidad.
#
# Limitación: no maneja PDF cifrados / protegidos con contraseña. En ese caso
# el programa avisa y copia los archivos originales sin unir.

class PDFNoSoportado(Exception):
    """El PDF tiene una característica que este unificador no puede manejar."""


_ESPACIOS = b"\x00\t\n\x0c\r "
_FIN_TOKEN = frozenset(_ESPACIOS + b"()<>[]{}/%")
_SET_ESPACIOS = frozenset(_ESPACIOS)
_RE_OBJ = re.compile(
    rb"(?<![0-9])(\d+)[\x00\t\n\x0c\r ]+(\d+)[\x00\t\n\x0c\r ]+obj(?![A-Za-z0-9])"
)
_RE_REF = re.compile(
    rb"[\x00\t\n\x0c\r ]+(\d+)[\x00\t\n\x0c\r ]+R(?![^\x00\t\n\x0c\r ()<>\[\]{}/%])"
)
_RE_STREAM = re.compile(rb"[\x00\t\n\x0c\r ]*stream(?:\r\n|\n|\r)")
_RE_ENTERO = re.compile(rb"[+-]?\d+\Z")
_HEREDABLES = ("Resources", "MediaBox", "CropBox", "Rotate")


class _Nombre(str):
    """Nombre PDF (/Algo). Se guarda tal cual venía, con sus escapes #xx."""


class _Crudo:
    """Valor que se copia sin interpretar (cadenas, decimales, etc.)."""
    __slots__ = ("datos",)

    def __init__(self, datos):
        self.datos = datos


_Ref = collections.namedtuple("_Ref", "num gen")


class _Lector:
    """Lector mínimo de objetos PDF (diccionarios, listas, nombres, números...)."""

    def __init__(self, datos, pos=0):
        self.d = datos
        self.i = pos
        self.n = len(datos)

    def saltar_espacios(self):
        d, n, i = self.d, self.n, self.i
        while i < n:
            c = d[i]
            if c in _SET_ESPACIOS:
                i += 1
            elif c == 0x25:  # '%' comentario hasta fin de línea
                while i < n and d[i] not in (10, 13):
                    i += 1
            else:
                break
        self.i = i

    def leer(self):
        self.saltar_espacios()
        if self.i >= self.n:
            raise ValueError("fin de datos inesperado")
        c = self.d[self.i]
        if c == 0x3C:  # '<'
            if self.d[self.i + 1:self.i + 2] == b"<":
                return self._diccionario()
            return self._hexadecimal()
        if c == 0x5B:  # '['
            return self._lista()
        if c == 0x2F:  # '/'
            return self._nombre()
        if c == 0x28:  # '('
            return self._cadena()
        if c in (0x29, 0x3E, 0x5D, 0x7B, 0x7D):  # ) > ] { }
            raise ValueError("símbolo inesperado")
        return self._palabra()

    def _diccionario(self):
        self.i += 2
        res = {}
        while True:
            self.saltar_espacios()
            if self.i >= self.n:
                raise ValueError("diccionario sin cerrar")
            if self.d.startswith(b">>", self.i):
                self.i += 2
                return res
            clave = self.leer()
            if not isinstance(clave, _Nombre):
                raise ValueError("clave de diccionario inválida")
            res[str(clave)] = self.leer()

    def _lista(self):
        self.i += 1
        res = []
        while True:
            self.saltar_espacios()
            if self.i >= self.n:
                raise ValueError("lista sin cerrar")
            if self.d[self.i] == 0x5D:
                self.i += 1
                return res
            res.append(self.leer())

    def _nombre(self):
        d, n = self.d, self.n
        j = self.i + 1
        while j < n and d[j] not in _FIN_TOKEN:
            j += 1
        texto = d[self.i + 1:j].decode("latin-1")
        self.i = j
        return _Nombre(texto)

    def _cadena(self):
        d, n = self.d, self.n
        j = self.i + 1
        nivel = 1
        while j < n:
            c = d[j]
            if c == 0x5C:      # barra invertida: salta el carácter siguiente
                j += 2
                continue
            if c == 0x28:
                nivel += 1
            elif c == 0x29:
                nivel -= 1
                if nivel == 0:
                    break
            j += 1
        else:
            raise ValueError("cadena sin cerrar")
        crudo = d[self.i:j + 1]
        self.i = j + 1
        return _Crudo(crudo)

    def _hexadecimal(self):
        j = self.d.find(b">", self.i)
        if j < 0:
            raise ValueError("cadena hexadecimal sin cerrar")
        crudo = self.d[self.i:j + 1]
        self.i = j + 1
        return _Crudo(crudo)

    def _palabra(self):
        d, n = self.d, self.n
        j = self.i
        while j < n and d[j] not in _FIN_TOKEN:
            j += 1
        if j == self.i:
            raise ValueError("token vacío")
        tok = d[self.i:j]
        self.i = j
        if tok == b"true":
            return True
        if tok == b"false":
            return False
        if tok == b"null":
            return None
        if _RE_ENTERO.match(tok):
            valor = int(tok)
            if tok.isdigit():
                m = _RE_REF.match(d, j)
                if m:
                    self.i = m.end()
                    return _Ref(valor, int(m.group(1)))
            return valor
        return _Crudo(tok)   # decimales y palabras clave: se copian tal cual


def _serializar(v):
    if v is None:
        return b"null"
    if v is True:
        return b"true"
    if v is False:
        return b"false"
    if isinstance(v, _Ref):
        return b"%d %d R" % (v.num, v.gen)
    if isinstance(v, int):
        return b"%d" % v
    if isinstance(v, _Nombre):
        return b"/" + v.encode("latin-1")
    if isinstance(v, _Crudo):
        return v.datos
    if isinstance(v, dict):
        partes = [b"<<"]
        for k, x in v.items():
            partes.append(b"/" + k.encode("latin-1") + b" " + _serializar(x))
        partes.append(b">>")
        return b" ".join(partes)
    if isinstance(v, list):
        return b"[" + b" ".join(_serializar(x) for x in v) + b"]"
    raise ValueError("valor PDF no reconocido")


def _leer_stream(d, pos, dic):
    """Si tras el diccionario viene un 'stream', devuelve ((ini, fin), pos_siguiente)."""
    m = _RE_STREAM.match(d, pos)
    if not m:
        return None
    ini = m.end()
    largo = dic.get("Length")
    if isinstance(largo, int) and largo >= 0 and ini + largo <= len(d):
        if d[ini + largo:ini + largo + 32].lstrip(_ESPACIOS).startswith(b"endstream"):
            fin = ini + largo
            return (ini, fin), d.index(b"endstream", fin) + 9
    # /Length ausente, indirecto o incorrecto: buscar 'endstream'
    idx = d.find(b"endstream", ini)
    if idx < 0:
        raise ValueError("stream sin fin")
    fin = idx
    if d[fin - 2:fin] == b"\r\n":
        fin -= 2
    elif d[fin - 1:fin] in (b"\n", b"\r"):
        fin -= 1
    return (ini, fin), idx + 9


class _PDFOrigen:
    """Un PDF de entrada, leído recorriendo sus objetos de principio a fin."""

    def __init__(self, datos):
        self.d = datos
        self.objs = {}        # n° de objeto -> (valor, (ini, fin) del stream | None)
        self.raiz = None      # referencia al catálogo (del trailer)
        self.catalogo = None  # último objeto /Type /Catalog (plan B)
        self.cifrado = False
        self._escanear()

    def _escanear(self):
        d = self.d
        pos = 0
        while True:
            m = _RE_OBJ.search(d, pos)
            if not m:
                break
            num = int(m.group(1))
            lector = _Lector(d, m.end())
            try:
                valor = lector.leer()
                rango = None
                if isinstance(valor, dict):
                    st = _leer_stream(d, lector.i, valor)
                    if st is not None:
                        rango, lector.i = st
            except (ValueError, IndexError):
                pos = m.end()      # objeto ilegible: se omite y se sigue
                continue
            pos = lector.i
            self.objs[num] = (valor, rango)
            if isinstance(valor, dict):
                tipo = valor.get("Type")
                if tipo == "ObjStm":
                    self._expandir_objstm(valor, rango)
                elif tipo == "XRef":
                    self._leer_trailer(valor)
                elif tipo == "Catalog":
                    self.catalogo = _Ref(num, 0)
        for m in re.finditer(rb"trailer", d):
            try:
                t = _Lector(d, m.end()).leer()
            except (ValueError, IndexError):
                continue
            if isinstance(t, dict):
                self._leer_trailer(t)

    def _leer_trailer(self, t):
        if "Encrypt" in t:
            self.cifrado = True
        if "Root" in t:
            self.raiz = t["Root"]

    def _expandir_objstm(self, dic, rango):
        """Saca los objetos guardados dentro de un 'object stream' (PDF 1.5+)."""
        if rango is None:
            return
        filtro = dic.get("Filter")
        if filtro is None:
            filtros = []
        elif isinstance(filtro, list):
            filtros = [str(x) for x in filtro]
        else:
            filtros = [str(filtro)]
        if dic.get("DecodeParms") is not None or filtros not in ([], ["FlateDecode"], ["Fl"]):
            raise PDFNoSoportado("usa una compresión interna no soportada")
        datos = self.d[rango[0]:rango[1]]
        if filtros:
            try:
                datos = zlib.decompressobj().decompress(datos)
            except zlib.error:
                raise PDFNoSoportado("tiene datos internos dañados")
        cantidad, primero = dic.get("N"), dic.get("First")
        if not isinstance(cantidad, int) or not isinstance(primero, int):
            raise PDFNoSoportado("tiene un formato interno no soportado")
        cab = datos[:primero].split()
        pares = [(int(cab[2 * k]), int(cab[2 * k + 1])) for k in range(cantidad)]
        for k, (num, desde) in enumerate(pares):
            ini = primero + desde
            fin = primero + pares[k + 1][1] if k + 1 < cantidad else len(datos)
            try:
                self.objs[num] = (_Lector(datos[ini:fin]).leer(), None)
            except (ValueError, IndexError):
                continue

    def resolver(self, v):
        saltos = 0
        while isinstance(v, _Ref) and saltos < 20:
            obj = self.objs.get(v.num)
            v = obj[0] if obj else None
            saltos += 1
        return v

    def paginas(self):
        """Lista de (n° objeto, diccionario, atributos heredados) en orden de lectura."""
        if self.cifrado:
            raise PDFNoSoportado("está cifrado o protegido con contraseña")
        raiz = self.resolver(self.raiz if self.raiz is not None else self.catalogo)
        if not isinstance(raiz, dict):
            raise PDFNoSoportado("no se encontró el índice de páginas")
        resultado = []
        vistos = set()
        pila = [(raiz.get("Pages"), {})]
        while pila:
            ref, heredado = pila.pop()
            if not isinstance(ref, _Ref) or ref.num in vistos:
                continue
            vistos.add(ref.num)
            nodo = self.resolver(ref)
            if not isinstance(nodo, dict):
                continue
            hereda = dict(heredado)
            for k in _HEREDABLES:
                if k in nodo:
                    hereda[k] = nodo[k]
            hijos = self.resolver(nodo.get("Kids"))
            if isinstance(hijos, list) and nodo.get("Type") != "Page":
                for h in reversed(hijos):
                    pila.append((h, hereda))
            else:
                resultado.append((ref.num, nodo, hereda))
        if not resultado:
            raise PDFNoSoportado("no se encontraron páginas")
        return resultado


class _Salida:
    """PDF de salida: se escribe directamente a disco, objeto por objeto."""

    def __init__(self, ruta):
        self.f = open(ruta, "wb")
        self.f.write(b"%PDF-1.7\n%\xe2\xe3\xcf\xd3\n")
        self.offsets = {}
        self.sig = 3          # 1 = catálogo, 2 = árbol de páginas (se escriben al final)
        self.mapa = {}        # (n° de origen, n° objeto) -> n° objeto nuevo
        self.hojas = []

    def _escribir(self, num, cuerpo):
        self.offsets[num] = self.f.tell()
        self.f.write(b"%d 0 obj\n" % num + cuerpo + b"\nendobj\n")

    def _asignar(self, sid, num, pendientes):
        clave = (sid, num)
        nuevo = self.mapa.get(clave)
        if nuevo is None:
            nuevo = self.sig
            self.sig += 1
            self.mapa[clave] = nuevo
            pendientes.append(num)
        return nuevo

    def _remapear(self, v, sid, pendientes):
        if isinstance(v, _Ref):
            return _Ref(self._asignar(sid, v.num, pendientes), 0)
        if isinstance(v, dict):
            return {k: self._remapear(x, sid, pendientes) for k, x in v.items()}
        if isinstance(v, list):
            return [self._remapear(x, sid, pendientes) for x in v]
        return v

    def agregar(self, sid, origen):
        pendientes = []
        reemplazos = {}
        for num, dic, hereda in origen.paginas():
            self.hojas.append(self._asignar(sid, num, pendientes))
            d = {k: v for k, v in dic.items() if k != "Parent"}
            d.update(hereda)       # la página lleva sus propios Resources/MediaBox/etc.
            reemplazos[num] = d
        while pendientes:
            num = pendientes.pop()
            nuevo = self.mapa[(sid, num)]
            if num in reemplazos:
                valor = self._remapear(reemplazos[num], sid, pendientes)
                valor["Parent"] = _Ref(2, 0)
                self._escribir(nuevo, _serializar(valor))
                continue
            objeto = origen.objs.get(num)
            if objeto is None:
                self._escribir(nuevo, b"null")   # referencia a objeto inexistente
                continue
            valor, rango = objeto
            if isinstance(valor, dict):
                valor = dict(valor)
                if valor.get("Type") == "Page":
                    valor.pop("Parent", None)    # evita arrastrar el índice antiguo
                if rango is not None:
                    valor.pop("Length", None)
            valor = self._remapear(valor, sid, pendientes)
            if rango is not None:
                datos = origen.d[rango[0]:rango[1]]
                valor["Length"] = len(datos)
                self._escribir(nuevo, _serializar(valor) + b"\nstream\n" + datos + b"\nendstream")
            else:
                self._escribir(nuevo, _serializar(valor))

    def cerrar(self):
        kids = b" ".join(b"%d 0 R" % n for n in self.hojas)
        self._escribir(2, b"<< /Type /Pages /Kids [" + kids + b"] /Count %d >>" % len(self.hojas))
        self._escribir(1, b"<< /Type /Catalog /Pages 2 0 R >>")
        inicio_xref = self.f.tell()
        total = self.sig
        lineas = [b"xref\n0 %d\n" % total, b"0000000000 65535 f \n"]
        for n in range(1, total):
            lineas.append(b"%010d 00000 n \n" % self.offsets[n])
        self.f.write(b"".join(lineas))
        self.f.write(
            b"trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n" % (total, inicio_xref)
        )
        self.f.close()

    def abortar(self):
        try:
            self.f.close()
        except OSError:
            pass


def unir_pdfs(rutas, destino):
    """Une los PDF de 'rutas' (en ese orden) en 'destino'. Devuelve el total de páginas.

    Si algo falla borra el archivo incompleto y lanza PDFNoSoportado u OSError.
    """
    salida = _Salida(destino)
    try:
        for k, ruta in enumerate(rutas):
            nombre = Path(ruta).name
            try:
                origen = _PDFOrigen(Path(ruta).read_bytes())
                salida.agregar(k, origen)
            except PDFNoSoportado as e:
                raise PDFNoSoportado(f"{nombre}: {e}") from None
            except OSError:
                raise
            except Exception as e:
                raise PDFNoSoportado(f"{nombre}: no se pudo leer su estructura ({e})") from None
            del origen
        total = len(salida.hojas)
        salida.cerrar()
        return total
    except BaseException:
        salida.abortar()
        try:
            Path(destino).unlink()
        except OSError:
            pass
        raise


# ============================================================================
#  EXCEL (.xlsx) SIN LIBRERÍAS EXTERNAS
# ============================================================================
# Un .xlsx es un ZIP con archivos XML. Para agregar una fila se abre ese ZIP, se
# inserta la fila nueva en el XML de la hoja y se vuelve a guardar; el resto del
# libro (formatos, otras hojas, filas escritas a mano) queda exactamente igual.

_NS_REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
_RE_CARACTER_ILEGAL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f]")
_ANCHOS_COLUMNAS = [19, 16, 11, 12, 34, 13, 9, 30, 42, 50]


def _col_letra(n):
    s = ""
    while n > 0:
        n, r = divmod(n - 1, 26)
        s = chr(65 + r) + s
    return s


def _col_num(letras):
    n = 0
    for ch in letras.upper():
        n = n * 26 + ord(ch) - 64
    return n


def _celda_xml(p, ref, valor, estilo=None):
    s = f' s="{estilo}"' if estilo else ""
    if valor is None or valor == "":
        return f'<{p}c r="{ref}"{s}/>' if estilo else ""
    texto = _RE_CARACTER_ILEGAL.sub("", str(valor))
    preservar = ' xml:space="preserve"' if (texto != texto.strip() or "\n" in texto) else ""
    return (
        f'<{p}c r="{ref}"{s} t="inlineStr"><{p}is><{p}t{preservar}>'
        f"{_esc_xml(texto)}</{p}t></{p}is></{p}c>"
    )


def _crear_xlsx_base(ruta, encabezados, hoja):
    """Crea un libro nuevo con una hoja que solo tiene la fila de encabezados."""
    n = len(encabezados)
    anchos = (_ANCHOS_COLUMNAS + [20] * n)[:n]
    cols = "".join(
        f'<col min="{i}" max="{i}" width="{w}" customWidth="1"/>' for i, w in enumerate(anchos, 1)
    )
    fila1 = "".join(_celda_xml("", f"{_col_letra(i)}1", h, "1") for i, h in enumerate(encabezados, 1))
    hoja_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        f'<dimension ref="A1:{_col_letra(n)}1"/>'
        '<sheetViews><sheetView workbookViewId="0">'
        '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>'
        '</sheetView></sheetViews>'
        '<sheetFormatPr defaultRowHeight="15"/>'
        f"<cols>{cols}</cols>"
        f'<sheetData><row r="1">{fila1}</row></sheetData>'
        "</worksheet>"
    )
    cabecera = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
    rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
    partes = {
        "[Content_Types].xml": cabecera
        + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
        "</Types>",
        "_rels/.rels": cabecera
        + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        f'<Relationship Id="rId1" Type="{rel}/officeDocument" Target="xl/workbook.xml"/>'
        "</Relationships>",
        "xl/workbook.xml": cabecera
        + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
        f'xmlns:r="{rel}"><sheets>'
        f'<sheet name="{_esc_xml(hoja, {chr(34): "&quot;"})}" sheetId="1" r:id="rId1"/>'
        "</sheets></workbook>",
        "xl/_rels/workbook.xml.rels": cabecera
        + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        f'<Relationship Id="rId1" Type="{rel}/worksheet" Target="worksheets/sheet1.xml"/>'
        f'<Relationship Id="rId2" Type="{rel}/styles" Target="styles.xml"/>'
        "</Relationships>",
        "xl/styles.xml": cabecera
        + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font>'
        '<font><b/><sz val="11"/><name val="Calibri"/></font></fonts>'
        '<fills count="2"><fill><patternFill patternType="none"/></fill>'
        '<fill><patternFill patternType="gray125"/></fill></fills>'
        '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
        '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
        '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>'
        '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
        "</styleSheet>",
        "xl/worksheets/sheet1.xml": hoja_xml,
    }
    with zipfile.ZipFile(ruta, "w", zipfile.ZIP_DEFLATED) as z:
        for nombre, contenido in partes.items():
            z.writestr(nombre, contenido.encode("utf-8"))


def _ruta_hoja(zin, preferida):
    """Ruta interna (dentro del ZIP) del XML de la hoja a usar."""
    libro = ET.fromstring(zin.read("xl/workbook.xml"))
    hojas = [(h.get("name"), h.get("{%s}id" % _NS_REL)) for h in libro.iterfind(".//{*}sheet")]
    if not hojas:
        raise ValueError("el libro no tiene hojas")
    rid = next((r for nombre, r in hojas if nombre == preferida), hojas[0][1])
    rels = ET.fromstring(zin.read("xl/_rels/workbook.xml.rels"))
    destino = next((r.get("Target") for r in rels.iterfind(".//{*}Relationship") if r.get("Id") == rid), None)
    if not destino:
        raise ValueError("no se encontró la hoja dentro del libro")
    if destino.startswith("/"):
        return destino.lstrip("/")
    return posixpath.normpath(posixpath.join("xl", destino))


def _celda_con_valor(c):
    if c.find("{*}f") is not None:
        return True
    v = c.find("{*}v")
    if v is not None and (v.text or "").strip():
        return True
    texto = c.find("{*}is")
    return texto is not None and bool("".join(texto.itertext()).strip())


def _ultima_fila_con_datos(xml_bytes):
    """N° de la última fila que tiene algún valor (0 si la hoja está vacía).

    Se ignoran las filas vacías que solo tienen formato (bordes, colores): así la
    fila nueva queda justo debajo de los datos reales, incluidos los escritos a mano.
    """
    raiz = ET.fromstring(xml_bytes)
    ultima = 0
    siguiente = 1
    for fila in raiz.iterfind(".//{*}row"):
        r = fila.get("r")
        num = int(r) if r else siguiente
        siguiente = num + 1
        if any(_celda_con_valor(c) for c in fila.iterfind("{*}c")):
            ultima = max(ultima, num)
    return ultima


def _poner_fila(xml, num, valores):
    """Escribe 'valores' como fila N° 'num' dentro del XML de la hoja (como texto)."""
    m = re.search(r"<((?:\w+:)?)sheetData\b", xml)
    if not m:
        raise ValueError("la hoja no tiene datos (sheetData)")
    p = m.group(1)
    fila_re = re.compile(r'<%srow\b[^>]*?\br="(\d+)"[^>]*?(?:/>|>.*?</%srow>)' % (p, p), re.S)

    existente = None
    pos_siguiente = None
    for fm in fila_re.finditer(xml):
        n = int(fm.group(1))
        if n == num:
            existente = fm
            break
        if n > num:
            pos_siguiente = fm.start()
            break

    atributos = f' r="{num}"'
    estilos = {}
    sobrantes = []
    if existente:
        # La fila ya existía vacía pero con formato: se conserva ese formato.
        txt = existente.group(0)
        mo = re.match(r"<%srow\b([^>]*?)/?>" % p, txt)
        atributos = re.sub(r'\s+spans="[^"]*"', "", mo.group(1))
        celda_re = re.compile(r"<%sc\b[^>]*?(?:/>|>.*?</%sc>)" % (p, p), re.S)
        for cm in celda_re.finditer(txt):
            apertura = re.match(r"<%sc\b([^>]*?)/?>" % p, cm.group(0)).group(1)
            rr = re.search(r'\br="([A-Z]+)\d+"', apertura)
            ss = re.search(r'\bs="(\d+)"', apertura)
            if not rr:
                continue
            col = _col_num(rr.group(1))
            if ss:
                estilos[_col_letra(col)] = ss.group(1)
            if col > len(valores):
                sobrantes.append(cm.group(0))

    celdas = [
        _celda_xml(p, f"{_col_letra(i)}{num}", v, estilos.get(_col_letra(i)))
        for i, v in enumerate(valores, start=1)
    ]
    nueva = f"<{p}row{atributos}>" + "".join(celdas) + "".join(sobrantes) + f"</{p}row>"

    if existente:
        return xml[:existente.start()] + nueva + xml[existente.end():]
    if pos_siguiente is not None:
        return xml[:pos_siguiente] + nueva + xml[pos_siguiente:]
    vacio = re.search(r"<%ssheetData\s*/>" % p, xml)
    if vacio:
        return xml[:vacio.start()] + f"<{p}sheetData>{nueva}</{p}sheetData>" + xml[vacio.end():]
    cierre = re.search(r"</%ssheetData>" % p, xml)
    if not cierre:
        raise ValueError("la hoja tiene un formato inesperado")
    return xml[:cierre.start()] + nueva + xml[cierre.start():]


def _actualizar_dimension(xml, ultima_fila, n_cols):
    m = re.search(r'<(?:\w+:)?dimension\b[^>]*?\bref="([^"]+)"', xml)
    if not m:
        return xml
    partes = m.group(1).split(":")
    mf = re.match(r"([A-Za-z]+)(\d+)$", partes[-1])
    if not mf:
        return xml
    col_fin = max(_col_num(mf.group(1)), n_cols)
    fila_fin = max(int(mf.group(2)), ultima_fila)
    nuevo = f"{partes[0]}:{_col_letra(col_fin)}{fila_fin}"
    return xml[:m.start(1)] + nuevo + xml[m.end(1):]


def agregar_fila_xlsx(ruta, valores, encabezados, hoja):
    """Agrega 'valores' como fila nueva, justo debajo de la última fila con datos.

    - Si el archivo no existe lo crea (con los encabezados).
    - Usa la hoja llamada 'hoja' (o la primera si no existe), sin depender de cuál
      quedó activa al guardar.
    - Guarda en un archivo temporal y lo reemplaza al final: si el Excel está
      abierto, falla con PermissionError sin dañar el original.
    """
    ruta = Path(ruta)
    if not ruta.exists():
        _crear_xlsx_base(ruta, encabezados, hoja)
    tmp = ruta.with_name(ruta.name + ".tmp")
    try:
        with zipfile.ZipFile(ruta) as zin:
            ruta_hoja = _ruta_hoja(zin, hoja)
            bruto = zin.read(ruta_hoja)
            xml = bruto.decode("utf-8-sig")
            ultima = _ultima_fila_con_datos(bruto)
            if ultima == 0:
                xml = _poner_fila(xml, 1, encabezados)
                ultima = 1
            destino = ultima + 1
            xml = _poner_fila(xml, destino, valores)
            xml = _actualizar_dimension(xml, destino, max(len(valores), len(encabezados)))
            xml_bytes = xml.encode("utf-8")
            ET.fromstring(xml_bytes)      # comprobación: sigue siendo XML válido
            with zipfile.ZipFile(tmp, "w") as zout:
                for item in zin.infolist():
                    datos = zin.read(item.filename)
                    if item.filename == ruta_hoja:
                        datos = xml_bytes
                    zout.writestr(item, datos)
        os.replace(tmp, ruta)
    finally:
        try:
            if tmp.exists():
                tmp.unlink()
        except OSError:
            pass


# ============================================================================
#  COLA DE PENDIENTES (para cuando el Excel está abierto por otra persona)
# ============================================================================
# Si al registrar un expediente el Excel está abierto (o bloqueado), la fila no
# se pierde: queda guardada en un archivo .json junto al Excel y se reintenta
# automáticamente la próxima vez (al emitir otro expediente o al indicar la
# carpeta raíz), hasta que logre escribirse.

def _ruta_pendientes(base_path):
    return Path(base_path) / NOMBRE_PENDIENTES


def _cargar_pendientes(base_path):
    p = _ruta_pendientes(base_path)
    if p.exists():
        try:
            with open(p, "r", encoding="utf-8") as f:
                datos = json.load(f)
            return datos if isinstance(datos, list) else []
        except Exception:
            return []
    return []


def _guardar_pendientes(base_path, lista):
    p = _ruta_pendientes(base_path)
    try:
        if lista:
            with open(p, "w", encoding="utf-8") as f:
                json.dump(lista, f, ensure_ascii=False, indent=2)
        elif p.exists():
            p.unlink()
    except Exception as e:
        print(f"No se pudo guardar la cola de pendientes del Excel: {e}")


def registrar_en_bitacora(base_path, fila_nueva=None):
    """Intenta volcar al Excel maestro todas las filas pendientes (si las hay) más
    'fila_nueva' (si se indica), en orden. Lo que no se logre escribir (porque el
    Excel está abierto) queda guardado para reintentarlo después.

    Devuelve (ok, pendientes_restantes): ok es True si 'fila_nueva' (cuando se
    pasó) quedó efectivamente escrita en el Excel.
    """
    excel_path = Path(base_path) / "MAESTRO_DIGITALIZACION_DOM.xlsx"
    cola = _cargar_pendientes(base_path)
    if fila_nueva is not None:
        cola.append(fila_nueva)
    indice_nueva = len(cola) - 1 if fila_nueva is not None else None

    restantes = []
    indices_fallidos = set()
    for i, fila in enumerate(cola):
        try:
            agregar_fila_xlsx(excel_path, fila, HEADERS_BITACORA, HOJA_BITACORA)
        except Exception:
            restantes.append(fila)
            indices_fallidos.add(i)

    _guardar_pendientes(base_path, restantes)
    fila_nueva_ok = indice_nueva is None or indice_nueva not in indices_fallidos
    return fila_nueva_ok, len(restantes)


# ============================================================================
#  LECTURA DEL EXCEL MAESTRO (solo lectura, sin librerías externas)
# ============================================================================

def leer_columna_xlsx(ruta, hoja, col=10):
    """Devuelve los textos de la columna 'col' (1 = A, 10 = J) de la hoja, sin el encabezado."""
    with zipfile.ZipFile(ruta) as z:
        ruta_hoja = _ruta_hoja(z, hoja)

        compartidas = []
        if "xl/sharedStrings.xml" in z.namelist():
            raiz_s = ET.fromstring(z.read("xl/sharedStrings.xml"))
            for si in raiz_s.iterfind("{*}si"):
                compartidas.append("".join(t.text or "" for t in si.iterfind(".//{*}t")))

        raiz = ET.fromstring(z.read(ruta_hoja))

    valores = []
    for fila in raiz.iterfind(".//{*}row"):
        for c in fila.iterfind("{*}c"):
            letras = re.match(r"[A-Za-z]+", c.get("r", ""))
            if not letras or _col_num(letras.group()) != col:
                continue
            tipo = c.get("t")
            v = c.find("{*}v")
            if tipo == "s":
                try:
                    texto = compartidas[int(v.text)]
                except (TypeError, ValueError, IndexError):
                    texto = ""
            elif tipo == "inlineStr":
                texto = "".join(t.text or "" for t in c.iterfind(".//{*}t"))
            else:
                texto = (v.text or "") if v is not None else ""
            texto = texto.strip()
            if texto:
                valores.append(texto)

    if valores and valores[0].lower() == "nombre archivo final":
        valores = valores[1:]
    return valores


# ============================================================================
#  INTERFAZ
# ============================================================================


# ============================================================================
#  LOGO INSTITUCIONAL - I. MUNICIPALIDAD DE EL TABO (Escudo de Armas)
# ============================================================================
LOGO_B64 = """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"""

COLOR_FONDO = "#EBEBEB"
COLOR_LATERAL = "#DEDEDE"
COLOR_TARJETA = "#FFFFFF"
COLOR_TITULO = "#17375E"
COLOR_AZUL = "#3B8ED0"
COLOR_AZUL_HOVER = "#36719F"
COLOR_VERDE = "#2FA84F"
COLOR_VERDE_HOVER = "#238A3D"
COLOR_ROJO = "#E53E3E"
COLOR_TEXTO = "#111111"

PLACEHOLDER_CAT = "Seleccionar Categoría"
PLACEHOLDER_TRA = "Seleccionar Trámite"


def get_resource_path(relative_path):
    """Obtiene la ruta absoluta para recursos, compatible con script normal y PyInstaller .EXE."""
    try:
        base_path = sys._MEIPASS
    except Exception:
        base_path = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.path.abspath(".")
    return os.path.join(base_path, relative_path)


def cargar_logo(ancho=120):
    """Devuelve el logo del Escudo de El Tabo garantizando compatibilidad con PIL, PyInstaller EXE y Tkinter nativo."""
    # Intento 1: Con PIL y CTkImage (HD)
    try:
        import base64
        import io
        from PIL import Image

        img = None
        candidatos = [
            get_resource_path("escudo_el_tabo.png"),
            get_resource_path("Escudo_de_Armas_de_El_Tabo_00a1897e.svg"),
            os.path.join(os.path.dirname(os.path.abspath(__file__)), "escudo_el_tabo.png") if "__file__" in globals() else "",
            "escudo_el_tabo.png",
            "public/assets/aistudio/escudo_el_tabo.png",
        ]
        for r in candidatos:
            if r and os.path.exists(r):
                try:
                    img = Image.open(r).convert("RGBA")
                    break
                except Exception:
                    pass

        # Si no hay archivo local, decodificar el base64 incrustado
        if img is None and LOGO_B64:
            img = Image.open(io.BytesIO(base64.b64decode(LOGO_B64))).convert("RGBA")

        if img is not None:
            alto = max(1, int(img.height * ancho / img.width))
            return ctk.CTkImage(light_image=img, dark_image=img, size=(ancho, alto))
    except Exception as e:
        print(f"Aviso al cargar logo con PIL: {e}")

    # Intento 2: Tkinter nativo PhotoImage (No requiere Pillow!)
    try:
        import base64
        import tkinter as tk
        img_tk = tk.PhotoImage(data=LOGO_B64)
        if img_tk.width() > ancho:
            sub = max(1, round(img_tk.width() / ancho))
            img_tk = img_tk.subsample(sub, sub)
        return img_tk
    except Exception as e2:
        print(f"Aviso al cargar logo con Tkinter nativo: {e2}")

    return None


class App:
    def __init__(self, root):
        self.root = root
        self.root.title("DOM DIGITALIZADOR - Plataforma Integral de Digitalización")
        self.root.geometry("1200x820")
        self.root.minsize(1000, 760)
        self.root.configure(fg_color=COLOR_FONDO)

        self.base_archive_path = None
        self.doc_paths = []
        self.plano_paths = []
        self.rol_tipo_var = tk.StringVar(value="ROL")

        self.root.grid_columnconfigure(1, weight=1)
        self.root.grid_rowconfigure(0, weight=1)

        self._crear_lateral()
        self._crear_principal()

    # ------------------------------------------------------------------ UI
    def _tarjeta(self, parent):
        return ctk.CTkFrame(parent, fg_color=COLOR_TARJETA, corner_radius=8)

    def _titulo_tarjeta(self, parent, texto):
        return ctk.CTkLabel(
            parent, text=texto, font=("Segoe UI", 14, "bold"), text_color=COLOR_TEXTO
        )

    def _crear_lateral(self):
        lateral = ctk.CTkFrame(self.root, width=240, corner_radius=0, fg_color=COLOR_LATERAL)
        lateral.grid(row=0, column=0, sticky="nsew")
        lateral.pack_propagate(False)

        # Contenedor superior para el Escudo Municipal
        logo_box = ctk.CTkFrame(lateral, fg_color="transparent")
        logo_box.pack(pady=(25, 8), padx=16, fill="x")

        self.logo_img = cargar_logo(120)
        if self.logo_img is not None:
            self.lbl_logo = ctk.CTkLabel(logo_box, image=self.logo_img, text="")
            self.lbl_logo.image = self.logo_img  # Evita que el recolector de basura elimine la imagen
            self.lbl_logo.pack(pady=(0, 8))
        else:
            ctk.CTkFrame(logo_box, height=30, fg_color="transparent").pack()

        ctk.CTkLabel(
            lateral,
            text="DOM DIGITALIZADOR",
            font=("Segoe UI", 16, "bold"),
            text_color=COLOR_TITULO,
        ).pack(pady=(2, 2))

        ctk.CTkLabel(
            lateral,
            text="I. MUNICIPALIDAD DE EL TABO",
            font=("Segoe UI", 10, "bold"),
            text_color="#2B6CB0",
        ).pack(pady=(0, 2))

        ctk.CTkLabel(
            lateral,
            text="Dirección de Obras Municipales",
            font=("Segoe UI", 9),
            text_color="#555555",
        ).pack(pady=(0, 16))

        # Separador institucional
        ctk.CTkFrame(lateral, height=1, fg_color="#C8C8C8").pack(fill="x", padx=20, pady=(0, 14))

        # Cuadro informativo de estandarización
        info_frame = ctk.CTkFrame(lateral, fg_color="#E8E8E8", corner_radius=6)
        info_frame.pack(fill="x", padx=16, pady=(0, 10))
        ctk.CTkLabel(
            info_frame,
            text="Gestión y Estandarización\nde Expedientes Digitales",
            font=("Segoe UI", 9),
            text_color="#444444",
            justify="center",
        ).pack(pady=8, padx=6)

    def _crear_principal(self):
        main = ctk.CTkFrame(self.root, fg_color="transparent")
        main.grid(row=0, column=1, sticky="nsew", padx=20, pady=20)

        ctk.CTkLabel(
            main,
            text="Módulo de Digitalización de Expedientes",
            font=("Segoe UI", 22, "bold"),
            text_color=COLOR_TITULO,
        ).pack(anchor="w", pady=(0, 20))

        # ---- 1. Servidor y Usuario
        c1 = self._tarjeta(main)
        c1.pack(fill="x", pady=(0, 14))
        self._titulo_tarjeta(c1, "1. Servidor y Usuario").grid(
            row=0, column=0, columnspan=3, sticky="w", padx=16, pady=(14, 10)
        )
        ctk.CTkButton(
            c1,
            text="Seleccionar Carpeta Raíz",
            height=30,
            fg_color=COLOR_AZUL,
            hover_color=COLOR_AZUL_HOVER,
            command=self.select_base_folder,
        ).grid(row=1, column=0, sticky="w", padx=(16, 14), pady=(0, 10))
        self.base_path_label = ctk.CTkLabel(c1, text="Sin asignar", text_color=COLOR_ROJO)
        self.base_path_label.grid(row=1, column=1, sticky="w", pady=(0, 10))

        ctk.CTkLabel(c1, text="Usuario Responsable:", text_color=COLOR_TEXTO).grid(
            row=2, column=0, sticky="w", padx=16, pady=(0, 14)
        )

        self.user_combo = ctk.CTkComboBox(
            c1,
            values=USUARIOS_RESPONSABLES,
            width=220,
            height=32,
            state="readonly",
            command=self.save_current_user,
            border_width=2,
            border_color="#979DA2",
            corner_radius=6,
            fg_color="white",
            text_color=COLOR_TEXTO,
            dropdown_fg_color="white",
            dropdown_text_color=COLOR_TEXTO,
            dropdown_hover_color="#D6E8F7",
            button_color=COLOR_AZUL,
            button_hover_color=COLOR_AZUL_HOVER,
        )
        self.user_combo.grid(row=2, column=1, sticky="w", pady=(0, 14))
        ultimo = self.load_last_user()
        if ultimo in USUARIOS_RESPONSABLES:
            self.user_combo.set(ultimo)
        else:
            self.user_combo.set("Nicolás A.")
        self._hacer_combo_clicable(self.user_combo)

        # ---- 2 y 3 en una misma fila
        fila = ctk.CTkFrame(main, fg_color="transparent")
        fila.pack(fill="x", pady=(0, 14))
        fila.grid_columnconfigure(0, weight=3, uniform="col")
        fila.grid_columnconfigure(1, weight=2, uniform="col")

        # ---- 2. Identificación Territorial
        c2 = self._tarjeta(fila)
        c2.grid(row=0, column=0, sticky="nsew", padx=(0, 7))
        self._titulo_tarjeta(c2, "2. Identificación Territorial").pack(anchor="w", padx=16, pady=(14, 10))

        self.rol_entry = ctk.CTkEntry(
            c2, height=34, placeholder_text="N° de ROL (Ej: 123-45)", fg_color="white", text_color=COLOR_TEXTO
        )
        self.rol_entry.pack(fill="x", padx=16, pady=(0, 10))
        self.direccion_entry = ctk.CTkEntry(
            c2, height=34, placeholder_text="Dirección o Localidad", fg_color="white", text_color=COLOR_TEXTO
        )
        self.direccion_entry.pack(fill="x", padx=16, pady=(0, 16))

        # ---- 3. Clasificación del Trámite
        c3 = self._tarjeta(fila)
        c3.grid(row=0, column=1, sticky="nsew", padx=(7, 0))
        self._titulo_tarjeta(c3, "3. Clasificación del Trámite").pack(anchor="w", padx=16, pady=(14, 10))

        exp_fila = ctk.CTkFrame(c3, fg_color="transparent")
        exp_fila.pack(anchor="w", padx=16, pady=(0, 10))
        self.exp_num_entry = ctk.CTkEntry(
            exp_fila, width=120, height=30, placeholder_text="N° Expediente", fg_color="white", text_color=COLOR_TEXTO
        )
        self.exp_num_entry.pack(side="left", padx=(0, 10))
        self.exp_ano_entry = ctk.CTkEntry(
            exp_fila, width=80, height=30, placeholder_text="Año", fg_color="white", text_color=COLOR_TEXTO
        )
        self.exp_ano_entry.pack(side="left", padx=(0, 10))
        self.ayuda_button = ctk.CTkButton(
            exp_fila,
            text="?",
            width=30,
            height=30,
            corner_radius=15,
            font=("Segoe UI", 14, "bold"),
            fg_color=COLOR_AZUL,
            hover_color=COLOR_AZUL_HOVER,
            command=self.mostrar_lista_archivos,
        )
        self.ayuda_button.pack(side="left")

        estilo_combo = dict(
            height=32,
            state="readonly",
            fg_color=COLOR_AZUL,
            border_color=COLOR_AZUL,
            button_color=COLOR_AZUL_HOVER,
            button_hover_color=COLOR_AZUL_HOVER,
            text_color="white",
            dropdown_fg_color="white",
            dropdown_text_color=COLOR_TEXTO,
            dropdown_hover_color="#D6E8F7",
        )
        self.cat_combo = ctk.CTkComboBox(
            c3, values=list(TRAMITES_HIERARCHY.keys()), command=self.update_tramite_options, **estilo_combo
        )
        self.cat_combo.set(PLACEHOLDER_CAT)
        self.cat_combo.pack(fill="x", padx=16, pady=(0, 10))

        self.tra_combo = ctk.CTkComboBox(c3, values=[], **estilo_combo)
        self.tra_combo.set(PLACEHOLDER_TRA)
        self.tra_combo.pack(fill="x", padx=16, pady=(0, 16))

        # Todo el campo celeste (texto, fondo y flecha) funciona como botón que abre la lista.
        self._hacer_combo_clicable(self.cat_combo)
        self._hacer_combo_clicable(self.tra_combo)

        # ---- 4. Carga de Documentos
        c4 = self._tarjeta(main)
        c4.pack(fill="x", pady=(0, 14))
        self._titulo_tarjeta(c4, "4. Carga de Documentos").pack(anchor="w", padx=16, pady=(14, 4))
        ctk.CTkLabel(
            c4,
            text="💡 Tip: Mantén presionada la tecla 'Ctrl' o 'Shift' para seleccionar varios PDFs a la vez.",
            font=("Segoe UI", 10, "italic"),
            text_color="#666666",
        ).pack(anchor="w", padx=16, pady=(0, 14))

        botones = ctk.CTkFrame(c4, fg_color="transparent")
        botones.pack(anchor="w", padx=16, pady=(0, 18))
        ctk.CTkButton(
            botones,
            text="Cargar Oficios/Solicitudes (PDF)",
            height=32,
            fg_color=COLOR_VERDE,
            hover_color=COLOR_VERDE_HOVER,
            command=self.select_doc_files,
        ).pack(side="left")
        self.doc_path_label = ctk.CTkLabel(botones, text="0 seleccionados", text_color=COLOR_TEXTO)
        self.doc_path_label.pack(side="left", padx=(12, 28))
        ctk.CTkButton(
            botones,
            text="Cargar Planos (PDF)",
            height=32,
            fg_color=COLOR_VERDE,
            hover_color=COLOR_VERDE_HOVER,
            command=self.select_plano_files,
        ).pack(side="left")
        self.plano_path_label = ctk.CTkLabel(botones, text="0 seleccionados", text_color=COLOR_TEXTO)
        self.plano_path_label.pack(side="left", padx=(12, 0))

        # ---- Botón principal
        self.process_button = ctk.CTkButton(
            main,
            text="EMITIR EXPEDIENTE DIGITAL",
            height=50,
            font=("Segoe UI", 14, "bold"),
            fg_color=COLOR_AZUL,
            hover_color=COLOR_AZUL_HOVER,
            command=self.procesar,
        )
        self.process_button.pack(fill="x", pady=(6, 0))

    # ------------------------------------------------------- Preferencias
    def load_last_user(self):
        """Carga el usuario desde el JSON, o devuelve el usuario del sistema si falla."""
        if os.path.exists(CONFIG_FILE):
            try:
                with open(CONFIG_FILE, "r", encoding="utf-8") as f:
                    data = json.load(f)
                return data.get("usuario", getpass.getuser())
            except Exception:
                return getpass.getuser()
        return getpass.getuser()

    def save_current_user(self, usuario):
        """Guarda el usuario actual en el JSON."""
        try:
            with open(CONFIG_FILE, "w", encoding="utf-8") as f:
                json.dump({"usuario": usuario}, f, ensure_ascii=False, indent=2)
        except Exception as e:
            print(f"No se pudo guardar preferencia de usuario: {e}")

    # ------------------------------------------------------------ Eventos
    def _hacer_combo_clicable(self, combo):
        """Hace que un clic en cualquier parte del combo (texto, fondo o flecha) abra el menú desplegable."""
        def abrir(event=None):
            if str(combo.cget("state")) != "disabled":
                combo._open_dropdown_menu()
            return "break"

        for w in (getattr(combo, "_entry", None), getattr(combo, "_canvas", None)):
            if w is not None:
                w.bind("<Button-1>", abrir)
                try:
                    w.configure(cursor="hand2")
                except Exception:
                    pass

    def update_tramite_options(self, choice=None):
        categoria = self.cat_combo.get()
        self.tra_combo.configure(values=TRAMITES_HIERARCHY.get(categoria, []))
        self.tra_combo.set(PLACEHOLDER_TRA)

    def select_base_folder(self):
        path = filedialog.askdirectory(title="Seleccionar Carpeta Raíz (Google Drive / Unidad Compartida / Servidor DOM)")
        if path:
            self.base_archive_path = Path(path)
            texto = path if len(path) <= 60 else "…" + path[-59:]
            self.base_path_label.configure(text=texto, text_color=COLOR_VERDE_HOVER)
            # Si quedaron filas pendientes de una vez anterior (Excel estaba
            # abierto), intenta escribirlas ahora, en silencio.
            try:
                registrar_en_bitacora(self.base_archive_path)
            except Exception:
                pass

    def select_doc_files(self):
        paths = filedialog.askopenfilenames(
            title="Seleccionar OFICIOS",
            filetypes=[("Documentos", "*.pdf *.jpg *.jpeg *.png *.tif *.tiff"), ("Todos los archivos", "*.*")],
        )
        if paths:
            self.doc_paths = [Path(p) for p in paths]
            self.doc_path_label.configure(text=f"{len(self.doc_paths)} seleccionados")

    def select_plano_files(self):
        paths = filedialog.askopenfilenames(
            title="Seleccionar PLANOS",
            filetypes=[("Documentos", "*.pdf *.jpg *.jpeg *.png *.tif *.tiff"), ("Todos los archivos", "*.*")],
        )
        if paths:
            self.plano_paths = [Path(p) for p in paths]
            self.plano_path_label.configure(text=f"{len(self.plano_paths)} seleccionados")

    def mostrar_lista_archivos(self):
        """Botón '?': muestra los 'Nombre Archivo Final' (columna 10) del Excel maestro."""
        if not self.base_archive_path:
            messagebox.showwarning(
                "Carpeta raíz",
                "Primero seleccione la Carpeta Raíz (Servidor) donde está el archivo MAESTRO_DIGITALIZACION_DOM.xlsx.",
            )
            return
        excel_path = self.base_archive_path / "MAESTRO_DIGITALIZACION_DOM.xlsx"
        if not excel_path.exists():
            messagebox.showinfo(
                "Sin registros",
                "Todavía no existe el archivo MAESTRO_DIGITALIZACION_DOM.xlsx en la carpeta raíz.",
            )
            return
        try:
            nombres = leer_columna_xlsx(excel_path, HOJA_BITACORA, 10)
        except PermissionError:
            messagebox.showwarning(
                "Excel en uso",
                "No se pudo leer el Excel porque está abierto por otro usuario o programa.\n"
                "Ciérrelo e inténtelo de nuevo.",
            )
            return
        except Exception as e:
            messagebox.showerror("Error", f"No se pudo leer el Excel:\n{e}")
            return

        # La ventana de la lista tiene el mismo tamaño y posición que la ventana principal.
        self.root.update_idletasks()
        ancho, alto = self.root.winfo_width(), self.root.winfo_height()
        x, y = self.root.winfo_x(), self.root.winfo_y()

        ventana = ctk.CTkToplevel(self.root)
        ventana.title("Expedientes ya digitalizados - Nombre Archivo Final")
        ventana.geometry(f"{ancho}x{alto}+{x}+{y}")
        ventana.configure(fg_color=COLOR_FONDO)
        ventana.transient(self.root)
        ventana.after(200, lambda: (ventana.lift(), ventana.focus_force()))

        ctk.CTkLabel(
            ventana,
            text="Nombre Archivo Final",
            font=("Segoe UI", 20, "bold"),
            text_color=COLOR_TITULO,
        ).pack(anchor="w", padx=20, pady=(20, 0))
        ctk.CTkLabel(
            ventana, text=f"{len(nombres)} registros", font=("Segoe UI", 12), text_color="#555555"
        ).pack(anchor="w", padx=20, pady=(0, 10))

        cuerpo = ctk.CTkFrame(ventana, fg_color=COLOR_TARJETA, corner_radius=8)
        cuerpo.pack(fill="both", expand=True, padx=20, pady=(0, 10))
        barra = ctk.CTkScrollbar(cuerpo)
        barra.pack(side="right", fill="y", padx=(0, 4), pady=6)
        lista = tk.Listbox(
            cuerpo,
            font=("Segoe UI", 11),
            borderwidth=0,
            highlightthickness=0,
            activestyle="none",
            background=COLOR_TARJETA,
            foreground=COLOR_TEXTO,
            selectbackground=COLOR_AZUL,
            selectforeground="white",
            yscrollcommand=barra.set,
        )
        lista.pack(side="left", fill="both", expand=True, padx=(10, 0), pady=6)
        barra.configure(command=lista.yview)
        for n in nombres:
            lista.insert("end", n)

        ctk.CTkButton(
            ventana,
            text="Cerrar",
            width=120,
            height=32,
            fg_color=COLOR_AZUL,
            hover_color=COLOR_AZUL_HOVER,
            command=ventana.destroy,
        ).pack(pady=(0, 16))

    # ------------------------------------------------------------ Proceso
    def get_abrev(self, full_name):
        if full_name in ABREV_MAP:
            return ABREV_MAP[full_name]
        return "".join(w[0].upper() for w in full_name.split() if w and w[0].isalpha())[:4]

    def clean_name(self, text):
        return "".join(c for c in text.replace(" ", "-") if c.isalnum() or c == "-").upper()

    def log_to_excel(self, datos_log):
        """Registra la fila en el Excel maestro. Si el Excel está abierto (u otro
        error temporal lo bloquea), el expediente NO se ve afectado: la fila queda
        guardada en una cola de pendientes junto al Excel y se reintenta sola, sin
        interrumpir ni requerir nada del usuario más que avisarle."""
        try:
            ok, n_pendientes = registrar_en_bitacora(self.base_archive_path, datos_log)
        except Exception as e:
            messagebox.showwarning(
                "Advertencia Excel",
                f"Se guardó el expediente, pero falló el Excel.\nError: {e}\n\n"
                "Se reintentará automáticamente más adelante.",
            )
            return False

        if not ok:
            messagebox.showinfo(
                "Expediente registrado",
                "El expediente se generó correctamente.\n\n"
                "El Excel MAESTRO_DIGITALIZACION_DOM.xlsx está abierto (o bloqueado) en este "
                f"momento, así que el registro en la bitácora quedó pendiente "
                f"({n_pendientes} fila(s) en espera). Se guardará solo, automáticamente, la "
                "próxima vez que se emita un expediente o se seleccione la carpeta raíz — no "
                "hace falta hacer nada.",
            )
        return ok

    def procesar(self):
        categoria = self.cat_combo.get()
        tramite = self.tra_combo.get()
        if not all([
            self.base_archive_path,
            self.rol_entry.get().strip(),
            categoria in TRAMITES_HIERARCHY,
            tramite in TRAMITES_HIERARCHY.get(categoria, []),
        ]):
            messagebox.showerror("Error", "Faltan datos obligatorios.")
            return

        self.process_button.configure(state="disabled", text="PROCESANDO...")
        self.root.update_idletasks()

        try:
            usuario_actual = (self.user_combo.get() if hasattr(self, "user_combo") else self.user_entry.get()).strip()
            if not usuario_actual:
                usuario_actual = getpass.getuser()
            self.save_current_user(usuario_actual)

            rol = self.clean_name(self.rol_entry.get())
            cat = self.clean_name(categoria)
            tra = self.clean_name(tramite)
            exp_n = self.exp_num_entry.get().strip()
            exp_a = self.exp_ano_entry.get().strip()
            direccion = self.direccion_entry.get().strip().upper()

            ruta_final = (
                self.base_archive_path
                / CATEGORIAS_ROL[self.rol_tipo_var.get()]
                / rol
                / cat
                / tra
            )
            ruta_final.mkdir(parents=True, exist_ok=True)

            # Formato: SIGLA_NºEXPEDIENTE_ROL_AÑO_DIRECCION
            # Ej.: ON_16122_123-45_2026_AV-LAS-CRUCES-123.pdf
            abrev = self.get_abrev(tramite)
            partes_nombre = [
                abrev,
                self.clean_name(exp_n),
                rol,
                self.clean_name(exp_a),
                self.clean_name(direccion),
            ]
            nombre_base = "_".join(p for p in partes_nombre if p)
            dest_pdf = ruta_final / f"{nombre_base}.pdf"

            cont = 1
            while dest_pdf.exists():
                dest_pdf = ruta_final / f"{nombre_base}_v{cont}.pdf"
                cont += 1

            # Une los PDF en un solo archivo (primero OFICIOS, luego PLANOS).
            # Las imágenes (jpg/png/tif) no se incorporan al PDF: se copian aparte.
            todos = self.doc_paths + self.plano_paths
            pdfs = [p for p in todos if p.suffix.lower() == ".pdf"]
            sueltos = [p for p in todos if p.suffix.lower() != ".pdf"]
            pdf_unido = False
            aviso_union = None

            if pdfs:
                try:
                    unir_pdfs(pdfs, dest_pdf)
                    pdf_unido = True
                except Exception as e:
                    # No se pudo unir (p. ej. PDF con contraseña): se copian los
                    # originales tal cual y se avisa al usuario.
                    aviso_union = str(e)
                    sueltos = todos

            for i, origen in enumerate(sueltos):
                tag = "DOC" if origen in self.doc_paths else "PLANO"
                shutil.copy(
                    str(origen),
                    str(ruta_final / f"{dest_pdf.stem}_{tag}_{i + 1}{origen.suffix}"),
                )

            nombre_log = dest_pdf.name if pdf_unido else f"{nombre_base} (sin PDF unido)"

            timestamp = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            datos_fila = [
                timestamp,
                usuario_actual,
                self.rol_tipo_var.get(),
                rol,
                direccion,
                exp_n,
                exp_a,
                categoria,
                tramite,
                nombre_log,
            ]

            self.log_to_excel(datos_fila)

            if aviso_union:
                messagebox.showwarning(
                    "Expediente generado SIN unir los PDF",
                    f"No se pudieron unir los PDF:\n{aviso_union}\n\n"
                    f"Se copiaron los archivos originales por separado en:\n{ruta_final}",
                )
            else:
                messagebox.showinfo("Éxito", f"Expediente generado.\nUbicación: {ruta_final}")

            self.rol_entry.delete(0, "end")
            self.direccion_entry.delete(0, "end")
            self.exp_num_entry.delete(0, "end")
            self.doc_paths = []
            self.plano_paths = []
            self.doc_path_label.configure(text="0 seleccionados")
            self.plano_path_label.configure(text="0 seleccionados")

        except Exception as e:
            messagebox.showerror("Error Critico", f"Falló el proceso:\n{e}")
        finally:
            self.process_button.configure(state="normal", text="EMITIR EXPEDIENTE DIGITAL")


if __name__ == "__main__":
    ctk.set_appearance_mode("light")
    ctk.set_default_color_theme("blue")
    root = ctk.CTk()
    app = App(root)
    root.mainloop()
