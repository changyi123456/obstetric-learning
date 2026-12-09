import settings from './entry.json';

export const ENTRY_REVISION=settings.revision;
export const ENTRY_RETIRED_ON=settings.retiredOn;

// Every visit is checked from its URL; opening a new QR never re-enables an old one.
export function hasCurrentEntry(search:string):boolean {
  const params=new URLSearchParams(search);
  return params.getAll('entry').length===1&&params.get('entry')===ENTRY_REVISION;
}

export function moduleHref(module:string):string {
  return '?'+new URLSearchParams({module,entry:ENTRY_REVISION}).toString();
}
