# Rolómetro

Juego de fiesta para celulares: suenan 15 segundos de una rola y la acomodas por año en tu línea del tiempo.

## Cómo se juega

1. Alguien entra a la página, toca **Crear partida** y comparte el enlace o el código. Su celular es la bocina y tiene los controles.
2. Los demás entran desde su celular. Quien tenga una tele con navegador puede abrir `/tele` y escribir el código para ver la partida en grande.
3. Todos empiezan con una carta y 2 fichas. Gana quien junte primero 10 cartas (se puede cambiar a 5 o 7).

**Por turnos:** pones la rola, eliges en qué lugar de tu línea va y confirmas. Los demás tienen 20 segundos para retar: cada quien apuesta una ficha a otro lugar (sin fichas, es gratis). Si fallaste, todos los que le atinen se llevan la carta.

**Todos a la vez:** la misma rola para todos, y cada quien la acomoda en su propia línea.

**Fichas:** ganas una si escribes bien título y artista (perdona acentos y dedazos). Cuesta una robar o cambiar de rola, y tres comprar una carta, menos la última. Si el juego no reconoce una respuesta buena, quien tiene el control puede dar la ficha.

## Música

- **Muestras gratis:** fragmentos de 30 segundos de Deezer, o de iTunes si Deezer no responde. Sin cuenta.
- **Spotify:** quien crea la partida necesita Premium y registrar una app en el [panel de desarrolladores](https://developer.spotify.com/dashboard) con `https://TU-DIRECCION/callback` como Redirect URI. La sesión vive solo en la memoria del servidor.

## Canciones

Están en `canciones.txt`, una por renglón: `año | título | artista | categoría`. El año es el del lanzamiento original. En el juego se elige la mezcla (de todo, más en inglés o más en español), los géneros y la década, también a media partida. Cada quien puede ponerse cara con una selfie que se vuelve caricatura, y cada tantas rolas sale un minijuego de 25 segundos en el celular que da una ficha. Quien gana una carta ve bailar a su monito de cuerpo entero, con su cara de cabeza y el paso que eligió (hay 22). La página para invitar está en `/hola`: es una demo que se juega ahí mismo (una rola, la línea del tiempo, el baile y un minijuego). Tres atinadas seguidas son racha (fueguito, una ficha y el derecho a retar a alguien a un duelo de beer pong por una de sus cartas, que se ve en vivo en la tele); con 4 fichas se puede asaltar una carta ajena; desde el celular se mandan reacciones que vuelan en la tele, y al final hay premios con una imagen para compartir.

## Correrlo

`node server.js` (Node.js 18 o superior, sin dependencias) y abre <http://127.0.0.1:3115>. Pruebas: `npm test`.

Las partidas viven en memoria: si el servidor se reinicia, hay que crear otra.

El generador de códigos QR es de Kazuhiko Arase (licencia MIT). Las letras Yellowtail, Limelight, Courier Prime y Rubik traen su licencia en `public/fuentes`. Los dibujos son propios.
