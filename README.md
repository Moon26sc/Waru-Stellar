# Waru

Plataforma dMRV de eficiencia hídrica y micro-pagos programables sobre Stellar (Soroban), diseñada para la agricultura en zonas áridas de Ica y Chincha, Perú.

Inspirada en los sistemas hidráulicos ancestrales Waru Waru, Waru conecta lecturas de humedad del suelo con bóvedas corporativas inteligentes. Cuando un productor riega dentro del rango óptimo y ahorra agua frente a su línea base, el contrato inteligente liquida un micro-pago en segundos y registra una huella criptográfica SHA-256 on-chain para auditorías de Certificado Azul y reportes ESG.

## Enlaces y contrato desplegado

- **Aplicación web:** https://waru-stellar.vercel.app
- **API Oráculo:** https://waru-backend.onrender.com
- **Video demo (2 min):** https://youtu.be/FisrxYQB_Mg?si=6eNHUWFC_8EQPncP
- **Explorador del contrato:** https://stellar.expert/explorer/testnet/contract/CBUISZFACCGUNSN4GOJ42OE6TUDVURWSXJT4AY7GZGBO5D35SBET3XRP
- **Red:** Stellar Testnet
- **Contract ID (WaruVault):** `CBUISZFACCGUNSN4GOJ42OE6TUDVURWSXJT4AY7GZGBO5D35SBET3XRP`
- **Token SAC (XLM Testnet):** `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`

*Nota para evaluadores: el backend opera en una instancia gratuita de Render. Si estuvo inactivo más de 15 minutos, la primera petición puede tardar entre 40 y 50 segundos en despertar; luego responde con normalidad.*

## Problema y solución

En valles agroexportadores con alto estrés hídrico, los pequeños agricultores no reciben incentivos directos por evitar el sobrerriego. Al mismo tiempo, las empresas que patrocinan programas de reducción de huella hídrica enfrentan auditorías manuales costosas, lentas y expuestas al greenwashing.

Waru resuelve ambos lados del problema mediante tres mecanismos:

1. **Validación hídrica determinística:** el motor dMRV contrasta la humedad del suelo y los litros aplicados frente al rango óptimo del cultivo. El riego eficiente habilita el pago; el sobrerriego o el estrés hídrico se registran sin liberar fondos.
2. **Liquidación programable en Soroban:** el contrato `WaruVault` custodia los fondos del patrocinador y ejecuta micro-pagos directos con comisiones menores a $0.01 y confirmación en aproximadamente 5 segundos.
3. **Auditoría pública con privacidad:** cada hito aprobado guarda on-chain únicamente el código de parcela, los litros ahorrados, el monto pagado y el hash SHA-256 de la evidencia.

## Arquitectura y privacidad

El sistema separa la operación privada de la verificación pública en cuatro capas:

1. **Frontend en Vercel** (React y Tailwind v4): expone los portales aislados de Agricultor y Patrocinador, además de la conexión con Freighter Wallet para firmar depósitos directos al contrato (`fund_vault`).
2. **Backend Oráculo en Render** (Node.js, Express y TypeScript): recibe la telemetría, ejecuta la validación dMRV determinística, genera el hash SHA-256 y solicita la liquidación al contrato (`record_and_payout`).
3. **Base de datos off-chain en Neon** (PostgreSQL): almacena las tablas `plots`, `telemetry_readings` y `milestones` con aislamiento por sesión, protegiendo datos personales, lecturas detalladas y presupuestos corporativos.
4. **Contrato Soroban en Stellar Testnet** (`WaruVault`): mantiene el saldo de la bóveda, el volumen total de litros ahorrados, el conteo de hitos y las pruebas de liquidación verificables en Stellar Expert.

## Diseño por roles

Desde una portada con métricas leídas en vivo desde Stellar Testnet, la plataforma divide el acceso en dos portales independientes:

### Portal Agricultor
Pensado para uso móvil en campo, con alto contraste, lenguaje cotidiano sin jerga cripto y referencia orientativa en soles. Incluye un medidor horizontal de humedad (Seco, Óptimo, Exceso), una secuencia de confirmación en 3 pasos para acompañar la finalidad de Stellar y un comprobante estilo bancario que mantiene los datos técnicos (hash SHA-256 y enlace a Stellar Expert) dentro de un desplegable opcional. El simulador de sensor IoT vive en un cajón flotante separado para pruebas y demostración.

### Portal Patrocinador B2B
Orientado a equipos de sostenibilidad y auditoría. Muestra una franja financiera unificada con barra de ejecución del fondo, conexión con Freighter Wallet para fondear `WaruVault` y un Libro de Auditoría Hídrica con filtros por estado, enlaces directos a Stellar Expert y exportación a CSV lista para Certificado Azul.

## Guía rápida para evaluadores

No es necesario instalar una billetera para recorrer el flujo principal:

1. Abre https://waru-stellar.vercel.app y comprueba en la portada los litros verificados, bonos pagados y saldo disponible leídos desde Testnet.
2. Entra como agricultor (`Carlos Mendoza · ICA-PARC-01`), abre el botón flotante **Simulador IoT · Demo**, elige **Riego óptimo** y registra el ciclo. Al finalizar, despliega **Ver respaldo técnico** para revisar la transacción en Stellar Expert.
3. En el mismo simulador, selecciona **Sobrerriego** y envía la lectura para verificar que queda registrada como rechazada sin descontar fondos de la bóveda.
4. Sal de la sesión e ingresa como **AgroExportadora Ica S.A.** Recarga la página para comprobar la persistencia en PostgreSQL, descarga el reporte CSV y, si tienes Freighter Wallet en Testnet, conecta tu cuenta para ejecutar un depósito en **Fondear bóveda**.

## Stack tecnológico y estructura

El monorepo se organiza en tres carpetas principales:

- `contracts/` — Contrato inteligente `WaruVault` en Rust (`soroban-sdk`, Stellar CLI v30) con pruebas unitarias y soporte para el token SAC nativo de XLM en Testnet.
- `backend/` — API Oráculo en Node.js, Express, TypeScript, `@stellar/stellar-sdk` y PostgreSQL (`pg`). Los resúmenes agronómicos funcionan de forma nativa con plantillas locales y admiten `GEMINI_API_KEY` de manera opcional.
- `frontend/` — Aplicación en React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons y `@stellar/freighter-api`.

## Ejecución local

Requisitos previos: Node.js 20 o superior. Para compilar o correr pruebas del contrato se requiere Rust, el target `wasm32-unknown-unknown` y Stellar CLI.

### Contrato inteligente

```bash
cd contracts
cargo test
```

### Backend Oráculo

Crea `backend/.env` con las siguientes variables (si dejas `DATABASE_URL` vacío, el servidor arranca en modo memoria para pruebas rápidas):

```env
PORT=4000
STELLAR_RPC_URL=[https://soroban-testnet.stellar.org](https://soroban-testnet.stellar.org)
WARU_CONTRACT_ID=CBUISZFACCGUNSN4GOJ42OE6TUDVURWSXJT4AY7GZGBO5D35SBET3XRP
WARU_TOKEN_ID=CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC
ADMIN_SECRET_KEY=S...
DEFAULT_FARMER_WALLET=G...
DATABASE_URL=postgresql://usuario:password@host/db?sslmode=require
```

```bash
cd backend
npm install
npm run dev
```

### Frontend Web

Copia `frontend/.env.example` a `frontend/.env` y verifica estas variables:

```env
VITE_API_URL=http://localhost:4000
VITE_CONTRACT_ID=CBUISZFACCGUNSN4GOJ42OE6TUDVURWSXJT4AY7GZGBO5D35SBET3XRP
VITE_STELLAR_RPC_URL=[https://soroban-testnet.stellar.org](https://soroban-testnet.stellar.org)
```

```bash
cd frontend
npm install
npm run dev
```

La aplicación quedará disponible en `http://localhost:5173`.

## Roadmap

- **Liquidación en USDC (Mainnet):** migrar la bóveda a USDC en Stellar Mainnet con integración de off-ramp local para retiro a billeteras móviles peruanas.
- **Ingesta IoT en campo:** conectar nodos ESP32 con sensores capacitivos de humedad y caudalímetros vía MQTT o LoRaWAN con firma desde el dispositivo.
- **Acceso sin fricción:** incorporar Passkeys y cuentas inteligentes para que el agricultor opere sin frases semilla.
- **Reportes ANA:** estandarizar la emisión de constancias trimestrales compatibles con auditorías del Certificado Azul.

## Equipo

## Equipo

- Mayra Saravia Camacuari — Smart Contracts y Full-Stack — [GitHub](https://github.com/Moon26sc) · [LinkedIn](https://www.linkedin.com/in/mayra-saravia-camacuari-42040821a/)


Proyecto desarrollado para Stellar Codember Perú 2026.