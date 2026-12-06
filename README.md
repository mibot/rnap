# Aprendizaje Profundo y Reforzado: cuadernos interactivos

Sitio estático (HTML, CSS y JavaScript) con un cuaderno interactivo por tema del sílabo de la asignatura 310, Aprendizaje Profundo y Reforzado (Carrera de Ciencia de Datos e Inteligencia Artificial, Universidad de Guayaquil).

No necesita servidor de aplicaciones, base de datos, PHP ni compilación: basta con copiar la carpeta tal como está.

## Contenido

```
index.html            portada con el mapa del curso
1-1.html … 1-4.html   cuadernos de la Unidad 1
ipynb/                un notebook .ipynb por cuaderno (código + ejercicios)
assets/               estilos (nb.css) y utilidades de las figuras (nb.js)
vendor/               KaTeX (fórmulas) y highlight.js (código), incluidos para no depender de internet
.nojekyll             indica a GitHub Pages que sirva los archivos sin procesarlos
```

La única dependencia externa es la tipografía Literata (Google Fonts). Si la red la bloquea, la página usa Georgia y se ve bien igual.

## Publicar en GitHub Pages

1. Crea un repositorio público, por ejemplo `aprendizaje-profundo`.
2. Sube **el contenido de esta carpeta a la raíz del repositorio**, no la carpeta misma. Incluye `.nojekyll`.
3. En el repositorio entra a **Settings → Pages**. En *Source* elige **Deploy from a branch**, rama **main** y carpeta **/ (root)**, y guarda.
4. En uno o dos minutos el sitio queda en `https://TU-USUARIO.github.io/aprendizaje-profundo/`.

En GitHub Pages cada cuaderno muestra además un botón **Abrir en Colab**, que abre el notebook directamente desde el repositorio. Para que funcione, la rama debe llamarse `main` y los archivos deben estar en la raíz del repositorio.

## Publicar en un servidor de la UG

1. Copia la carpeta completa al directorio público del servidor (por SFTP, FTP o el panel que use la universidad), por ejemplo `public_html/aprendizaje-profundo/`.
2. Abre `https://SERVIDOR/aprendizaje-profundo/index.html`.

El servidor solo tiene que entregar archivos estáticos. Si el notebook se abre como texto en lugar de descargarse, conviene agregar el tipo MIME `application/x-ipynb+json` para la extensión `.ipynb`. En todo caso, el enlace de descarga usa el atributo `download` y los navegadores modernos guardan el archivo de todos modos.

## Probar en tu computadora

Abre `index.html` con doble clic, o sirve la carpeta con:

```bash
python -m http.server 8000
```

y entra a `http://localhost:8000`.

## Usar en Moodle

Hay dos opciones:

- Enlazar el sitio publicado con un recurso **URL**.
- Subir el `.zip` como recurso **Archivo**, descomprimirlo dentro de Moodle y marcar `index.html` como archivo principal. Los `.ipynb` también se pueden subir aparte, como recursos o tareas.

## Licencias de terceros

- KaTeX: licencia MIT (`vendor/katex/LICENSE`).
- highlight.js: licencia BSD-3-Clause (`vendor/highlight-LICENSE`).
