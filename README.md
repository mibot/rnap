# Aprendizaje Profundo y Reforzado: cuadernos interactivos

Sitio estático (HTML, CSS y JavaScript) con un cuaderno interactivo por tema del sílabo de la asignatura 310, Aprendizaje Profundo y Reforzado (Carrera de Ciencia de Datos e Inteligencia Artificial, Universidad de Guayaquil).

No necesita servidor de aplicaciones, base de datos, PHP ni compilación: basta con copiar la carpeta tal como está.

## Contenido

```
index.html            portada con el mapa del curso
1-1.html … 1-4.html   cuadernos de la Unidad 1
2-1.html … 2-4.html   cuadernos de la Unidad 2
ipynb/                un notebook .ipynb por cuaderno (código + ejercicios)
videos/               videos cortos (.mp4), sus portadas (.jpg) y subtítulos (.vtt)
assets/               estilos (nb.css) y utilidades de las figuras (nb.js)
vendor/               KaTeX (fórmulas) y highlight.js (código), incluidos para no depender de internet
.nojekyll             indica a GitHub Pages que sirva los archivos sin procesarlos
```

La única dependencia externa es la tipografía Literata (Google Fonts). Si la red la bloquea, la página usa Georgia y se ve bien igual.

## Licencias de terceros

- KaTeX: licencia MIT (`vendor/katex/LICENSE`).
- highlight.js: licencia BSD-3-Clause (`vendor/highlight-LICENSE`).
