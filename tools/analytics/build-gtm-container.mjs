// Writes docs/analytics/gtm-container.json, the file to load in Tag Manager (Admin > Import Container).
// GA4 only for now. The events and parameters come from the allowlist in dist/consent.mjs, so the container
// can't send anything the site doesn't allow. IDs are read from summit_config in the dataLayer.
// Run: node tools/analytics/build-gtm-container.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {EVENT_PARAMS} from '../../dist/consent.mjs';

const ACCOUNT = '6436586666';
const CONTAINER = '326998587';
const PUBLIC_ID = 'GTM-NWFKCCML';
const base = {accountId: ACCOUNT, containerId: CONTAINER};
const t = (key, value) => ({type: 'TEMPLATE', key, value});
const bool = (key, value) => ({type: 'BOOLEAN', key, value: String(value)});
const table = (key, rows) => ({type: 'LIST', key, list: rows.map(([p, v]) => ({type: 'MAP', map: [t('parameter', p), t('parameterValue', v)]}))});
const matches = (a, b) => ({type: 'MATCH_REGEX', parameter: [t('arg0', a), t('arg1', b)]});
// EEA, UK and Switzerland default to denied: with this, nothing at all is sent for those visitors.
const consentSettings = {consentStatus: 'NEEDED', consentType: {type: 'LIST', list: [{type: 'TEMPLATE', value: 'analytics_storage'}]}};

export function container() {
  const events = Object.keys(EVENT_PARAMS);
  const params = [...new Set([...Object.values(EVENT_PARAMS).flatMap((o) => Object.keys(o)), 'lead_tier', 'page_type'])].sort();
  const names = [['ga4_id', 'summit_config.ga4_id'], ['page_location', 'summit_config.page_location'], ...params.map((p) => [p, p])];
  const hasGa4 = [matches('{{DL - ga4_id}}', '^G-[A-Z0-9]+$')];
  return {
    exportFormatVersion: 2,
    exportTime: '2026-12-09 00:00:00',
    containerVersion: {
      ...base,
      path: `accounts/${ACCOUNT}/containers/${CONTAINER}/versions/0`,
      containerVersionId: '0',
      container: {...base, path: `accounts/${ACCOUNT}/containers/${CONTAINER}`, name: 'summithomeloans.com', publicId: PUBLIC_ID, usageContext: ['WEB']},
      tag: [
        {...base, tagId: '1', name: 'GA4 - Google tag', type: 'googtag',
          parameter: [t('tagId', '{{DL - ga4_id}}'), table('configSettingsTable', [
            ['page_location', '{{DL - page_location}}'],
            ['allow_google_signals', 'false'],
            ['allow_ad_personalization_signals', 'false'],
          ])],
          firingTriggerId: ['101'], tagFiringOption: 'ONCE_PER_LOAD', consentSettings},
        {...base, tagId: '2', name: 'GA4 - Site events', type: 'gaawe',
          parameter: [bool('sendEcommerceData', false), t('eventName', '{{Event}}'), t('measurementIdOverride', '{{DL - ga4_id}}'),
            table('eventSettingsTable', params.map((p) => [p, `{{DL - ${p}}}`]))],
          firingTriggerId: ['102'], tagFiringOption: 'ONCE_PER_EVENT', consentSettings},
      ],
      trigger: [
        // The site's own event, not "Initialization": the ID is guaranteed to be in the dataLayer by then.
        {...base, triggerId: '101', name: 'Site config ready', type: 'CUSTOM_EVENT', customEventFilter: [{type: 'EQUALS', parameter: [t('arg0', '{{_event}}'), t('arg1', 'summit_config')]}], filter: hasGa4},
        {...base, triggerId: '102', name: 'Allowed site events', type: 'CUSTOM_EVENT', customEventFilter: [matches('{{_event}}', `^(${events.join('|')})$`)], filter: hasGa4},
      ],
      variable: names.map(([name, key], n) => ({...base, variableId: String(201 + n), name: `DL - ${name}`, type: 'v',
        parameter: [{type: 'INTEGER', key: 'dataLayerVersion', value: '2'}, bool('setDefaultValue', false), t('name', key)]})),
      builtInVariable: [{...base, type: 'EVENT', name: 'Event'}],
    },
  };
}

export const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../docs/analytics/gtm-container.json');
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  fs.writeFileSync(OUT, JSON.stringify(container(), null, 2) + '\n');
  console.log('Wrote ' + OUT);
}
