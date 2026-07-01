// const apiBaseUrl = (window as any).API_BASE_URL ?? '/cms_dev_api';

// export const environment = {
//   production: true,
//   apiBaseUrl: apiBaseUrl
// };


const config = (window as any).__APP_CONFIG__ ?? {};

 // console.log('[ENV] Raw window config:', config);

const isProduction: boolean = config.isProduction ?? true;
 // console.log('[ENV] isProduction:', isProduction);

const envConfig = isProduction ? config.production : config.local;
 // console.log('[ENV] Selected envConfig:', envConfig);

const serverUrl: string = envConfig?.serverUrl ?? '';
const serverPort: string = envConfig?.serverPort ?? '';
const apiBaseUrl: string = envConfig?.apiBaseUrl ?? '/cms_dev_api';

 // console.log('[ENV] serverUrl:', serverUrl);
 // console.log('[ENV] serverPort:', serverPort);
 // console.log('[ENV] apiBaseUrl:', apiBaseUrl);

const serverBase: string = serverUrl
  ? serverPort
    ? `${serverUrl}:${serverPort}`
    : serverUrl
  : '';

 // console.log('[ENV] serverBase:', serverBase);

const finalApiUrl = serverBase
  ? `${serverBase}${apiBaseUrl}`
  : apiBaseUrl;

 // console.log('[ENV] Final API Base URL:', finalApiUrl);

export const environment = {
  production: isProduction,
  apiBaseUrl: finalApiUrl
};
