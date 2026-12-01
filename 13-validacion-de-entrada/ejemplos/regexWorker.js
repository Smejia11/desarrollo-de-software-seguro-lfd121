// Código que corre DENTRO del worker: compila y cachea las regex, y responde a cada tarea
const { parentPort } = require('node:worker_threads');
const cache = new Map();

parentPort.on('message', ({ id, source, flags, texto }) => {
  const clave = `${flags}/${source}`;
  let re = cache.get(clave);
  if (!re) { re = new RegExp(source, flags); cache.set(clave, re); }
  parentPort.postMessage({ id, coincide: re.test(texto) });
});
