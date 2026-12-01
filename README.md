# Análisis de acciones con N8N, Qwen y Ollama corriendo en local

Laboratorio educativo para consultar precios de acciones, calcular indicadores técnicos y explorar los resultados mediante gráficos y un chat local.

> Este proyecto es educativo y no ofrece recomendaciones de inversión.

## Componentes

- **n8n** coordina la ingesta de precios, el cálculo de indicadores y las consultas de la web.
- **PostgreSQL** conserva precios OHLCV e indicadores.
- **Ollama** sirve el modelo local **Qwen 3.5:9b** para explicar los datos.
- **Web** muestra gráficos de cierre, SMA y volumen, y ofrece un chat con respuestas Markdown.
- **Alpha Vantage** proporciona precios diarios.

## Flujos de n8n

### N8N-Finanzas

Consulta la lista configurada (AAPL, MSFT y ORCL) de manera secuencial, normaliza precios diarios, los guarda en PostgreSQL con upsert y calcula SMA 20/50, MACD, señal, histograma y RSI 14. Incluye un disparador manual; esta exportación no configura un horario automático. Una espera entre símbolos ayuda a respetar los límites de la API.

### N8N-Web

- **Chat:** recibe símbolo y pregunta por `POST /webhook/stock-chat`, lee datos recientes de PostgreSQL, prepara contexto y consulta Ollama.
- **Gráficos:** responde a `GET /webhook/stock-chart?symbol=AAPL` con precios e indicadores para la interfaz.

## Cruces MACD y visualización

N8N-Finanzas revisa el histórico disponible, registra cruces alcistas y bajistas del MACD en `technical_signals` y evita duplicados por símbolo, fecha y tipo. N8N-Web expone esos registros mediante `GET /webhook/stock-signals?symbol=AAPL`.

Al abrir la página se cargan los gráficos de cierre, volumen y MACD, junto con las señales guardadas para el símbolo seleccionado.

## Capturas

### Web: gráficos de precio y MACD (parte superior)

![Parte superior de la interfaz](capturas/Chat-Web-1.png)

### Web: señales y chat (parte inferior)

![Parte inferior de la interfaz](capturas/Chat-Web-2.png)

### Flujo de actualización de precios e indicadores

![N8N-Finanzas](capturas/N8N-Finanzas.png)

### Flujo de chat y datos para gráficos

![N8N-Web](capturas/N8N-Web.png)

## Inicio local

1. Copiá `.env.example` como `.env` y completá valores locales únicos para PostgreSQL y `N8N_ENCRYPTION_KEY`.
2. Iniciá los servicios con `docker compose up -d`.
3. Descargá el modelo en el servicio de Ollama: `docker compose exec ollama ollama pull qwen3.5:9b`.
4. Importá los archivos de `workflows/` en n8n y configurá las credenciales de PostgreSQL y Alpha Vantage.
5. Revisá las URLs de webhooks en la configuración de la web si tu entorno usa direcciones distintas.

La web queda en `http://localhost:8080` y n8n en `http://localhost:5678`. PostgreSQL se publica en el puerto local configurado en Compose. Ollama se usa desde la red interna de Docker.

## Cuota de Alpha Vantage

El plan gratuito de Alpha Vantage tiene límites de solicitudes. El flujo consulta tres símbolos en cada ejecución; las ejecuciones manuales adicionales también consumen cuota. Verificá los límites vigentes de tu cuenta antes de aumentar la lista o frecuencia.

## Estructura

- `capturas/`: imágenes de la web y los workflows.
- `postgres/init/`: esquema inicial de la base de datos.
- `web/`: aplicación FastAPI e interfaz estática.
- `workflows/`: exportaciones sanitizadas de n8n.
- `.env.example`: plantilla sin credenciales.

## Seguridad

No publiques `.env`, claves de API, contraseñas, claves de cifrado de n8n ni exportaciones con credenciales o datos de ejecución. Los workflows compartidos se revisaron para eliminar referencias de credenciales y datos fijados. La clave de Alpha Vantage se debe guardar como credencial dentro de n8n.

## Licencia

MIT. Consultá [LICENSE](LICENSE).
