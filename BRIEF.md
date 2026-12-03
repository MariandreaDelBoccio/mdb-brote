# BROTE

Marca ficticia de café de especialidad por suscripción. Pieza 09: herramienta de analítica en la que el recorrido del cliente es una línea de metro en directo. Se ve dónde se atasca la gente, cuánto dinero se pierde y qué pasa al aplicar cada solución.

## Promesa

No es un dashboard. Es un aviso de servicio: qué estación tiene retraso, cuánto cuesta y qué desvío lo arregla.

## Flujo

1. **Aviso de servicio.** El titular explica el día en una frase: "Día 22: de cada 100 personas que llegan a pagar, se pierden 45. Son 398 € de nuevas suscripciones al día."
2. **La línea.** Web → Cata → Plan → Pago → Suscripción. Cada punto es una visita. En Pago la gente se amontona, la estación parpadea en rojo y los que abandonan caen por la vía.
3. **Causa probable.** Al pulsar la estación Pago (o el enlace del aviso) aparece la evidencia: la conversión en iOS es del 1,8 %, frente al 3,4 % en Android, y Apple Pay falla en el 38 % de los intentos.
4. **Desvíos.** Son tres acciones ordenadas por € al mes. Al activarlas cambia la línea:
   - *Arreglar Apple Pay* despeja el atasco y la estación pasa a verde.
   - *Pausa en vez de baja* abre una vía verde por la que vuelven 4 de cada 10 bajas.
   - *Campaña Etiopía Guji* añade una línea amarilla que lleva más gente a la Cata.
5. **Rebobinar.** El "Día 22" del titular se arrastra (o se mueve con las flechas), y el horario del mes también permite elegir un día. Cambian a la vez el aviso, la línea y las cifras.

## Qué demuestra

Producto y datos, no solo interfaz. Un único modelo (`src/model.ts`) genera todas las cifras: titular, contadores por estación, € de cada desvío, conversión y MRR. Por eso cuadran entre sí (36 altas sobre 1.624 visitas = 2,2 %). La animación es un sistema de partículas en canvas que lee ese modelo en cada fotograma. Las estaciones, las etiquetas y los controles son SVG y HTML accesibles.

## Paleta

| Nombre | Hex | Uso |
| --- | --- | --- |
| Midnight enamel | `#0B1A33` | Fondo |
| Panel | `#122445` | Desvíos, evidencia, horario |
| Rule | `#1E3358` | Líneas finas, retícula del plano |
| Porcelain | `#F4F1EA` | Texto, estaciones, visitas |
| Cobalt | `#3D8BFF` | Línea principal |
| Amber | `#F2C94C` | Día arrastrable, línea de campaña |
| Scarlet | `#E85D4C` | Retraso, abandonos, bajas |
| Green | `#7DDB8A` | Servicio normal, vía de pausa, € recuperados |

## Tipografía

- UI y titular: IBM Plex Sans
- Cifras y señalética: IBM Plex Mono

## Dirección

Señalética de transporte público: un plano de metro sobre esmalte azul medianoche, ángulos de 45° y 90°, avisos de servicio con barra lateral y un horario del mes en lugar de un gráfico de líneas. Nada de tarjetas de KPI, píldoras ni negro con lima.

## Caso de estudio

### Problema
Los dashboards de suscripción son paredes de tarjetas con KPIs y sparklines. Muestran que la conversión ha caído, pero no dónde, ni cuánto cuesta, ni qué hacer. Además, todos parecen la misma plantilla.

### Decisión de diseño
La primera versión de Brote cayó en eso: negro, lima, cuatro tarjetas de KPI y pestañas, justo lo que el brief pedía evitar. Se descartó y se rehízo con una sola metáfora: el recorrido del cliente es una línea de metro. Así el problema se ve en lugar de leerse en un número rojo: la gente se amontona en Pago y cae de la línea. Las acciones son desvíos que cambian la vía delante del usuario y se miden en € al mes. El titular hace de control: se arrastra el día dentro de la frase, al estilo de los *explorable explanations*. Se quitaron las pestañas, la tabla de orígenes y el feed de eventos: una sola pantalla que se entiende en 10 segundos.

### Decisión técnica
Hay tres capas superpuestas con el mismo sistema de coordenadas: SVG para las vías, canvas para las partículas y SVG para estaciones y etiquetas. La geometría se define una vez en horizontal. En móvil se transpone y se refleja para que la línea sea vertical sin que la línea de campaña ni las vías auxiliares choquen con las etiquetas. Cada partícula recorre una polilínea y, al llegar a una estación, decide si sigue o abandona según la tasa de paso del modelo para ese día y esos desvíos. El atasco se consigue frenando las partículas en la segunda mitad del tramo Plan → Pago. El bucle de animación lee el estado de React desde un ref, así que cambiar de día o activar un desvío no reinicia la simulación. Con `prefers-reduced-motion` baja la densidad y se apagan las animaciones CSS.

### Por qué una plantilla no puede
Ninguna plantilla de dashboard convierte el embudo en un sistema vivo donde se ve el atasco, se activa la solución y la vía cambia mientras el titular recalcula los euros.

### Métricas objetivo
Entender el problema en menos de 10 s sin instrucciones; 60 fps con ~1.000 partículas en un portátil de gama media; sin scroll horizontal a 390 px. El JS de producción ocupa unos 77 kB gzip, sin dependencias aparte de React.

### Límites conocidos
- Los datos son sintéticos y el modelo es deliberadamente simple: tasas de paso fijas por estación y un retraso del día 17 al 22.
- El flujo visual de partículas suaviza las primeras estaciones para que se lean (no es proporcional 1:1), aunque las cifras sí lo son.
- No hay datos ni conexión reales con una tienda.

## Versión anterior

La versión dashboard (negro + lima, tarjetas de KPI) está archivada en `projects/_archive/09-brote-dashboard/`.
