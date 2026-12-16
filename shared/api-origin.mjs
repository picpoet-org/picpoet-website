import deployment from '../deployment.json' with { type: 'json' };

export function apiOrigin(pageOrigin = globalThis.location?.origin || '') {
  return pageOrigin === deployment.websiteUrl ? deployment.apiOrigin : '';
}

export function apiURL(path) {
  return `${apiOrigin()}/web-api${path}`;
}
