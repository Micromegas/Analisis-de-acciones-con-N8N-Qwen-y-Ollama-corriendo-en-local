# An�lisis de acciones con N8N, Qwen y Ollama corriendo en local

Laboratorio educativo para consultar precios de acciones, calcular indicadores t�cnicos y explorar los resultados mediante gr�ficos y un chat local.

> Este proyecto es educativo y no ofrece recomendaciones de inversi�n.

## Componentes

- **n8n** coordina la ingesta de precios, el c�lculo de indicadores y las consultas de la web.
- **PostgreSQL** conserva precios OHLCV e indicadores.
- **Ollama** sirve el modelo local **Qwen 3.5:9b** para explicar los datos.
- **Web** muestra gr�ficos de cierre, SMA y volumen, y ofrece un chat con respuestas Markdown.
- **Alpha Vantage** proporciona precios diarios.

## Flujos de n8n

### N8N-Finanzas

Consulta la lista configurada (AAPL, MSFT y ORCL) de manera secuencial, normaliza precios diarios, los guarda en PostgreSQL con upsert y calcula SMA 20/50, MACD, se�al, histograma y RSI 14. Incluye un disparador manual; esta exportaci�n no configura un horario autom�tico. Una espera entre s�mbolos ayuda a respetar los l�mites de la API.

### N8N-Web

- **Chat:** recibe s�mbolo y pregunta por `POST /webhook/stock-chat`, lee datos recientes de PostgreSQL, prepara contexto y consulta Ollama.
- **Gr�ficos:** responde a `GET /webhook/stock-chart?symbol=AAPL` con precios e indicadores para la interfaz.

## Capturas

### Web: gr�ficos y chat

![Interfaz web](capturas/Chat-Web.png)

### Flujo de actualizaci�n de precios e indicadores

![N8N-Finanzas](capturas/N8N-Finanzas.png)

### Flujo de chat y datos para gr�ficos

![N8N-Web](capturas/N8N-Web.png)

## Inicio local

1. Copi� `.env.example` como `.env` y complet� valores locales �nicos para PostgreSQL y `N8N_ENCRYPTION_KEY`.
2. Inici� los servicios con `docker compose up -d`.
3. Descarg� el modelo en el servicio de Ollama: `docker compose exec ollama ollama pull qwen3.5:9b`.
4. Import� los archivos de `workflows/` en n8n y configur� las credenciales de PostgreSQL y Alpha Vantage.
5. Revis� las URLs de webhooks en la configuraci�n de la web si tu entorno usa direcciones distintas.

La web queda en `http://localhost:8080` y n8n en `http://localhost:5678`. PostgreSQL se publica en el puerto local configurado en Compose. Ollama se usa desde la red interna de Docker.

## Cuota de Alpha Vantage

El plan gratuito de Alpha Vantage tiene l�mites de solicitudes. El flujo consulta tres s�mbolos en cada ejecuci�n; las ejecuciones manuales adicionales tambi�n consumen cuota. Verific� los l�mites vigentes de tu cuenta antes de aumentar la lista o frecuencia.

## Estructura

- `capturas/`: im�genes de la web y los workflows.
- `postgres/init/`: esquema inicial de la base de datos.
- `web/`: aplicaci�n FastAPI e interfaz est�tica.
- `workflows/`: exportaciones sanitizadas de n8n.
- `.env.example`: plantilla sin credenciales.

## Seguridad

No publiques `.env`, claves de API, contrase�as, claves de cifrado de n8n ni exportaciones con credenciales o datos de ejecuci�n. Los workflows compartidos se revisaron para eliminar referencias de credenciales y datos fijados. La clave de Alpha Vantage se debe guardar como credencial dentro de n8n.

## Licencia

MIT. Consult� [LICENSE](LICENSE).

