// Leave the issue title, assignee, description and API response out of the clipboard.
export function issueLink(site, key, sample = false) {
  if (sample)
    return key === 'WEB-142' ? 'https://faro.example.invalid/browse/WEB-142' : '';
  if (typeof site !== 'string' || typeof key !== 'string' ||
      !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.atlassian\.net$/.test(site) ||
      !/^[A-Z][A-Z0-9_]{0,62}-[1-9]\d{0,15}$/.test(key))
    return '';
  return 'https://' + site + '/browse/' + key;
}
