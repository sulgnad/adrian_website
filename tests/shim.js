// Lets geometry.test.js run without Node, using the engine built into macOS:
// /System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc tests/shim.js geometry.js tests/geometry.test.js
globalThis.require = (name) => {
  if (name === 'node:test') return (label, fn) => {
    try { fn(); print('ok   ' + label); }
    catch (e) { print('FAIL ' + label + ': ' + e.message); }
  };
  if (name === 'node:assert/strict') return {
    ok(v, m) { if (!v) throw new Error(m || 'expected a truthy value'); },
    equal(a, b) { if (!Object.is(a, b)) throw new Error(`${a} is not ${b}`); },
  };
  return globalThis.Geometry || {};
};
