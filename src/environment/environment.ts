const config = (window as any).__APP_CONFIG__ ?? {};

const isProduction: boolean = config.isProduction ?? true;

const envConfig = isProduction ? config.production : config.local;

const serverUrl: string = envConfig?.serverUrl ?? '';
const serverPort: string = envConfig?.serverPort ?? '';
const apiBaseUrl: string = envConfig?.apiBaseUrl ?? '/cms_dev_api';
const mainHubUrl: string = envConfig?.hubPath ?? '/maintenanceHub';


const serverBase: string = serverUrl
  ? serverPort
    ? `${serverUrl}:${serverPort}`
    : serverUrl
  : '';

const finalApiUrl = serverBase
  ? `${serverBase}${apiBaseUrl}`
  : apiBaseUrl;

const finalHubUrl = serverBase
  ? `${serverBase}${apiBaseUrl}${mainHubUrl}`
  : `${apiBaseUrl}${mainHubUrl}`;

console.log("finalHubUrl :", finalHubUrl);

export const environment = {
  production: isProduction,
  apiBaseUrl: finalApiUrl,
  hubUrl: finalHubUrl
};
