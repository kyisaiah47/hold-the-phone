import test from 'node:test';
import assert from 'node:assert/strict';
import {Selection} from '../public/selection.js';

test('only the exact reviewed location can be confirmed', () => {
  const s = new Selection();
  s.confirm();
  assert.equal(s.confirmed,null);
  s.propose(.2,.4);
  assert.equal(s.confirmed,null);
  s.confirm();
  assert.deepEqual(s.confirmed,[.2,.4]);
  assert.ok(Object.isFrozen(s.confirmed));
  s.propose(.3,.4);
  assert.equal(s.confirmed,null);
  s.confirm();
  assert.deepEqual(s.confirmed,[.3,.4]);
  s.clear();
  assert.equal(s.confirmed,null);
  assert.equal(s.preview,null);
});
test('invalid proposals discard previous approval', () => {
  for (const bad of [NaN, Infinity, -1, 1.01, null, '0']) {
    const s = new Selection();
    s.propose(.5,.5);
    s.confirm();
    s.propose(bad,.2);
    s.confirm();
    assert.equal(s.confirmed,null);
  }
});

import {focus,select} from '../public/select.js';
const item=(label,score,xmin,ymin,xmax,ymax)=>({label,score,box:{xmin,ymin,xmax,ymax}});
const object=item('object',.6,0,0,.4,.4);
const raw=(...results)=>({target:'part',results});

test('reject an indistinct whole-object match and invalid geometry',()=>{
  assert.equal(select(raw(item('part',.7,0,0,.4,.4),object)),null);
  assert.equal(select(raw(item('part',.5,.3,.3,.2,.2))),null);
  assert.equal(select(raw(item('part',.05,.1,.1,.2,.2))),null);
  assert.ok(select(raw(object,item('part',.3,.1,.1,.2,.2))));
});
test('require one clear object',()=>{
  assert.equal(focus(raw()),null);
  assert.equal(focus(raw(item('object',.06,0,0,.4,.4))),null);
  assert.equal(focus(raw(object,item('object',.5,.5,.5,.9,.9))),null);
  assert.ok(focus(raw(object,item('object',.5,0,0,.41,.4))));
});
