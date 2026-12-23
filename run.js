// JSON adapter for one anonymous submission. Read code and inputs on stdin.
'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const {source, inputs} = JSON.parse(fs.readFileSync(0, 'utf8'));
let program;
try {
  program = new vm.Script(source);
} catch {
  process.stdout.write(JSON.stringify(inputs.map(() => ({error: 'syntax'}))));
  process.exitCode = 0;
}
function run(input) {
  const context = vm.createContext(Object.create(null), {
    codeGeneration: {strings: false, wasm: false}, microtaskMode: 'afterEvaluate'
  });
  try {
    program.runInContext(context, {timeout: 1000});
    const call = 'JSON.stringify(solve(' + JSON.stringify(input) + '))';
    const value = vm.runInContext(call, context, {timeout: 1000});
    return typeof value === 'string' ? {actual: JSON.parse(value)} : {error: 'non-JSON'};
  } catch (err) {
    return {error: err.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT' ? 'timeout' : 'exception'};
  }
}
if (program) process.stdout.write(JSON.stringify(inputs.map(run)));
