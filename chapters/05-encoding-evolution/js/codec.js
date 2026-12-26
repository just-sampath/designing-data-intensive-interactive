/* Encoders and decoders used by every bench on the site. No DOM in here.
   A "segment" is a run of bytes with one meaning:
   { b: [bytes], role: 'syntax'|'name'|'type'|'length'|'value', field, label, note } */
(function (root, make) {
  var api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Codec = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var enc = new TextEncoder();
  function utf8(s) { return Array.from(enc.encode(String(s))); }
  function text(bytes) { return new TextDecoder('utf-8').decode(new Uint8Array(bytes)); }
  function hex(n) { return (n < 16 ? '0' : '') + n.toString(16); }
  function flat(segs) { return segs.reduce(function (a, s) { return a.concat(s.b); }, []); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  /* ---------- varints ---------- */
  function varint(v) {
    var n = BigInt.asUintN(64, BigInt(v)), out = [];
    do {
      var low = Number(n & 127n);
      n >>= 7n;
      out.push(n > 0n ? low | 128 : low);
    } while (n > 0n);
    return out;
  }
  function readVarint(bytes, at) {
    var n = 0n, shift = 0n, i = at;
    for (;;) {
      if (i >= bytes.length) throw new Error('ran out of bytes in the middle of a number');
      if (i - at > 9) throw new Error('number never ends');
      var b = bytes[i++];
      n |= BigInt(b & 127) << shift;
      shift += 7n;
      if (!(b & 128)) return { n: BigInt.asUintN(64, n), next: i };
    }
  }
  function zigzag(v) { var n = BigInt(v); return n >= 0n ? n * 2n : -n * 2n - 1n; }
  function unzigzag(u) { return u & 1n ? -(u + 1n) / 2n : u / 2n; }

  /* ---------- the sample record's shape ---------- */
  var SHORT = { id: 'id', recipient: 'recipient', grams: 'grams', fragile: 'fragile', contents: 'contents', note: 'note' };
  var LONG = { id: 'parcelIdentifier', recipient: 'recipientFullName', grams: 'weightInGrams', fragile: 'handleAsFragile', contents: 'declaredContents', note: 'noteForTheCourier' };

  /* ---------- JSON and XML ---------- */
  function json(rec, names) {
    names = names || SHORT;
    var out = [{ b: [123], role: 'syntax', label: '{', note: 'Opens the object.' }];
    var keys = Object.keys(rec);
    keys.forEach(function (k, i) {
      var nm = names[k] || k;
      if (i) out.push({ b: [44], role: 'syntax', label: ',', note: 'Separates one field from the next.' });
      out.push({ b: utf8(JSON.stringify(nm)), role: 'name', field: k, label: '"' + nm + '"', note: 'The field name, spelled out with quotes. Every single record carries it again.' });
      out.push({ b: [58], role: 'syntax', field: k, label: ':', note: 'Separates the name from its value.' });
      var v = rec[k];
      if (Array.isArray(v)) {
        out.push({ b: [91], role: 'syntax', field: k, label: '[', note: 'Opens the list.' });
        v.forEach(function (x, j) {
          if (j) out.push({ b: [44], role: 'syntax', field: k, label: ',', note: 'Separates list items.' });
          out.push({ b: utf8(JSON.stringify(x)), role: 'value', field: k, label: JSON.stringify(x), note: 'A list item as quoted text.' });
        });
        out.push({ b: [93], role: 'syntax', field: k, label: ']', note: 'Closes the list.' });
      } else {
        var why = typeof v === 'string' ? 'The quotes mark this as a string. A quote inside it would need escaping.'
          : typeof v === 'number' ? 'A number written as decimal digits, one byte per digit. Nothing says whether it is an integer or how big it may get.'
            : v === null ? 'No value, spelled out in four letters.' : 'True or false, spelled out in letters.';
        out.push({ b: utf8(JSON.stringify(v)), role: 'value', field: k, label: JSON.stringify(v), note: why });
      }
    });
    out.push({ b: [125], role: 'syntax', label: '}', note: 'Closes the object.' });
    return out;
  }
  function xesc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function xml(rec, names) {
    names = names || SHORT;
    var out = [];
    function tag(t, k) { out.push({ b: utf8(t), role: 'name', field: k, label: t, note: t.charAt(1) === '/' ? 'The closing tag repeats the name a second time.' : 'The opening tag carries the field name.' }); }
    tag('<parcel>');
    Object.keys(rec).forEach(function (k) {
      var nm = names[k] || k, v = rec[k];
      if (v === null) return;
      (Array.isArray(v) ? v : [v]).forEach(function (x) {
        tag('<' + nm + '>', k);
        out.push({ b: utf8(xesc(x)), role: 'value', field: k, label: String(x), note: 'Everything between tags is text. XML alone cannot say whether these characters are a number or a string.' });
        tag('</' + nm + '>', k);
      });
    });
    tag('</parcel>');
    return out;
  }

  /* ---------- MessagePack ---------- */
  function be(n, size) { var o = [], v = BigInt(n); for (var i = 0; i < size; i++) { o.unshift(Number(v & 255n)); v >>= 8n; } return o; }
  function mpStr(s) {
    var b = utf8(s), n = b.length;
    if (n < 32) return { head: [0xa0 | n], body: b, note: 'One byte does two jobs: the top bits 101 say "short string", the low five bits say ' + plural(n, 'byte') + ' follow.' };
    if (n < 256) return { head: [0xd9, n], body: b, note: '0xd9 says "string, length in the next byte". Then the length: ' + n + '.' };
    return { head: [0xda].concat(be(n, 2)), body: b, note: '0xda says "string, length in the next two bytes".' };
  }
  function mpInt(v) {
    if (v >= 0) {
      if (v < 128) return { b: [v], note: 'Numbers from 0 to 127 fit in the type byte itself.' };
      if (v < 256) return { b: [0xcc, v], note: '0xcc says "unsigned integer, 1 byte".' };
      if (v < 65536) return { b: [0xcd].concat(be(v, 2)), note: '0xcd says "unsigned integer, 2 bytes". The value follows, biggest byte first.' };
      if (v < 4294967296) return { b: [0xce].concat(be(v, 4)), note: '0xce says "unsigned integer, 4 bytes".' };
      return { b: [0xcf].concat(be(v, 8)), note: '0xcf says "unsigned integer, 8 bytes".' };
    }
    if (v >= -32) return { b: [256 + v], note: 'Small negative numbers fit in the type byte itself.' };
    if (v >= -128) return { b: [0xd0, 256 + v], note: '0xd0 says "signed integer, 1 byte".' };
    if (v >= -32768) return { b: [0xd1].concat(be(BigInt.asUintN(16, BigInt(v)), 2)), note: '0xd1 says "signed integer, 2 bytes".' };
    if (v >= -2147483648) return { b: [0xd2].concat(be(BigInt.asUintN(32, BigInt(v)), 4)), note: '0xd2 says "signed integer, 4 bytes".' };
    return { b: [0xd3].concat(be(BigInt.asUintN(64, BigInt(v)), 8)), note: '0xd3 says "signed integer, 8 bytes".' };
  }
  function msgpack(rec, names) {
    names = names || SHORT;
    var keys = Object.keys(rec), n = keys.length, out = [];
    out.push(n < 16
      ? { b: [0x80 | n], role: 'type', label: 'map of ' + n, bits: [[4, 'map'], [4, String(n) + ' fields']], note: 'Top four bits 1000 mean "map". The low four bits hold the field count, so this shortcut stops at 15 fields.' }
      : { b: [0xde].concat(be(n, 2)), role: 'type', label: 'map of ' + n, note: 'More than 15 fields no longer fit in four bits, so a different marker (0xde) is used and the count gets two bytes of its own.' });
    function str(s, role, k, note) {
      var e = mpStr(s);
      out.push({ b: e.head, role: 'length', field: k, label: 'text, ' + plural(e.body.length, 'byte'), bits: e.head.length === 1 ? [[3, 'text'], [5, String(e.body.length)]] : null, note: e.note });
      if (e.body.length) out.push({ b: e.body, role: role, field: k, label: s, note: note });
    }
    keys.forEach(function (k) {
      str(names[k] || k, 'name', k, 'The field name in full. No closing quote and no escaping, because the length came first.');
      var v = rec[k];
      if (Array.isArray(v)) {
        out.push(v.length < 16
          ? { b: [0x90 | v.length], role: 'type', field: k, label: 'list of ' + v.length, bits: [[4, 'list'], [4, plural(v.length, 'item')]], note: 'Top four bits 1001 mean "array", low four bits hold the number of items.' }
          : { b: [0xdc].concat(be(v.length, 2)), role: 'type', field: k, label: 'list of ' + v.length, note: 'A longer list, with a two-byte count.' });
        v.forEach(function (x) { str(x, 'value', k, 'One list item, as UTF-8 bytes.'); });
      } else if (typeof v === 'string') str(v, 'value', k, 'The text itself, as UTF-8 bytes. Accented letters take two bytes.');
      else if (typeof v === 'number') { var e = mpInt(v); out.push({ b: e.b, role: 'value', field: k, label: String(v), note: e.note }); }
      else if (v === null) out.push({ b: [0xc0], role: 'value', field: k, label: 'null', note: '0xc0 is "nil". The name was still sent, just to say there is nothing here.' });
      else out.push({ b: [v ? 0xc3 : 0xc2], role: 'value', field: k, label: String(v), note: v ? '0xc3 is "true": type and value in one byte.' : '0xc2 is "false": type and value in one byte.' });
    });
    return out;
  }

  /* ---------- Protocol Buffers ---------- */
  var WT = { int32: 0, int64: 0, sint64: 0, bool: 0, string: 2, bytes: 2 };
  var WT_NAME = { 0: 'varint', 1: '8 fixed bytes', 2: 'length first', 5: '4 fixed bytes' };
  var PROTO = [
    { name: 'id', tag: 1, type: 'int64' },
    { name: 'recipient', tag: 2, type: 'string' },
    { name: 'grams', tag: 3, type: 'int32' },
    { name: 'fragile', tag: 4, type: 'bool' },
    { name: 'contents', tag: 5, type: 'string', repeated: true },
    { name: 'note', tag: 6, type: 'string' }
  ];
  function pbTag(tag, wt) { return varint((BigInt(tag) << 3n) | BigInt(wt)); }
  function pbDefault(f) { return f.repeated ? [] : f.type === 'string' ? '' : f.type === 'bool' ? false : 0; }
  function protobuf(rec, schema, unknown) {
    var out = [];
    (schema || PROTO).forEach(function (f) {
      var v = rec[f.name];
      if (v === undefined || v === null) return;
      (f.repeated ? v : [v]).forEach(function (x) {
        if (!f.repeated && (x === '' || x === 0 || x === 0n || x === false)) return;
        var wt = WT[f.type], t = pbTag(f.tag, wt);
        out.push({ b: t, role: 'type', field: f.name, label: 'field ' + f.tag, bits: t.length === 1 ? [[1, 'more?'], [4, 'field ' + f.tag], [3, 'type ' + wt]] : null, note: 'Field number ' + f.tag + ' and wire type ' + wt + ' (' + WT_NAME[wt] + ') packed together. The name "' + f.name + '" is nowhere in the bytes.' + (f.repeated ? ' A list is just this same field number again, once per item.' : '') });
        if (wt === 2) {
          var b = utf8(x), l = varint(b.length);
          out.push({ b: l, role: 'length', field: f.name, label: plural(b.length, 'byte'), note: 'How many bytes to read. A reader that does not know field ' + f.tag + ' uses this to jump over it.' });
          if (b.length) out.push({ b: b, role: 'value', field: f.name, label: String(x), note: 'The text as UTF-8.' });
        } else {
          var vb = varint(f.type === 'bool' ? (x ? 1 : 0) : f.type === 'sint64' ? zigzag(x) : x);
          out.push({ b: vb, role: 'value', field: f.name, label: String(x), note: f.type === 'bool' ? 'True is the varint 1. False would not be sent at all, because it is the default.' : 'A varint using ' + plural(vb.length, 'byte') + '. Each byte carries seven bits of the number, lowest bits first, and its top bit says whether another byte follows.' });
        }
      });
    });
    (unknown || []).forEach(function (u) { out.push({ b: u.raw, role: 'value', field: '?' + u.tag, label: 'unknown field ' + u.tag, note: 'Bytes this code did not understand but kept.' }); });
    return out;
  }
  function pbParse(bytes) {
    var at = 0, out = [];
    while (at < bytes.length) {
      var start = at, k = readVarint(bytes, at), wt = Number(k.n & 7n), tag = Number(k.n >> 3n), item = { tag: tag, wt: wt };
      at = k.next;
      if (wt === 0) { var v = readVarint(bytes, at); item.n = v.n; at = v.next; }
      else if (wt === 2) { var l = readVarint(bytes, at); at = l.next + Number(l.n); if (at > bytes.length) throw new Error('length points past the end'); item.bytes = bytes.slice(l.next, at); }
      else if (wt === 1) { at += 8; } else if (wt === 5) { at += 4; } else throw new Error('unknown wire type ' + wt);
      if (at > bytes.length) throw new Error('ran out of bytes');
      item.raw = bytes.slice(start, at);
      out.push(item);
    }
    return out;
  }
  function pbDecode(bytes, schema) {
    schema = schema || PROTO;
    var value = {}, log = {}, unknown = [], byTag = {};
    schema.forEach(function (f) { byTag[f.tag] = f; value[f.name] = pbDefault(f); log[f.name] = { how: 'default' }; });
    pbParse(bytes).forEach(function (it) {
      var f = byTag[it.tag];
      if (!f || WT[f.type] !== it.wt) { unknown.push({ tag: it.tag, wt: it.wt, raw: it.raw, mismatch: !!f }); return; }
      var v, how = 'read';
      if (it.wt === 2) v = text(it.bytes);
      else if (f.type === 'bool') v = it.n !== 0n;
      else if (f.type === 'int32') { v = Number(BigInt.asIntN(32, it.n)); if (BigInt(v) !== BigInt.asIntN(64, it.n)) how = 'truncated'; }
      else if (f.type === 'sint64') v = Number(unzigzag(it.n));
      else v = Number(BigInt.asIntN(64, it.n));
      if (f.repeated) value[f.name].push(v); else value[f.name] = v;
      log[f.name] = { how: how, sent: it.n === undefined ? null : BigInt.asIntN(64, it.n).toString() };
    });
    return { value: value, log: log, unknown: unknown };
  }

  /* ---------- Avro ---------- */
  var AVRO = [
    { name: 'id', type: 'long' },
    { name: 'recipient', type: 'string' },
    { name: 'grams', type: 'int' },
    { name: 'fragile', type: 'boolean' },
    { name: 'contents', type: { array: 'string' } },
    { name: 'note', type: ['null', 'string'], def: null }
  ];
  function tname(t) { return typeof t === 'string' ? t : Array.isArray(t) ? 'union { ' + t.map(tname).join(', ') + ' }' : 'array<' + tname(t.array) + '>'; }
  function fits(t, v) {
    if (t === 'null') return v === null || v === undefined;
    if (t === 'string') return typeof v === 'string';
    if (t === 'boolean') return typeof v === 'boolean';
    if (t === 'int' || t === 'long') return typeof v === 'number' && Number.isInteger(v);
    if (t === 'double') return typeof v === 'number';
    return Array.isArray(v);
  }
  function avroWrite(t, v, f, out) {
    if (Array.isArray(t)) {
      var i = t.findIndex(function (b) { return fits(b, v); });
      if (i < 0) throw new Error('value fits no branch of ' + tname(t));
      out.push({ b: varint(zigzag(i)), role: 'type', field: f, label: 'branch ' + i, note: 'Which branch of the union is used: ' + i + ' means ' + tname(t[i]) + '. This is the one place Avro writes a hint about type.' });
      if (t[i] !== 'null') avroWrite(t[i], v, f, out);
      return;
    }
    if (typeof t === 'object') {
      if (v.length) {
        out.push({ b: varint(zigzag(v.length)), role: 'length', field: f, label: plural(v.length, 'item'), note: 'How many items are in this block of the list.' });
        v.forEach(function (x) { avroWrite(t.array, x, f, out); });
      }
      out.push({ b: [0], role: 'length', field: f, label: 'end of list', note: 'A block of zero items ends the list.' });
      return;
    }
    if (t === 'string') {
      var b = utf8(v);
      out.push({ b: varint(zigzag(b.length)), role: 'length', field: f, label: plural(b.length, 'byte'), note: 'A length, doubled by zigzag encoding: ' + b.length + ' is stored as ' + zigzag(b.length) + '. Nothing here says "string". Only the schema knows.' });
      if (b.length) out.push({ b: b, role: 'value', field: f, label: v, note: 'The text as UTF-8.' });
      return;
    }
    if (t === 'boolean') { out.push({ b: [v ? 1 : 0], role: 'value', field: f, label: String(v), note: 'One byte. False is still written, because the reader counts on every field being present.' }); return; }
    if (t === 'double') { var dv = new DataView(new ArrayBuffer(8)); dv.setFloat64(0, v, true); var bb = []; for (var j = 0; j < 8; j++) bb.push(dv.getUint8(j)); out.push({ b: bb, role: 'value', field: f, label: String(v), note: 'Eight bytes of floating point.' }); return; }
    if (t === 'null') return;
    var vb = varint(zigzag(v));
    out.push({ b: vb, role: 'value', field: f, label: String(v), note: 'A variable-length integer. Zigzag maps 0, -1, 1, -2, 2 to 0, 1, 2, 3, 4, so small negative numbers stay short too.' });
  }
  function avro(rec, schema) {
    var out = [];
    (schema || AVRO).forEach(function (f) { avroWrite(f.type, rec[f.name], f.name, out); });
    return out;
  }
  function avroRead(t, bytes, at) {
    var r;
    if (Array.isArray(t)) {
      r = readVarint(bytes, at); var i = Number(unzigzag(r.n));
      if (i < 0 || i >= t.length) throw new Error('union branch ' + i + ' does not exist');
      var u = avroRead(t[i], bytes, r.next); u.branch = i; return u;
    }
    if (typeof t === 'object') {
      var items = [];
      for (;;) {
        r = readVarint(bytes, at); at = r.next; var c = Number(unzigzag(r.n));
        if (c === 0) return { v: items, next: at };
        if (c < 0) { c = -c; at = readVarint(bytes, at).next; }
        if (c > 10000) throw new Error('claims to hold ' + c + ' items');
        while (c--) { var e = avroRead(t.array, bytes, at); items.push(e.v); at = e.next; }
      }
    }
    if (t === 'null') return { v: null, next: at };
    if (t === 'string') {
      r = readVarint(bytes, at); var len = Number(unzigzag(r.n));
      if (len < 0) throw new Error('a text length of ' + len + ' makes no sense');
      if (r.next + len > bytes.length) throw new Error('expected ' + len + ' bytes of text but only ' + (bytes.length - r.next) + ' are left');
      return { v: text(bytes.slice(r.next, r.next + len)), next: r.next + len };
    }
    if (at >= bytes.length) throw new Error('ran out of bytes');
    if (t === 'boolean') { if (bytes[at] > 1) throw new Error('byte ' + bytes[at] + ' is not a valid true or false'); return { v: bytes[at] === 1, next: at + 1 }; }
    if (t === 'double') { if (at + 8 > bytes.length) throw new Error('ran out of bytes'); return { v: new DataView(new Uint8Array(bytes.slice(at, at + 8)).buffer).getFloat64(0, true), next: at + 8 }; }
    r = readVarint(bytes, at); return { v: Number(unzigzag(r.n)), next: r.next };
  }
  /* Decode with one schema only. If it is not the writer's schema, expect nonsense. */
  function avroDecode(bytes, schema) {
    var at = 0, value = {}, done = [];
    try {
      schema.forEach(function (f) { var r = avroRead(f.type, bytes, at); value[f.name] = r.v; at = r.next; done.push(f.name); });
    } catch (e) { return { value: value, done: done, failedAt: schema[done.length].name, error: e.message, left: bytes.length - at }; }
    return { value: value, done: done, left: bytes.length - at, error: at < bytes.length ? (bytes.length - at) + ' bytes left over' : null };
  }
  var PROMOTE = { int: ['long', 'double'], long: ['double'] };
  /* Can data of writer type w be read as reader type r? Returns null or a reason. */
  function typeGap(w, r) {
    if (Array.isArray(w)) { for (var i = 0; i < w.length; i++) { var g = typeGap(w[i], r); if (g) return tname(w[i]) + ' may arrive, and the reader has no place for it'; } return null; }
    if (Array.isArray(r)) return r.some(function (b) { return !typeGap(w, b); }) ? null : tname(w) + ' is not one of the reader\'s branches';
    if (typeof w === 'object' || typeof r === 'object') return typeof w === 'object' && typeof r === 'object' ? typeGap(w.array, r.array) : tname(w) + ' cannot become ' + tname(r);
    if (w === r || (PROMOTE[w] || []).indexOf(r) >= 0) return null;
    return tname(w) + ' cannot become ' + tname(r);
  }
  /* Schema resolution: compare the two schemas by field name, then translate. */
  function avroMatch(writer, reader) {
    var rows = [], used = {};
    reader.forEach(function (rf) {
      var wf = writer.find(function (w) { return w.name === rf.name; }), via = 'name';
      if (!wf && rf.aliases) { wf = writer.find(function (w) { return rf.aliases.indexOf(w.name) >= 0; }); via = 'alias'; }
      if (wf) {
        used[wf.name] = true;
        var gap = typeGap(wf.type, rf.type);
        rows.push({ reader: rf.name, writer: wf.name, how: gap ? 'error' : via, promoted: !gap && tname(wf.type) !== tname(rf.type), why: gap });
      } else if (rf.def !== undefined) rows.push({ reader: rf.name, how: 'default', value: rf.def });
      else rows.push({ reader: rf.name, how: 'error', why: 'the writer never sent it and the reader has no default' });
    });
    writer.forEach(function (w) { if (!used[w.name]) rows.push({ writer: w.name, how: 'ignored' }); });
    return rows;
  }
  function avroResolve(bytes, writer, reader) {
    var rows = avroMatch(writer, reader), raw = avroDecode(bytes, writer), value = {}, errors = [];
    if (raw.error) errors.push(raw.error);
    rows.forEach(function (r) {
      if (r.how === 'error') errors.push(r.reader + ': ' + r.why);
      else if (r.how === 'default') value[r.reader] = r.value;
      else if (r.reader) value[r.reader] = raw.value[r.writer];
    });
    return { value: value, rows: rows, errors: errors };
  }
  function avroSchemaJson(schema, name) {
    return JSON.stringify({ type: 'record', name: name || 'Parcel', fields: schema.map(function (f) {
      var o = { name: f.name, type: typeof f.type === 'object' && !Array.isArray(f.type) ? { type: 'array', items: f.type.array } : f.type };
      if (f.def !== undefined) o.default = f.def;
      if (f.aliases) o.aliases = f.aliases;
      return o;
    }) });
  }

  /* ---------- text format helpers ---------- */
  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function base64(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i += 3) {
      var n = (bytes[i] << 16) | ((bytes[i + 1] || 0) << 8) | (bytes[i + 2] || 0);
      s += B64[n >> 18] + B64[(n >> 12) & 63] + (i + 1 < bytes.length ? B64[(n >> 6) & 63] : '=') + (i + 2 < bytes.length ? B64[n & 63] : '=');
    }
    return s;
  }
  function csvNaive(s) { return s.split('\n').map(function (l) { return l.split(','); }); }
  function csvProper(s) {
    var rows = [[]], cell = '', q = false;
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === ',') { rows[rows.length - 1].push(cell); cell = ''; }
      else if (c === '\n') { rows[rows.length - 1].push(cell); cell = ''; rows.push([]); }
      else cell += c;
    }
    rows[rows.length - 1].push(cell);
    return rows;
  }
  function csvQuote(v) { return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }

  /* A small slice of JSON Schema: enough to show what open, closed and pattern rules do. */
  function validate(schema, v, path) {
    path = path || 'form';
    var errs = [], t = v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v;
    if (schema.type) {
      var okType = schema.type === t || (schema.type === 'integer' && t === 'number' && Number.isInteger(v));
      if (!okType) return [path + ' should be ' + (schema.type === 'integer' ? 'an integer' : schema.type === 'object' ? 'an object' : 'a ' + schema.type) + ', got ' + JSON.stringify(v)];
    }
    if (schema.minimum !== undefined && v < schema.minimum) errs.push(path + ' is below the minimum of ' + schema.minimum);
    if (schema.maximum !== undefined && v > schema.maximum) errs.push(path + ' is above the maximum of ' + schema.maximum);
    if (t === 'object') {
      (schema.required || []).forEach(function (k) { if (!(k in v)) errs.push(k + ' is required and missing'); });
      Object.keys(v).forEach(function (k) {
        var known = false;
        if (schema.properties && schema.properties[k]) { known = true; errs = errs.concat(validate(schema.properties[k], v[k], k)); }
        Object.keys(schema.patternProperties || {}).forEach(function (p) { if (new RegExp(p).test(k)) { known = true; errs = errs.concat(validate(schema.patternProperties[p], v[k], k)); } });
        if (!known && schema.additionalProperties === false) errs.push(JSON.stringify(k) + ' is not a field this schema allows');
      });
      if (schema.if) errs = errs.concat(validate(validate(schema.if, v, path).length ? schema.else || {} : schema.then || {}, v, path));
    }
    return errs;
  }

  return {
    utf8: utf8, text: text, hex: hex, flat: flat, varint: varint, readVarint: readVarint, zigzag: zigzag, unzigzag: unzigzag,
    SHORT: SHORT, LONG: LONG, json: json, xml: xml, msgpack: msgpack, PROTO: PROTO, protobuf: protobuf, pbParse: pbParse, pbDecode: pbDecode,
    AVRO: AVRO, avro: avro, avroDecode: avroDecode, avroMatch: avroMatch, avroResolve: avroResolve, avroSchemaJson: avroSchemaJson, typeGap: typeGap, tname: tname,
    base64: base64, csvNaive: csvNaive, csvProper: csvProper, csvQuote: csvQuote, validate: validate
  };
});
