// O servidor local da prévia não resolve os caminhos /__l5e/ do CDN de assets;
// em DEV usamos o host publicado do app, que serve os mesmos arquivos.
const DEV_ASSET_HOST = 'https://ironcrm-flow.lovable.app';

export function assetUrl(url: string): string {
  return import.meta.env.DEV ? new URL(url, DEV_ASSET_HOST).href : url;
}
