#!/usr/bin/env node
/* Makes worker/chatgpt.js: one file to paste into Cloudflare, holding the food tables, the plate drawing,
   the picture frame and the MCP server. Run after tools/build-site.js:   node tools/mcp/build.js */
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..'), rd = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const foods = rd('foods.js').replace(/^\/\*[\s\S]*?\*\/\n/, ''), plate = rd('tools/mcp/plate-flat.js'), N = Math.floor(require(path.join(R, 'foods.js')).DISHES.length / 10) * 10, FLAGS = require('../src/flags.js');
/* An assistant shows the plate inside its own page, where pictures from another address may be blocked: here the
   food is drawn, not photographed (plate-flat.js), so the plugin needs nothing from outside. */
const defs = rd('tools/mcp/plate-defs.svg').trim();
const out = `// dietai-chatgpt: Cloudflare Worker, the Diet AI plugin's MCP server for ChatGPT and other assistants.
// Built by tools/mcp/build.js. Do not edit here: change tools/mcp/server.js, tools/mcp/widget.html or the food tables.
// It keeps no database, sets no cookies and logs nothing about a request.
const HOLD = {};
(function () { const module = { exports: {} };
${foods.replace("(typeof window!=='undefined'?window:this)", '(HOLD)').replace("if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.FOOD=API;", 'root.FOOD=API;')}
})();
const F = HOLD.FOOD;
const DEFS = ${JSON.stringify(defs)};
const WIDGET = ${JSON.stringify(rd('tools/mcp/widget.html'))};
const plateSVG = (function () { function esc(s) { return String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'); }
${plate}
return plateSVG; })();
${rd('tools/mcp/server.js').replace(/\{\{DISHES\}\}/g, N).replace(/\/\*flag:(\w+)\*\/false/g, (m, k) => String(Boolean(FLAGS[k])))}`;
fs.writeFileSync(path.join(R, 'worker', 'chatgpt.js'), out);
console.log('worker/chatgpt.js', Math.round(out.length / 1024) + ' KB');
