# Prueba fija de piezas

Revisa que un cambio de código no mueva piezas, planchas ni herrajes sin querer. Arma siempre los mismos muebles (cocinas e islas de referencia, cada set, cada esquinero, las decisiones que cambian piezas y la demo pública), calcula su lista con el código del sitio y la compara con `referencia.json`. No usa IA, internet ni datos de clientes, y corre sola en cada pull request.

| Para | Comando |
|---|---|
| Revisar | `node pruebas/piezas.mjs` |
| Aceptar un cambio a propósito | `node pruebas/piezas.mjs --aceptar` |
| Guardar tus proyectos reales antes de un cambio | `node pruebas/piezas.mjs --proyectos CARPETA --guardar ANTES.json` |
| Compararlos después | `node pruebas/piezas.mjs --proyectos CARPETA --contra ANTES.json` |
| Casos para la prueba de precios del Worker | `node pruebas/piezas.mjs --worker SALIDA.json` |

**Los proyectos reales y sus números no van en este repositorio, que es público**: guarda `CARPETA` y `ANTES.json` fuera de él.

- No revisa precios: esa prueba está en el repositorio del Worker, que es privado.
- No revisa lo que el editor ajusta al tocar la pantalla (igualar puertas, límites de hojas, ubicar tiradores) ni el dibujo 3D.
- Que pase significa «da lo mismo que antes», no «la medida es la correcta para el taller».
