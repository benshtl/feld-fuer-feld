import { pieceSvg } from '../src/ui/pieces';
import fs from 'node:fs';
const types = ['k','q','r','b','n','p'] as const;
const sq = 120;
let body = '';
const colors = [['#ede6d3','#7c9d84'],['#ede6d3','#7c9d84']];
// Zeile 1: Weiß auf hell/dunkel abwechselnd, Zeile 2: Schwarz
['w','b'].forEach((c, row) => {
  types.forEach((t, i) => {
    const light = (i + row) % 2 === 0;
    body += `<rect x="${i*sq}" y="${row*sq}" width="${sq}" height="${sq}" fill="${light ? '#ede6d3' : '#7c9d84'}"/>`;
    const svg = pieceSvg(c as any, t).replace('<svg ', `<svg x="${i*sq}" y="${row*sq}" width="${sq}" height="${sq}" `);
    body += svg;
  });
});
// kleine Version (45 px) darunter
['w','b'].forEach((c, row) => {
  types.forEach((t, i) => {
    const s2 = 45;
    const light = (i + row + 1) % 2 === 0;
    body += `<rect x="${i*s2}" y="${2*sq + 10 + row*s2}" width="${s2}" height="${s2}" fill="${light ? '#ede6d3' : '#7c9d84'}"/>`;
    body += pieceSvg(c as any, t).replace('<svg ', `<svg x="${i*s2}" y="${2*sq + 10 + row*s2}" width="${s2}" height="${s2}" `);
  });
});
const out = `<svg xmlns="http://www.w3.org/2000/svg" width="${6*sq}" height="${2*sq + 110}"><rect width="100%" height="100%" fill="#fff"/>${body}</svg>`;
fs.writeFileSync('/home/claude/preview/pieces.svg', out);
