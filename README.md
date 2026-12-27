# Morning 20

Rutina diaria de calistenia de 20 minutos con 16 ejercicios y cuatro estilos visuales. Se importó la versión 5 de Sites (ab29ff0a61245bbfe2bea63b95c80bdb7aa543d8), incluidas las ilustraciones 2D actualizadas de gato-vaca, círculos de cadera, rodillas alternas y dead bug.

## Desarrollo

Edita directamente los archivos de `dist/`. Es el código fuente de la web. No borres esa carpeta al limpiar el proyecto. Para probarla, ejecuta `npx --yes serve dist` desde la raíz y abre la dirección indicada. El reproductor necesita HTTP para cargar los GIF.

## Vercel

Con la rama main subida a GitHub, importa RamonBoza/Morning20 en Vercel. Usa la raíz del repositorio y el preset Other. El archivo vercel.json selecciona dist como directorio de salida. No hay compilación, dependencias de producción ni variables de entorno.

Comprueba el temporizador, el cambio de estilo y la guía de la rutina. Las preferencias se guardan en localStorage y se configuran de nuevo al cambiar de dominio.
