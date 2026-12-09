import {describe,expect,it} from 'vitest';
import {MODULES,resolveModule} from './modules';
import {ENTRY_REVISION,hasCurrentEntry,moduleHref} from './entry';

describe('QR entry replacement',()=>{
 it('stops all previous entry forms, including root, curve and release bookmarks',()=>{
  for(const search of ['', '?module=all','?module=palpation',...MODULES.flatMap(m=>[
   `?module=${m.id}`,`?module=${m.id}&release=dcff8e1`,
   `?module=${m.id}&view=curves&case=room-c`,`?module=${m.id}&entry=20261102`,
  ])])expect(hasCurrentEntry(search)).toBe(false);
 });
 it('accepts the three new entries and the new index without changing their module identities',()=>{
  for(const id of ['all',...MODULES.map(m=>m.id)]){
   const href=moduleHref(id),params=new URLSearchParams(href);
   expect(hasCurrentEntry(href)).toBe(true);expect(params.get('entry')).toBe(ENTRY_REVISION);
   expect(resolveModule(params.get('module'))).toBe(id);
  }
  expect(hasCurrentEntry(moduleHref('fetal-heart-rate')+'&view=curves&case=room-c')).toBe(true);
 });
 it('rejects empty, modified or ambiguous editions even when a valid entry is also supplied',()=>{
  for(const value of ['',ENTRY_REVISION+'x','20261206'])expect(hasCurrentEntry(`?module=fetal-position&entry=${value}`)).toBe(false);
  expect(hasCurrentEntry(moduleHref('fetal-position')+'&entry=old')).toBe(false);
  expect(hasCurrentEntry('?entry=old&entry='+ENTRY_REVISION)).toBe(false);
 });
 it('leaves old links retired after a new link has been opened',()=>{
  expect(hasCurrentEntry(moduleHref('birth-mechanism'))).toBe(true);
  expect(hasCurrentEntry('?module=birth-mechanism')).toBe(false);
 });
});
