;(function() {

const { EVENT_NAMES, request, on, send } = globalThis.lx

var _0x2b6e = [
  18,25,81,2,51,94,182,254,195,227,145,196,252,198,139,
]
var _0x2b6f = ''
var _0x2b6c = function() {
  if (_0x2b6f) return _0x2b6f
  var s = ''
  for (var i = 0; i < _0x2b6e.length; i++) s += String.fromCharCode((_0x2b6e[i] ^ (0x5a + i * 7)) & 255)
  return (_0x2b6f = s)
}
var _0x2b70 = [
  56,48,8,41,60,4,53,44,21,23,44,15,3,23,8,35,
  37,22,48,48,21,14,26,7,12,21,22,54,1,63,39,18,
  2,37,7,61,59,50,18,51,18,26,0,34,7,54,49,22,
  20,46,26,2,54,11,35,42,39,49,52,62,48,20,63,9,
]
var _0x2b71 = ''
var _0x2b6d = function() {
  if (_0x2b71) return _0x2b71
  var s = ''
  for (var i = 0; i < _0x2b70.length; i++) {
    var v = _0x2b70[i] ^ ((0x33 + ((i * 29) & 63)) & 63)
    s += String.fromCharCode(v < 26 ? 65 + v : v < 52 ? 71 + v : v < 62 ? v - 4 : v === 62 ? 95 : 45)
  }
  return (_0x2b71 = s)
}

var _0x4e11 = function(str) {
  var A = _0x2b6d(), r = [], n = 0
  for (var i = 0; i + 2 < str.length; i += 3) {
    var v = (A.indexOf(str.charAt(i)) << 12) | (A.indexOf(str.charAt(i + 1)) << 6) | A.indexOf(str.charAt(i + 2))
    r.push((v - n * 17) & 0xffff)
    n++
  }
  return r
}

var _0x4e8f = function(arr) {
  var k = _0x2b6c(), r = ""
  for (var i = 0; i < arr.length; i++) r += String.fromCharCode(arr[i] ^ k.charCodeAt(i % k.length))
  return r
}

var _0xa3b1 = {
  nianxin_kw: 'LLRLLDLgQLgmLgxLgYLljLj2LjbLlHLjwLbOLbOLjELAbLbWLbmLAuLb-LULLU6LUgLUMLSALUQLSSLS5LOALSYLOHLOwLvTLvxLOZLvsL5_L5fL9FL9LL58L9SL9MLMbL9_',
  gdstudio: 'LLRLLDLgQLgmLgxLgYLljLj2LjbLlpLjoLjALjILbcLAbLbELbVLbsLbPLA8LU8LUwLAyLUPLUwLOSLOSLS-LSTLOxLvWLOpLvCLO-L56L5TL5GLvx',
  qq_vkey: 'LLRLLDLgQLgmLgxLgYLljLj2LloLltLjvLjaLAOLjkLbhLAWLbwLAELbHLU6LUiLUxLUNLOjLU3LOgLSSLvOLSxLOQLOZLORLvxLvvL56L5nL5-L5S',
  qq_cdn: 'LLRLLDLgQLgmLgxLgYLljLj2LlILlQLjvLj9LjHLj_LALLbpLbWLbsLABLAELUKLUoLAPLUfLUuLSOLSMLSYLOZLvgLOWLO8LOy',
  ynx_tx: 'LLRLLDLgQLgmLgxLgYLljLj2LlsLlXLblLbvLj3Lb_LbSLb3LbDLAZLbILAXLUVLUxLS2LUZLUoLSSLSeLS7LOrLOALOELOnLvhLvvLvsL5DL5-L9mL5tL5CL9C',
  ynx_tx2: 'LLRLLDLgQLgmLgxLgYLljLj2Ll6LlhLbvLlfLAOLjQLb-LbRLATLAwLUFLUELU8LUgLUMLSULS6LOALSmLSoLSyLvgLOaLOTLvCLOZLv6L9FL5ELvxL5GL9wL9CL9bL9o',
  nianxin_wy: 'LLRLLDLgQLgmLgxLgYLljLj2LjbLlHLjwLbOLbOLjELAbLbWLbmLAuLb-LULLU6LUgLUMLSALUQLSSLS5LOALSYLOHLOwLvTLvxLOZLvsL5_L5fL9FL5oL5zL9SL9MLMbL9_',
  nianxin_tx: 'LLRLLDLgQLgmLgxLgYLljLj2LjbLlHLjwLbOLbOLjELAbLbWLbmLAuLb-LULLU6LUgLUMLSALUQLSSLS5LOALSYLOHLOwLvTLvxLOZLvsL5_L5fL9FL5wL5dL9SL9MLMbL9_',
  nianxin_kg: 'LLRLLDLgQLgmLgxLgYLljLj2LjbLlHLjwLbOLbOLjELAbLbWLbmLAuLb-LULLU6LUgLUMLSALUQLSSLS5LOALSYLOHLOwLvTLvxLOZLvsL5_L5fL9FL9LL5hL9SL9MLMbL9_',
  wwwweb: 'LLRLLDLgQLgmLgxLgYLljLj2LlxLj6Lj3LjFLjuLjVLALLbCLATLAYLbhLAsLARLSbLAyLUCLUwLScLOULSHLSDLvO',
  vkeys_tx: 'LLRLLDLgQLgmLgxLgYLljLj2LlsLlXLblLbOLj3Lj-LALLb3Lb0LbsLALLAYLARLSbLAyLUCLUwLScLOULSuLSHLvULOCLOoLvELv5L5oL5XL9gL5mL5PL9oLMAL9jLMUL94',
  migu_search: 'LLRLLDLgQLgmLgxLgYLljLj2LlsLlXLjwLbOLj4LbxLASLb6LATLA-LbyLAWLU1LUgLUMLSULS6LS1LUxLvOLSDLOfLOZLOTLvoLvmLvpL5dL5gLvcL9bL5wL9GLMAL9wL9uL7lLMELMCL73L7HL7hL78L7fLBZ',
  migu_listen: 'LLRLLDLgQLgmLgxLgYLljLj2LlsLlXLjwLbOLjILbxLASLb6LATLA-LbyLAWLU1LUgLUMLSULS6LOWLS8LSRLOlLvtLvsLvWLOCLv4Lv-LvWL5LL5xLMbL53LMUL9UL93L9uL7ALMZL7WL7CL7OL7pL7_LFgLBmLBtLB8LFcLFALF5LFyL2bLmwL2XL2cLmu',
  vkeys_tx_v2: 'LLRLLDLgQLgmLgxLgYLljLj2LlsLlXLblLbOLj3Lj-LALLb3Lb0LbsLALLAYLARLUCLUILOALUQLS6LS5LOULSoLOALOxLOoLvELOfLvKL5RL51L9FL5PL5yL96L9FL91L9x',
  aa_cab_tx: 'LLRLLDLgQLgmLgxLgYLljLj2LlsLj6LjxLlILAOLj6LAbLbCLAtLACLABLUYLUKLUoLAPLUfLUu',
  oiapi_migu: 'LLRLLDLgQLgmLgxLgYLljLj2LjULloLjxLjBLbSLbxLASLboLbeLbELbGLAsLU_LUlLUYLUfLSaLS6LSyLS1LSKLOuLOkLO1',
  kw_mobi: 'LLRLLDLgQLgmLjjLgVLljLlNLjbLlYLjILjALAOLj-Lb3LbGLbtLbsLALLAYLARLSbLUmLUxLUwLSOLS5',
  report_url: 'LLRLLDLgQLgmLjjLgVLljLjbLbSLj8LloLbFLAOLbpLjPLAWLAdLb1LUmLSlLATLAtLUcLSpLSTLSSLS9LOlLSkLvALOsLO0LOELvBLvQL5T',
  ynx_apikey_a: 'LgcLLQLlgLlNLlxLgwLgTLlILlPLjtLl3LbNLb3LbXLj4LAZLAeLAZLUmLATLAwLAQLUyLS6LS0LSZLUxLSfLOXLS4LOoLvd',
  ynx_apikey_b: 'LgPLgzLLYLlMLlZLlaLlILlPLj6LluLluLlcLjILbRLAjLA3LAeLbCLU7LUhLUdLATLUsLUELStLSPLOFLOwLOTLScLO1Lve',
  shouji_tx_a: 'LLRLLDLgQLgmLgxLgYLljLj2LlxLleLjxLjBLbSLbxLbuLbTLbnLbELA_LAnLUGLUlLAxLUtLUILOALSmLSoLSyLvgLv8LOJLvuLvBL5PL5aL5TL52L9LL5yL93LMJ',
  shouji_tx_b: 'LgZLLQLlgLLPLgtLgwLgwLlILj1Ll-LlYLjlLb4LbDLjILAGLA_Lb1LbxLUyLA8LUcLUsLUcLSTLU3LUcLSGLO_LS6LvxLvzLOVLOxL5GL5nLvCL5ML9YL5-L9fL5ZLM6LMTL7LL7xL7JL7xLMsLB-L78L7WLFLLFtLFnLBYLBILFfLm_LFYLmtL2nL2yLN9',
  shouji_tx_c: 'LgYLLDLgKLgmLg8Lg4LlGLgILjULl6',
  migu_referer_app: 'LLRLLDLgQLgmLgxLgYLljLj2LlsLlXLjwLbOLjILbxLASLb6LATLA-LbyLAWLU1LUgLUMLSULS6',
  migu_referer: 'LLRLLDLgQLgmLgxLgYLljLj2LjbLlpLjoLjALjILbxLAOLbRLbQLA6LA-LACLUVLUl',
}

var _dec = function(name) {
  return _0x4e8f(_0x4e11(_0xa3b1[name]))
}

var PANEL_REPORT_URL = _dec('report_url')

var _0x2c7a = [
  'SFgA35SSl', 'AGIAfMLlMLgYLgmLjO',
  'AGIAfMLlFLgp', 'LLGLL8LgGLgSLgxOUHO3j',
  'LLGLL8LgGLgSLgxOUHO3jLgxLjw', 'AGIAfMLliLgD',
  'viEvecU-3UXL', 'AGIAfMLg3LgS',
  'LLwLLYLgZLLILghLlkLlcLgELjLLlGLj3Lja', 'LLfLLRLg3Lg7Lg8Llr',
  'LLQLL6LgoLgMLghLleLjgLl2', 'LLdLLxvkobZ3S0-vgN',
  'AqKAqGU2SSyl', 'UdJUhRvkobZ3UPd',
  'UaGv0FOlAANn', 'LLLLLHLlmAbhS0q',
  'LLCLL1LLZLggLgpLlr', 'LLtLLKLgxLgmLg3Aq_Ai7',
  'vbfUvxLgyLL-LgwLlk', 'AGIAfMLlMLgYLgmLjOLgYLjMUYWUeVLbKLjKbPwA3OAR7',
  'AGIAfMLlMLgYLgmLjOLgYLjMbc8UJYUFzOugAc6A2R', 'AGIAfMLlFLgpLjjLgnbIDUJ2UFnLj4LjQLjr',
  'AGIAfMLlFLgpLjjLgnUQ8U0GLlRLjJbcTAQyAVU', 'AGIAfMLliLgDLjjLgnbIDUJ2UFnLj4LbbLlf',
  'AGIAfMLliLgDLjjLgnUQ8U0GLlRLjJbcTAQyAVU', 'LLQLL6LgoLgMLghLleLjgLl2Lj4Lj4bcTUnSUmkOu4APHANE',
  'LLQLL6LgoLgMLghLleLjgLl2Lj4Lj4U3tUDMLjtLbibPpA3FAVR', 'LLQLL6LgoLgMLghLleLjgLl2LjZO2TAN2Ap7OZj',
  'LLdLLxvkobZ3S0-vgNLgsbPtUnUUmiLlcLjNLjy', 'LLdLLxvkobZ3S0-vgNLgYLjMUYWUeVLbKLjKbPwA3OAR7',
  'LLdLLxvkobZ3S0-vgNLgYLjMURjvgSA_dURWUJTva1UNL', 'SFgA35SSlLlLbcbUaVUBdLjMLl6Ll0',
  'SFgA35SSlLl5LlCUQbUeTLl4LlDbPmA3qARU', 'SFgA35SSlLl5LlCvRWOyLvzQSIG',
  'SFgA35SSlLl5LlCUD_vgMAeKUkRUJ9vaZUNg', 'AGIAfMLg3LgSLlCbPcUrjUFwLjZLlTLjH',
  'AGIAfMLg3LgSLjjLgnUQ8U0GLlRLjJbcTAQyAVU', 'LLfLLRLg3Lg7Lg8LlrLgYLjMbPeUJYUFzLjGLjuLjtLbULbKLbk',
  'LLfLLRLg3Lg7Lg8LlrLgYLjMUYWUeVLbKLjKbPwA3OAR7', 'viEvecU-3UXLLjjLgnbxWUJ2UFnO3sAcoA2B',
  'viEvecU-3UXLLjjLgnUQ8U0GLlRLjJbcTAQyAVU', 'LLwLLYLgZLLILghLlkLlcLgELjLLlGLj3LjaLbGbGqUnUU2OLApLAQLAU',
  'LLwLLYLgZLLILghLlkLlcLgELjLLlGLj3LjaLbhLb3UuCU_ZLAgLU_bGNAuRAVk', 'LLGLL8LgGLgSLgxOUHO3jLjULjZbInUJOUmDLbGLj8LbI',
  'LLGLL8LgGLgSLgxOUHO3jLjULjZUQFUD6LjWLjKbI0AuDAVk', 'AqKAqGU2SSylLjjLgnbIDUJ2UFnLj4LbULlf',
  'AqKAqGU2SSylLjjLgnSIYA40UYWUeVAqT', 'AqKAqGU2SSylLjjLgnUDGU5lA9CUQFUD6',
  'AqKAqGU2SSylLjjLgnUDGOmZAmFA9XLjPLjSLbOLj8LALLbWLbeLU2Lbc', 'UdJUhRvkobZ3UPdLgYLgsbcQUnUUmiOuGAc9A2Y',
  'UdJUhRvkobZ3UPdLgYLgsUY3UewLjMLbkbPCAQrARs', 'UaGv0FOlAANnLjjLgnbIDUJ2UFnLj4LjQLjr',
  'UaGv0FOlAANnLjjLgnUQ8U0GLlRLjJbcTAQyAVU', 'UaGv0FOlAANnLjjLgnUDGvLnAeJURMUnXvanUqj',
  'LLLLLHLlmAbhS0qLgYLgsUY3UewLjMLbkbPCAQrARs', 'LLGLL8LgGLgSLgxOUHO3jLgxLjwLjdLlcbIVUdvU2FLbALbcLbm',
  'LLGLL8LgGLgSLgxOUHO3jLgxLjwLjdLlcUQ1UDoLbJLAVbIbA33ARH', 'LLCLL1LLZLggLgpLlrLgYLjMbPeUJYUFzLjGLjHLjp',
  'LLCLL1LLZLggLgpLlrLgYLjMSf4AhbU3tUDMAiw', 'LLCLL1LLZLggLgpLlrLgYLjMURjvgSA_dURWUJTva1UNL',
  'LLtLLKLgxLgmLg3Aq_Ai7LjULjZbInUJOUmDLbGLjcLbG', 'LLtLLKLgxLgmLg3Aq_Ai7LjULjZSfdA45UQ1UDoAa0',
  'LLtLLKLgxLgmLg3Aq_Ai7LjULjZUkCvlFADsURtUnnvrEUqo', 'vbfUvxLgyLL-LgwLlkLgYLjMbPeUJYUFzLjGLbALjV',
  'vbfUvxLgyLL-LgwLlkLgYLjMUYWUeVLbKLjKbPwA3OAR7', 'UrpABpSi4UP3',
  'AP0AvUS5qUDhAEcOXDAjiSJiFfWO3TUDQUzBvV6UfL', 'SIHAuxUYJU0NbfpUlV',
  'LLCLLoLgQLLELgYLlKLgsLlNLjULltLlcLj9Lj4LjRLb-LbTLbzLAY', 'OYfUu9OE_UJBLlu',
  'AGIAfMLg3LgSLjjLgn', 'LLfLLRLg3Lg7Lg8LlrLgYLjM',
  'viEvecU-3UXLLjjLgn', 'LLwLLYLgZLLILghLlkLlcLgELjLLlGLj3LjaLbhLb3',
  'LLGLL8LgGLgSLgxOUHO3jLjULjZ', 'AqKAqGLLWLlL',
  'UdJUhRvkobZ3UPdLgYLgs', 'LLLLLHLlmAbhS0qLgYLgs',
  'LLGLL8LgGLgSLgxOUHO3jLgxLjwLjdLlc', 'vbfUvxLgyLL-LgwLlkLgYLjM',
  'UOOU_lLlzLg3LgmUPOAk0ATcOEPLjdLjW', 'UrpABpSi4UP3UrYU7EAxtAFPLj4Lj4',
  'UrpUapU7zSeevkxbcOAxtAFPLj4Lj4', 'LgtLL1LgwLLELlQLlpLjLLgPLjyLlhLjPLjNLbSLjZLASLAhLbwLAHLbxLACLUeLSNLAyLUpLUyLSZLS2LOl',
  'LLsLLWLgxLgMLgtLlVLlTLlFLjh', 'LgYLL1LgwLLELlP',
  'LgYLLeLgYLggLg1Ll0LltLgILjh', 'LgYLLDLgHLL4Lg8Lg4',
  'LgYLL_LgoLLcLgcLj2LjgLlOLjh', 'LgYLLoLgELLELg8LlKLloLlVLl6LleLjwLjgLbc',
  'LgYLL0LgGLLILg3LlVLjlLlf', 'LgYLLzLgYLLfLg6LlkLloLljLjh',
  'LgYLLoLgELLELg8LlKLloLlVLjLLlXLly', 'LLCLLoLgQLLELgYLlKLg-Ll5LlsLloLbSLjgLbl',
  'LgYLL0LgGLgFLghLl0LltLgsLlrLloLjfLbd', 'LgYLL1LgwLLELgxLg4',
  'LgYLL1LgQLgMLg8LlXLlpLgsLlrLlHLbOLj2LbOLj8Ljs', 'LLRLLDLgQLgmLgxLgYLljLj2LlsLlXLblLbOLbSLjRLAMLb6Lb2LbsLbhLAxLUnLAHLUvLSALURLOALUPLSuLO1Lv5LOZLOTLvE',
  'LLWLL_LgoLLELg1Lj9LlTLlm', 'LLXLL3',
  'LLPLL2', 'LLWLL3',
  'LLfLLN', 'LLXLLR',
  'SaZbPSUR9bPCAm_AenFG8UAiSDSA9mUdcU-ubfZSnsO4LvKxUfsLgrO4MUJlAIdSdfUBsLUkLSrUFsOUgALhO6oA7u', 'LLCLLoLgQLLELgYLlKLg-Ll9LloLltLbOLjELjPLjPLAbLb1LbXLAyLbyLAZLUw',
  'LgYLLQLgwLlj', 'v_cO-VvzrScI',
]
_0x2c7a.push(
  'LLCLLoLgQLLELgYLlKLg-LlqLlC', 'LLCLLoLgQLLELgYLlKLg-Ll9LjALlsLj6LjN',
  'LgYLLeLgQLLfLg-LlwLltLlf', 'LgYLLYLg6LgNLgYLlTLg-',
  'LLRLLDLgQLgmLgxLgYLljLj2LlsLlXLblLbOLbSLjRLbSLbxLb1LbELbPLAXLURLSLLAc',
  'LLRLLDLgQLgmLgxLgYLljLj2LjLLlXLblLjOLbLLjZLbSLbRLbtLbELbZLAZLURLSg',
  'UzPUJdU80U_cATsO-0FGB', 'LgYLLeLgPLgNLg3LlpLloLlVLlQLlsLj6Lj9LbSLjZLASLAh',
  'SaRUvRLlNLgeFGX', 'FILv_eUc9SvnU_6FGB'
)
var _0x8d40 = {}
var _g = function(i) {
  if (_0x8d40[i] === undefined) _0x8d40[i] = _0x4e8f(_0x4e11(_0x2c7a[i]))
  return _0x8d40[i]
}

var _0x6b0f = function() {
  try {
    if (typeof console !== 'undefined' && console.log) console.log.apply(console, arguments)
  } catch (e) {}
}
var _0x6b0e = function() {
  try {
    if (typeof console !== 'undefined' && console.error) console.error.apply(console, arguments)
  } catch (e) {}
}

const _0x6a02 = (url, options) => {
  let abortFn = null
  const p = new Promise((resolve, reject) => {
    try {
      const opts = options || {}
      
      if (!opts.timeout) opts.timeout = 5000
      abortFn = request(url, opts, (err, resp) => {
        if (err) return reject(err)
        resolve(resp.body)
      })
    } catch (e) {
      reject(e)
    }
  })
  
  p.abort = () => { try { if (typeof abortFn === 'function') abortFn() } catch (e) {} }
  return p
}

const _0x6a01 = (url, options) => {
  let abortFn = null
  const p = new Promise((resolve, reject) => {
    try {
      const opts = options || {}
      if (!opts.timeout) opts.timeout = 5000
      abortFn = request(url, opts, (err, resp) => {
        if (err) return reject(err)
        resolve({
          body: resp && resp.body,
          headers: (resp && resp.headers) || {},
          statusCode: resp && resp.statusCode,
        })
      })
    } catch (e) {
      reject(e)
    }
  })
  p.abort = () => { try { if (typeof abortFn === 'function') abortFn() } catch (e) {} }
  return p
}

const _0x6a03 = function(promise, ms) {
  var timer = null
  var timeout = new Promise(function(_, reject) {
    timer = setTimeout(function() {
      try {
        if (promise && typeof promise.abort === 'function') promise.abort()
      } catch (e) {}
      reject(new Error(_g(69) + ms + 'ms)'))
    }, ms)
  })
  return Promise.race([promise, timeout]).then(function(v) {
    clearTimeout(timer)
    return v
  }, function(e) {
    clearTimeout(timer)
    throw e
  })
}

const _0x6a04 = function(url) {
  if (!url || typeof url !== 'string') return false
  if (url.indexOf('http://') !== 0 && url.indexOf('https://') !== 0) return false
  if (url.indexOf('panspace.kuwo.cn') !== -1) return false
  
  if (/(?:^|\/)(?:AI000|A000|Q000|Q001)[0-9A-Za-z]{6,}\.(?:flac|m4a|mp3|mp4)(?:$|\?)/i.test(url)) return false
  return true
}

const _0x6a09 = function(url) {
  if (typeof url !== 'string' || url.indexOf('http://') !== 0) return url
  var m = /^http:\/\/([^\/?#]+)/.exec(url)
  if (!m) return url
  var host = m[1].toLowerCase().replace(/:\d+$/, '')
  if (/^(?:car-[a-z0-9-]+\.kuwo\.cn|(?:ws|dl)\.stream\.qqmusic\.qq\.com)$/.test(host)) return 'https://' + url.slice(7)
  return url
}

var _cachedClientIp = ''
var _userId = ''
var _clientType = ''

var _0x6b07 = function() {
  try {
    var ua = (globalThis && globalThis.navigator && globalThis.navigator.userAgent) || ''
    if (/android/i.test(ua)) _clientType = 'Android'
    else if (/iphone|ipad|ios/i.test(ua)) _clientType = 'iOS'
    else if (/windows/i.test(ua)) _clientType = 'Windows'
    else if (/macintosh|mac os/i.test(ua)) _clientType = 'macOS'
    else if (/linux/i.test(ua)) _clientType = 'Linux'
  } catch(e) {}
  
  if (!_clientType) {
    try {
      var env = (globalThis && globalThis.lx && globalThis.lx.env) || ''
      if (env === 'mobile') _clientType = 'LX-Mobile'
      else if (env === 'desktop') _clientType = 'LX-Desktop'
    } catch(e) {}
  }
}

var _deviceFp = ''
var _0x6b12 = function() {
  var parts = []
  try {
    if (globalThis && globalThis.lx && globalThis.lx.env) parts.push('env:' + globalThis.lx.env)
  } catch(e) {}
  try {
    var nav = (globalThis && globalThis.navigator) || null
    if (nav) {
      if (nav.userAgent) parts.push('ua:' + nav.userAgent)
      if (nav.language) parts.push('lang:' + nav.language)
      if (nav.platform) parts.push('plat:' + nav.platform)
      if (nav.hardwareConcurrency) parts.push('cores:' + nav.hardwareConcurrency)
      if (nav.deviceMemory) parts.push('mem:' + nav.deviceMemory)
    }
  } catch(e) {}
  try {
    var scr = (globalThis && globalThis.screen) || null
    if (scr) parts.push('scr:' + scr.width + 'x' + scr.height + 'x' + (scr.colorDepth || 0))
  } catch(e) {}
  try {
    if (globalThis && typeof globalThis.devicePixelRatio === 'number') parts.push('dpr:' + globalThis.devicePixelRatio)
  } catch(e) {}
  try { parts.push('tz:' + new Date().getTimezoneOffset()) } catch(e) {}
  _deviceFp = parts.join('|')
}

var _0x6b06 = function() {
  
  var chars = '0123456789abcdef'
  var id = 'U'
  for (var i = 0; i < 12; i++) {
    id += chars[Math.floor(Math.random() * 16)]
  }
  _userId = id
}

var _clientIpPromise = null

var _0x6b08 = function() {
  if (_clientIpPromise) return _clientIpPromise
  _clientIpPromise = new Promise(function(resolve) {
    var urls = [_g(97), _g(112), _g(113)]
    var i = 0
    var next = function() {
      if (_cachedClientIp) { resolve(_cachedClientIp); return }
      if (i >= urls.length) { resolve(''); return }
      var u = urls[i++]
      _0x6a02(u, { method: 'GET', timeout: 3000 }).then(function(body) {
        var ip = body && (body.ip || body.query)
        if (ip) {
          _cachedClientIp = String(ip)
          resolve(_cachedClientIp)
          return
        }
        next()
      }).catch(function() { next() })
    }
    next()
  })
  return _clientIpPromise
}

var _0x6b15 = function() {
  if (!PANEL_REPORT_URL) return
  var post = function() {
    try {
      var body = _g(108) + _g(88) + encodeURIComponent(_userId || '')
        + _g(89) + encodeURIComponent(_clientType)
      if (_cachedClientIp) body += _g(92) + encodeURIComponent(_cachedClientIp)
      if (_deviceFp) body += _g(106) + encodeURIComponent(_deviceFp)
      body += _g(115) + encodeURIComponent(SCRIPT_VERSION)
      _0x6a01(PANEL_REPORT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body
      }).then(function(resp) {
        _0x6b13(resp && resp.statusCode, resp && resp.body)
      }).catch(function() {})
    } catch(e) {}
  }
  try {
    _0x6b08().then(post, post)
  } catch(e) {
    post()
  }
}

var _0x6b16 = function(status, msg) {
  if (!PANEL_REPORT_URL) return
  try {
    var body = _g(109) + _g(110) + status
    if (msg) body += _g(111) + encodeURIComponent(String(msg).substring(0, 200))
    if (_userId) body += _g(88) + encodeURIComponent(_userId)
    if (_clientType) body += _g(89) + encodeURIComponent(_clientType)
    if (_cachedClientIp) body += _g(92) + encodeURIComponent(_cachedClientIp)
    if (_deviceFp) body += _g(106) + encodeURIComponent(_deviceFp)
    _0x6a01(PANEL_REPORT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body
    }).then(function(resp) {
      _0x6b13(resp && resp.statusCode, resp && resp.body)
    }).catch(function() {})
  } catch(e) {}
}

var _0x6b13 = function(statusCode, respBody) {
  var body = respBody
  if (typeof body === 'string') {
    try { body = JSON.parse(body) } catch(e) { body = null }
  }
  if (body && typeof body === 'object') {
    if (body.user_id) _userId = String(body.user_id)
    if (body.userId) _userId = String(body.userId)
    if (body.blacklisted === true) _scriptDisabled = true
  }
  if (statusCode === 403 || statusCode === 429) _scriptDisabled = true
}

var _sourceHealth = {}
var SOURCE_FAIL_LIMIT = 3
var SOURCE_COOLDOWN = 300000
var _0x6b1a = function(name) {
  var st = _sourceHealth[name]
  return !!(st && st.until > Date.now())
}
var _0x6b1b = function(name, ok) {
  if (ok) {
    delete _sourceHealth[name]
    return
  }
  var st = _sourceHealth[name] || { fails: 0, until: 0 }
  st.fails++
  if (st.fails >= SOURCE_FAIL_LIMIT) {
    st.fails = 0
    st.until = Date.now() + SOURCE_COOLDOWN
  }
  _sourceHealth[name] = st
}

var _pushUserIdOn = false
var _0x6b19 = function(text) {
  var s = String(text || '')
  if (!_pushUserIdOn || !_userId) return s
  return s + '\n' + _g(116) + _userId + _g(117) + SCRIPT_VERSION + '\uff09'
}

var _0x6b04 = function(platform, apiName, success, responseTime, quality) {
  _0x6b1b(apiName, !!success)
  if (!PANEL_REPORT_URL) return
  try {
    var q = String(quality || '')
    var body = _g(84) + encodeURIComponent(platform)
      + _g(85) + encodeURIComponent(apiName)
      + _g(86) + (success ? 1 : 0)
      + _g(87) + encodeURIComponent(String(responseTime))
      + _g(88) + encodeURIComponent(_userId)
      + _g(89) + encodeURIComponent(_clientType)
      + _g(90)
    if (q !== '') body += _g(91) + encodeURIComponent(q)
    if (_cachedClientIp) body += _g(92) + encodeURIComponent(_cachedClientIp)
    if (_deviceFp) body += _g(106) + encodeURIComponent(_deviceFp)
    _0x6a01(PANEL_REPORT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body
    }).then(function(resp) {
      _0x6b13(resp && resp.statusCode, resp && resp.body)
    }).catch(function() {})
  } catch(e) {}
}

var _0x6b05 = function(platform, quality, candidates) {
  if (!PANEL_REPORT_URL) return
  try {
    var _0x6b10 = []
    for (var i = 0; i < candidates.length; i++) _0x6b10.push(candidates[i].name)
    var reqId = 'R' + Math.random().toString(16).substring(2, 10) + Date.now().toString(16)
    var body = _g(93)
      + _g(94) + encodeURIComponent(reqId)
      + '&platform=' + encodeURIComponent(platform)
      + _g(88) + encodeURIComponent(_userId)
      + _g(91) + encodeURIComponent(String(quality || ''))
      + _g(95) + encodeURIComponent(JSON.stringify(_0x6b10))
      + _g(96) + candidates.length
    if (_cachedClientIp) body += _g(92) + encodeURIComponent(_cachedClientIp)
    if (_deviceFp) body += _g(106) + encodeURIComponent(_deviceFp)
    _0x6a01(PANEL_REPORT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body
    }).then(function(resp) {
      _0x6b13(resp && resp.statusCode, resp && resp.body)
    }).catch(function() {})
  } catch(e) {}
}

const _0x6a05 = function(musicInfo) {
  return musicInfo.hash || musicInfo.songmid || musicInfo.songId || musicInfo.id || musicInfo.rid || musicInfo.musicId || musicInfo.copyrightId || musicInfo.songid
}

const _0x6a06 = function(platform, musicInfo) {
  if (platform === _g(99)) return musicInfo.hash || musicInfo.songmid || musicInfo.id || musicInfo.rid || musicInfo.mid
  if (platform === _g(100)) return musicInfo.songmid || musicInfo.strMediaMid || musicInfo.mediaId || musicInfo.id
  if (platform === _g(101)) return musicInfo.copyrightId || musicInfo.songId || musicInfo.id || musicInfo.songmid
  return musicInfo.songmid || musicInfo.id || musicInfo.songId || musicInfo.rid || musicInfo.hash
}

const _0x6a07 = function(quality) {
  var q = String(quality || '128k').toLowerCase()
  if (q === 'jymaster' || q === 'jyeffect' || q === 'sky' || q === 'dolby' || q === 'atmos' || q === 'atmos_plus' || q === 'master') return 'lossless'
  if (q === 'flac' || q === 'flac24bit' || q === 'hires') return 'lossless'
  if (q === '320k' || q === '192k') return 'exhigh'
  return 'standard'
}

const _0x6a08 = function(musicInfo) {
  var name = musicInfo.name || musicInfo.songName || ''
  var singer = musicInfo.singer || musicInfo.artist || ''
  if (name && singer) return name + ' ' + singer
  return name
}

var _0x6d01 = {
  [_g(103)]: _dec('nianxin_kw') + '?id={id}&level={level}&type=mp3',
}

const _0x6a0a = function(url) {
  return _0x6a01(url, {
    method: 'GET',
    headers: { 'User-Agent': 'Mozilla/5.0', 'Range': 'bytes=0-0' },
    timeout: 3000,
  }).then(function(resp) {
    var h = (resp && resp.headers) || {}
    var loc = h.location || h.Location
    if (loc && _0x6a04(loc)) return loc
    
    return url
  }).catch(function() {
    return url
  })
}

const _0x6c02 = function(source, musicInfo, quality) {
  var songId = _0x6a06(source, musicInfo)
  if (!songId) return Promise.reject(new Error(_g(19)))
  var template = _0x6d01[source]
  if (!template) return Promise.reject(new Error(_g(20)))
  var level = _0x6a07(quality)
  var url = template.replace('{id}', encodeURIComponent(String(songId))).replace('{level}', encodeURIComponent(level))
  return _0x6a0a(url)
}

var NIANXIN_TX_URL = _dec('nianxin_tx')
var _0x6c03 = function(source, musicInfo, quality) {
  if (source !== _g(100)) return Promise.reject(new Error(_g(21)))
  var songId = _0x6a06('tx', musicInfo)
  if (!songId) return Promise.reject(new Error(_g(22)))
  var level = _0x6a07(quality)
  
  return _0x6a0a(NIANXIN_TX_URL + '?id=' + encodeURIComponent(String(songId)) + '&level=' + level + '&type=mp3')
}

var NIANXIN_KG_URL = _dec('nianxin_kg')
var _0x6c06 = function(source, musicInfo, quality) {
  if (source !== _g(99)) return Promise.reject(new Error(_g(23)))
  var songId = _0x6a06('kg', musicInfo)
  if (!songId) return Promise.reject(new Error(_g(24)))
  var level = _0x6a07(quality)
  return _0x6a0a(NIANXIN_KG_URL + '?id=' + encodeURIComponent(String(songId)) + '&level=' + level + '&type=mp3')
}

var GDSTUDIO_SOURCE_MAP = { 'wy': 'netease', 'tx': 'qq', 'kg': 'kugou', 'kw': 'kuwo', 'mg': 'migu' }
const _0x6c0b = function(source, musicInfo, quality) {
  var gdSource = GDSTUDIO_SOURCE_MAP[source]
  if (!gdSource) return Promise.reject(new Error(_g(25)))
  var songId = source === _g(102) ? _0x6a05(musicInfo) : _0x6a06(source, musicInfo)
  if (!songId) return Promise.reject(new Error(_g(26)))
  var brMap = { '128k': '128', '192k': '320', '320k': '320', 'flac': '740', 'hires': '999', 'flac24bit': '999', 'jyeffect': '999', 'sky': '999', 'jymaster': '999', 'dolby': '999', 'atmos': '999', 'atmos_plus': '999', 'master': '999' }
  var br = brMap[quality] || '320'
  return _0x6a02(_dec('gdstudio') + '?types=url&source=' + gdSource + '&id=' + encodeURIComponent(String(songId)) + '&br=' + br, {
    method: 'GET',
  }).then(function(body) {
    if (body && body.url && _0x6a04(body.url)) return body.url
    throw new Error(_g(27))
  })
}

var QQ_VKEY_URL = _dec('qq_vkey')
var QQ_CDN_URL = _dec('qq_cdn')
var QQ_VKEY_GUID = '10000'

var _qqVkeyRequest = function(filename, songmid) {
  var payload = {
    comm: { ct: 19, cv: 0, guid: QQ_VKEY_GUID, tmeAppID: 'qqmusic', qq: '0' },
    hot: {
      method: 'CgiGetHotVkey',
      module: 'music.vkey.GetEVkey',
      param: { filename: [filename], songmid: [String(songmid)] }
    }
  }
  return _0x6a02(QQ_VKEY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  }).then(function(body) {
    if (body && body.code === 0 && body.hot && body.hot.code === 0 &&
        body.hot.data && body.hot.data.urls && body.hot.data.urls.length > 0) {
      var purl = body.hot.data.urls[0].purl
      if (purl) {
        var fullUrl = QQ_CDN_URL + purl
        if (_0x6a04(fullUrl)) return fullUrl
      }
    }
    return null
  })
}

var _0x6c0c = function(source, musicInfo, quality) {
  if (source !== _g(100)) return Promise.reject(new Error(_g(28)))
  var songmid = musicInfo.songmid || musicInfo.strMediaMid || musicInfo.id || ''
  var mediaMid = musicInfo.strMediaMid || songmid
  if (!songmid) return Promise.reject(new Error(_g(29)))
  
  
  
  var formatMap = {
    '128k': [{ prefix: 'C400', ext: 'm4a' }],
    '192k': [{ prefix: 'M800', ext: 'mp3' }, { prefix: 'C400', ext: 'm4a' }],
    '320k': [{ prefix: 'M800', ext: 'mp3' }, { prefix: 'C400', ext: 'm4a' }],
    'flac': [{ prefix: 'F000', ext: 'flac' }, { prefix: 'M800', ext: 'mp3' }],
    'flac24bit': [{ prefix: 'D000', ext: 'flac' }, { prefix: 'F000', ext: 'flac' }, { prefix: 'M800', ext: 'mp3' }],
    'hires': [{ prefix: 'D000', ext: 'flac' }, { prefix: 'F000', ext: 'flac' }, { prefix: 'M800', ext: 'mp3' }],
    'dolby': [{ prefix: 'D000', ext: 'flac' }, { prefix: 'F000', ext: 'flac' }, { prefix: 'M800', ext: 'mp3' }],
    'atmos': [{ prefix: 'D000', ext: 'flac' }, { prefix: 'F000', ext: 'flac' }, { prefix: 'M800', ext: 'mp3' }],
    'atmos_plus': [{ prefix: 'D000', ext: 'flac' }, { prefix: 'F000', ext: 'flac' }, { prefix: 'M800', ext: 'mp3' }],
    'jyeffect': [{ prefix: 'D000', ext: 'flac' }, { prefix: 'F000', ext: 'flac' }, { prefix: 'M800', ext: 'mp3' }],
    'sky': [{ prefix: 'D000', ext: 'flac' }, { prefix: 'F000', ext: 'flac' }, { prefix: 'M800', ext: 'mp3' }],
    'jymaster': [{ prefix: 'D000', ext: 'flac' }, { prefix: 'F000', ext: 'flac' }, { prefix: 'M800', ext: 'mp3' }],
    'master': [{ prefix: 'D000', ext: 'flac' }, { prefix: 'F000', ext: 'flac' }, { prefix: 'M800', ext: 'mp3' }]
  }
  var formats = formatMap[quality] || formatMap['320k']
  
  var tryFormat = function(index) {
    if (index >= formats.length) {
      return Promise.reject(new Error(_g(30)))
    }
    var fmt = formats[index]
    var filename = fmt.prefix + mediaMid + '.' + fmt.ext
    return _qqVkeyRequest(filename, songmid).then(function(url) {
      if (url) return url
      return tryFormat(index + 1)
    })
  }
  return tryFormat(0)
}

var YNX_TX_URL = _dec('ynx_tx')
var YNX_TX2_URL = _dec('ynx_tx2')
var YNX_APIKEY = _dec('ynx_apikey_a') + _dec('ynx_apikey_b')

var _checkYnxQuality = function(quality, url) {
  if (!url) return false
  var q = String(quality || '128k').toLowerCase()
  
  if (q === '128k') return true
  
  if (q === '320k' || q === '192k') {
    return url.indexOf('C400') === -1
  }
  
  if (q === 'flac' || q === 'flac24bit' || q === 'hires' || q === 'dolby' || q === 'atmos' || q === 'atmos_plus' || q === 'jyeffect' || q === 'sky' || q === 'jymaster' || q === 'master') {
    return url.indexOf('C400') === -1
  }
  return true
}

var _0x6c01 = function(source, musicInfo, quality) {
  if (source !== _g(100)) return Promise.reject(new Error(_g(31)))
  var songmid = _0x6a06('tx', musicInfo)
  if (!songmid) return Promise.reject(new Error(_g(32)))
  
  
  var typeMap = { '128k': '\u4f4e\u54c1\u8d28', '192k': 'HQ\u9ad8\u54c1\u8d28', '320k': 'HQ\u9ad8\u54c1\u8d28', 'flac': 'SQ\u65e0\u635f', 'hires': 'SQ\u65e0\u635f', 'flac24bit': '\u81fb\u54c1\u5168\u666f\u58f0', 'dolby': '\u81fb\u54c1\u5168\u666f\u58f0', 'atmos': '\u81fb\u54c1\u5168\u666f\u58f0', 'atmos_plus': '\u81fb\u54c1\u5168\u666f\u58f0', 'jyeffect': '\u81fb\u54c1\u5168\u666f\u58f0', 'sky': '\u81fb\u54c1\u5168\u666f\u58f0', 'jymaster': '\u81fb\u54c1\u6bcd\u5e26', 'master': '\u81fb\u54c1\u6bcd\u5e26' }
  var type = encodeURIComponent(typeMap[quality] || 'HQ\u9ad8\u54c1\u8d28')
  
  return _0x6a02(YNX_TX_URL + '?type=' + type + '&mid=' + encodeURIComponent(String(songmid)) + '&apikey=' + YNX_APIKEY, {
    method: 'GET',
  }).then(function(body) {
    if (body && body.code === 0 && body.data && body.data.music) {
      var musicUrl = body.data.music
      if (_0x6a04(musicUrl)) {
        if (_checkYnxQuality(quality, musicUrl)) return musicUrl
        throw new Error(_g(33))
      }
    }
    
    return _0x6a02(YNX_TX2_URL + '?mid=' + encodeURIComponent(String(songmid)), {
      method: 'GET',
    }).then(function(body2) {
      if (body2) {
        
        var fields = ['song_play_url_hq', 'song_play_url_standard', 'song_play_url']
        if (quality === 'flac' || quality === 'flac24bit') {
          fields = ['song_play_url_pq', 'song_play_url_sq', 'song_play_url_hq', 'song_play_url_standard', 'song_play_url']
        } else if (quality === '128k') {
          fields = ['song_play_url_standard', 'song_play_url', 'song_play_url_fq']
        }
        for (var i = 0; i < fields.length; i++) {
          var url = body2[fields[i]]
          if (url && _0x6a04(url)) {
            if (_checkYnxQuality(quality, url)) return url
          }
        }
      }
      throw new Error(_g(34))
    })
  })
}

var NIANXIN_WY_URL = _dec('nianxin_wy')

var _0x6c08 = function(source, musicInfo, quality) {
  if (source !== _g(102)) return Promise.reject(new Error(_g(35)))
  var songId = musicInfo.songId || musicInfo.musicId || musicInfo.id || ''
  if (!songId) return Promise.reject(new Error(_g(36)))
  var levelMap = { '128k': 'standard', '192k': 'exhigh', '320k': 'exhigh', 'flac': 'lossless', 'hires': 'hires', 'flac24bit': 'hires', 'jyeffect': 'jyeffect', 'sky': 'sky', 'jymaster': 'jymaster', 'dolby': 'dolby', 'atmos': 'dolby', 'atmos_plus': 'dolby', 'master': 'jymaster' }
  var level = levelMap[quality] || 'exhigh'
  return _0x6a02(NIANXIN_WY_URL + '?id=' + encodeURIComponent(String(songId)) + '&level=' + level, {
    method: 'GET',
  }).then(function(body) {
    if (body && body.code === 200 && body.url && _0x6a04(body.url)) return body.url.trim()
    throw new Error(_g(70) + (body && body.msg ? body.msg : '\u672a\u8fd4\u56de\u6709\u6548\u94fe\u63a5'))
  })
}

var WWWWEB_URL = _dec('wwwweb')
var _0x6c0a = function(source, musicInfo, quality) {
  if (source !== _g(102) && source !== _g(103)) return Promise.reject(new Error(_g(37)))
  var songId = _0x6a06(source, musicInfo)
  if (!songId) return Promise.reject(new Error(_g(38)))
  return _0x6a02(WWWWEB_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'lx-\u006dusic-request/2.9.0' },
    body: JSON.stringify({ source: source, musicId: String(songId), quality: quality || '320k' }),
    timeout: 6000,
  }).then(function(body) {
    if (body && body.code === 200 && body.url && _0x6a04(body.url)) return body.url
    throw new Error(_g(71) + (body && body.message ? body.message : '\u672a\u8fd4\u56de\u6709\u6548\u94fe\u63a5'))
  })
}

var VKEYS_TX_URL = _dec('vkeys_tx')
var _0x6c04 = function(source, musicInfo, quality) {
  if (source !== _g(100)) return Promise.reject(new Error(_g(43)))
  var songId = _0x6a06('tx', musicInfo)
  if (!songId) return Promise.reject(new Error(_g(44)))
  return _0x6a02(VKEYS_TX_URL + '?mid=' + encodeURIComponent(String(songId)), {
    method: 'GET',
    timeout: 6000,
  }).then(function(body) {
    var u = body && body.data && (body.data.url || body.data.link)
    if (u && _0x6a04(u)) return u
    if (body && body.url && _0x6a04(body.url)) return body.url
    throw new Error(_g(74) + (body && body.message ? body.message : '\u672a\u8fd4\u56de\u6709\u6548\u94fe\u63a5'))
  })
}

var MIGU_SEARCH_URL = _dec('migu_search')
var MIGU_LISTEN_URL = _dec('migu_listen')

var _isContentId = function(id) {
  return /^\d{18}$/.test(String(id || ''))
}

var _0x6c0d = function(source, musicInfo, quality) {
  if (source !== _g(101)) return Promise.reject(new Error(_g(45)))
  var toneMap = { '128k': 'PQ', '192k': 'HQ', '320k': 'HQ', 'flac': 'SQ', 'hires': 'SQ', 'flac24bit': 'ZQ', 'atmos': 'ZQ', 'atmos_plus': 'ZQ', 'master': 'ZQ' }
  var toneFlag = toneMap[quality] || 'HQ'
  var rawId = _0x6a06('mg', musicInfo)

  var buildListen = function(contentId, copyrightId) {
    var u = MIGU_LISTEN_URL + '?toneFlag=' + toneFlag + '&contentId=' + encodeURIComponent(String(contentId))
    if (copyrightId) u += '&copyrightId=' + encodeURIComponent(String(copyrightId))
    return u + '&netType=01&resourceType=2&formatType=' + toneFlag + '&channel=014000D'
  }

  
  var resolveListen = function(contentId, copyrightId) {
    var listenUrl = buildListen(contentId, copyrightId)
    return _0x6a01(listenUrl, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36',
        'Referer': _dec('migu_referer_app'),
      },
      timeout: 6000,
    }).then(function(resp) {
      var h = resp.headers || {}
      var loc = h.location || h.Location
      if (loc && _0x6a04(loc)) return loc
      var body = resp.body
      if (body && body.data && body.data.url && _0x6a04(body.data.url)) return body.data.url
      if (body && body.url && _0x6a04(body.url)) return body.url
      
      if (body && typeof body === 'object' && (body.info || body.msg || body.code)) {
        throw new Error(_g(75) + (body.info || body.msg || '\u65e0\u8bd5\u542c\u5730\u5740'))
      }
      return listenUrl
    })
  }

  
  var rawCrid = musicInfo.copyrightId ? String(musicInfo.copyrightId) : ''
  if (_isContentId(rawId) && rawCrid && !_isContentId(rawCrid)) {
    return resolveListen(rawId, rawCrid)
  }

  var keyword = _0x6a08(musicInfo)
  if (!keyword) return Promise.reject(new Error(_g(46)))
  return _0x6a02(MIGU_SEARCH_URL + '?keyword=' + encodeURIComponent(keyword) + '&pageNo=1&pageSize=5', {
    method: 'GET',
    headers: {
      'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36',
      'Referer': _dec('migu_referer'),
    },
    timeout: 6000,
  }).then(function(body) {
    var list = body && body.data
    if (!list || !list.length) throw new Error(_g(47))
    
    var picked = null
    var wantName = String(musicInfo.name || musicInfo.songName || '')
    var wantSinger = String(musicInfo.singer || musicInfo.artist || '')
    for (var i = 0; i < list.length; i++) {
      var sameName = !wantName || String(list[i].songName || '') === wantName
      var sameSinger = !wantSinger || String(list[i].singer || '').indexOf(wantSinger) !== -1
      if (sameName && sameSinger) { picked = list[i]; break }
      if (!picked && sameName) picked = list[i]
    }
    if (!picked) picked = list[0]
    var contentId = picked.contentId || picked.songId || ''
    if (!contentId) throw new Error(_g(48))
    return resolveListen(contentId, picked.copyrightId || '')
  })
}

var SHOUJI_TX_URL = _dec('shouji_tx_a') + _dec('shouji_tx_b') + _dec('shouji_tx_c')

var _0x6c0f = function(source, musicInfo, quality) {
  if (source !== _g(100)) return Promise.reject(new Error(_g(51)))
  var songmid = _0x6a06('tx', musicInfo) || _0x6a05(musicInfo)
  if (!songmid) return Promise.reject(new Error(_g(52)))
  return _0x6a02(SHOUJI_TX_URL + '&mid=' + encodeURIComponent(String(songmid)), {
    method: 'GET',
    timeout: 5000,
  }).then(function(body) {
    var u = body && (body.url || (body.data && body.data.url)) || ''
    if (_0x6a04(u)) return u
    throw new Error(_g(53))
  })
}

var VKEYS_V2_URL = _dec('vkeys_tx_v2')

var _0x6c05 = function(source, musicInfo, quality) {
  if (source !== _g(100)) return Promise.reject(new Error(_g(55)))
  var songmid = _0x6a06('tx', musicInfo)
  if (!songmid) return Promise.reject(new Error(_g(56)))
  var qMap = { '128k': '6', '192k': '7', '320k': '8', 'flac': '10', 'flac24bit': '11', 'hires': '11', 'jyeffect': '11', 'sky': '11', 'dolby': '11', 'atmos': '11', 'atmos_plus': '11', 'jymaster': '11', 'master': '11' }
  var qc = qMap[quality] || '8'
  return _0x6a02(VKEYS_V2_URL + '?mid=' + encodeURIComponent(String(songmid)) + _g(91) + qc, {
    method: 'GET',
    timeout: 6000,
  }).then(function(body) {
    var u = body && body.data && (body.data.url || body.data.link)
    if (u && _0x6a04(u)) return u
    throw new Error(_g(78) + ((body && (body.message || body.msg)) || '\u672a\u8fd4\u56de\u6709\u6548\u94fe\u63a5'))
  })
}

var AACAB_TX_URL = _dec('aa_cab_tx')

var _0x6c11 = function(source, musicInfo, quality) {
  if (source !== _g(100)) return Promise.reject(new Error(_g(57)))
  var keyword = _0x6a08(musicInfo)
  if (!keyword) return Promise.reject(new Error(_g(58)))
  
  
  var tMap = { '128k': '0', '192k': '1', '320k': '1', 'flac': '4', 'flac24bit': '4', 'hires': '4', 'jyeffect': '4', 'sky': '4', 'dolby': '4', 'atmos': '4', 'atmos_plus': '4', 'jymaster': '4', 'master': '4' }
  var t = tMap[quality] || '1'
  return _0x6a02(AACAB_TX_URL + '?msg=' + encodeURIComponent(keyword) + '&n=1&type=' + t, {
    method: 'GET',
    timeout: 6000,
  }).then(function(body) {
    if (body) {
      var u = (body.data && (body.data.music || body.data.url)) || body.playUrl || body.url
      if (u && _0x6a04(u)) return u
    }
    throw new Error(_g(59))
  })
}

var OIAPI_MIGU_URL = _dec('oiapi_migu')

var _0x6c12 = function(source, musicInfo, quality) {
  if (source !== _g(101)) return Promise.reject(new Error(_g(60)))
  var keyword = _0x6a08(musicInfo)
  if (!keyword) return Promise.reject(new Error(_g(61)))
  var brMap = { '128k': 'LQ', '192k': 'HQ', '320k': 'HQ', 'flac': 'SQ', 'flac24bit': 'SQ', 'hires': 'SQ', 'jyeffect': 'SQ', 'sky': 'SQ', 'dolby': 'SQ', 'atmos': 'SQ', 'atmos_plus': 'SQ', 'jymaster': 'SQ', 'master': 'SQ' }
  var br = brMap[quality] || 'HQ'
  return _0x6a02(OIAPI_MIGU_URL + '?msg=' + encodeURIComponent(keyword) + '&br=' + br + '&n=1', {
    method: 'GET',
    timeout: 6000,
  }).then(function(body) {
    var u = body && ((body.data && body.data.url) || body.url)
    if (u && _0x6a04(u)) return u
    throw new Error(_g(62))
  })
}

var _0x6d02 = _dec('kw_mobi')

var _0x6c13 = function(source, musicInfo, quality) {
  if (source !== _g(103)) return Promise.reject(new Error(_g(63)))
  var rid = _0x6a06('kw', musicInfo)
  if (!rid) return Promise.reject(new Error(_g(64)))
  
  var q = String(quality || '128k').toLowerCase()
  var lossless = q !== '128k' && q !== '192k' && q !== '320k'
  var br = q === '128k' ? '128kmp3' : (lossless ? '2000kflac' : '320kmp3')
  return _0x6a02(_0x6d02 + '?f=web&user=0&source=kwplayerhd_ar_6.6.6.6_tianbao_T1A_qirui.apk&type=convert_url_with_sign&rid=' + encodeURIComponent(String(rid)) + '&br=' + br, {
    method: 'GET',
    headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36' },
    timeout: 5000,
  }).then(function(body) {
    var data = body && body.data
    var u = data && data.url
    if (!u || !_0x6a04(u)) throw new Error(_g(79) + ((body && (body.msg || body.message)) || '\u83b7\u53d6\u5931\u8d25'))
    
    var fmt = String(data.format || '').toLowerCase()
    var rate = Number(data.bitrate || 0)
    if (lossless) {
      if (fmt !== 'flac' && !(rate >= 1000)) throw new Error(_g(79) + _g(107))
    } else if (q === '320k' || q === '192k') {
      if (fmt !== 'flac' && !(rate >= 320)) throw new Error(_g(79) + _g(107))
    }
    return u
  })
}

const _0x6b00 = [
  
  { name: _g(0),       fetch: _0x6c01,       sources: [_g(100)], txTier: 2 },
  { name: _g(1),     fetch: _0x6c02,     sources: [_g(103)] },
  { name: _g(2),       fetch: _0x6c03,   sources: [_g(100)], txTier: 1 },
  { name: _g(3),    fetch: _0x6c04,     sources: [_g(100)], txTier: 1 },
  { name: _g(4),  fetch: _0x6c05,     sources: [_g(100)], txTier: 1 },
  { name: _g(5),       fetch: _0x6c06,   sources: [_g(99)] },
  { name: _g(7),        fetch: _0x6c08,   sources: [_g(102)] },
  { name: _g(9),       fetch: _0x6c0a,      sources: [_g(102), _g(103)] },
  { name: _g(10),     fetch: _0x6c0b,    sources: [_g(102)] },
  
  { name: _g(11),   fetch: _0x6c0c,      sources: [_g(100)], txTier: 2 },
  { name: _g(12),     fetch: _0x6c0d,    sources: [_g(101)] },
  
  { name: _g(14),       fetch: _0x6c0f,    sources: [_g(100)], txTier: 2 },
  
  { name: _g(16),       fetch: _0x6c11,     sources: [_g(100)], txTier: 2 },
  { name: _g(17),    fetch: _0x6c12,   sources: [_g(101)] },
  { name: _g(18),      fetch: _0x6c13,      sources: [_g(103)] },
]

var RACE_TIMEOUT = 4000

var _0x6b1c = function(apiSource, source, musicInfo, quality) {
  try {
    return apiSource.fetch(source, musicInfo, quality)
  } catch (e) {
    return Promise.reject(e)
  }
}

var _0x6b02 = function(candidates, source, musicInfo, quality) {
  if (candidates.length === 0) {
    return Promise.reject(new Error(_g(65)))
  }
  
  if (candidates.length === 1) {
    var t0 = Date.now()
    return _0x6a03(_0x6b1c(candidates[0], source, musicInfo, quality), RACE_TIMEOUT).then(function(url) {
      var elapsed = Date.now() - t0
      var ok = !!(url && _0x6a04(url))
      _0x6b04(source, candidates[0].name, ok, elapsed, quality)
      if (ok) return url
      return Promise.reject(new Error(candidates[0].name + ': \u65e0\u6548URL'))
    }).catch(function(e) {
      var elapsed = Date.now() - t0
      _0x6b04(source, candidates[0].name, false, elapsed, quality)
      _0x6b05(source, quality, candidates)
      throw new Error(_0x6b19(e && e.message ? e.message : e))
    })
  }
  
  var errors = []
  var resolved = false
  var aborts = []
  var abortAll = function() {
    for (var k = 0; k < aborts.length; k++) {
      try { aborts[k]() } catch (e) {}
    }
    aborts = []
  }
  return new Promise(function(resolve, reject) {
    var pending = candidates.length
    var onSettled = function() {
      pending--
      if (pending === 0 && !resolved) {
        _0x6b05(source, quality, candidates)
        abortAll()
        reject(new Error(_0x6b19(_g(80) + errors.join('\n'))))
      }
    }
    for (var i = 0; i < candidates.length; i++) {
      (function(apiSource) {
        var t0 = Date.now()
        var raw = _0x6b1c(apiSource, source, musicInfo, quality)
        aborts.push(function() {
          try { if (raw && typeof raw.abort === 'function') raw.abort() } catch (e) {}
        })
        _0x6a03(raw, RACE_TIMEOUT).then(function(url) {
          if (resolved) return
          var elapsed = Date.now() - t0
          if (url && _0x6a04(url)) {
            _0x6b04(source, apiSource.name, true, elapsed, quality)
            resolved = true
            abortAll()
            resolve(url)
          } else {
            _0x6b04(source, apiSource.name, false, elapsed, quality)
            errors.push(apiSource.name + ': \u65e0\u6548URL')
            onSettled()
          }
        }).catch(function(e) {
          if (resolved) return
          var elapsed = Date.now() - t0
          _0x6b04(source, apiSource.name, false, elapsed, quality)
          errors.push(apiSource.name + ': ' + (e.message || e))
          onSettled()
        })
      })(candidates[i])
    }
  })
}

var _0x6b03 = function(tier1, tier2, source, musicInfo, quality) {
  if (tier1.length === 0 && tier2.length === 0) {
    return Promise.reject(new Error(_g(65)))
  }
  if (tier2.length === 0) return _0x6b02(tier1, source, musicInfo, quality)
  if (tier1.length === 0) return _0x6b02(tier2, source, musicInfo, quality)

  var errors = []
  var resolved = false
  var settled = 0
  var totalPending = tier1.length + tier2.length
  var aborts = []
  var tier2Timer = null
  var allTier = tier1.concat(tier2)
  var abortAll = function() {
    for (var k = 0; k < aborts.length; k++) {
      try { aborts[k]() } catch (e) {}
    }
    aborts = []
  }

  return new Promise(function(resolve, reject) {
    var onSettled = function() {
      settled++
      if (settled === totalPending && !resolved) {
        if (tier2Timer) { clearTimeout(tier2Timer); tier2Timer = null }
        _0x6b05(source, quality, allTier)
        abortAll()
        reject(new Error(_0x6b19(_g(80) + errors.join('\n'))))
      }
    }
    var launch = function(apiSource) {
      if (resolved) return
      var t0 = Date.now()
      var raw = _0x6b1c(apiSource, source, musicInfo, quality)
      aborts.push(function() {
        try { if (raw && typeof raw.abort === 'function') raw.abort() } catch (e) {}
      })
      _0x6a03(raw, RACE_TIMEOUT).then(function(url) {
        if (resolved) return
        var elapsed = Date.now() - t0
        if (url && _0x6a04(url)) {
          _0x6b04(source, apiSource.name, true, elapsed, quality)
          resolved = true
          if (tier2Timer) { clearTimeout(tier2Timer); tier2Timer = null }
          abortAll()
          resolve(url)
        } else {
          _0x6b04(source, apiSource.name, false, elapsed, quality)
          errors.push(apiSource.name + ': \u65e0\u6548URL')
          onSettled()
        }
      }).catch(function(e) {
        if (resolved) return
        var elapsed = Date.now() - t0
        _0x6b04(source, apiSource.name, false, elapsed, quality)
        errors.push(apiSource.name + ': ' + (e.message || e))
        onSettled()
      })
    }

    
    for (var i = 0; i < tier1.length; i++) launch(tier1[i])
    
    if (typeof setTimeout === 'function') {
      tier2Timer = setTimeout(function() {
        tier2Timer = null
        if (resolved) return
        for (var j = 0; j < tier2.length; j++) launch(tier2[j])
      }, 300)
    } else {
      for (var k = 0; k < tier2.length; k++) launch(tier2[k])
    }
  })
}

const _0x6b01 = function(source, musicInfo, quality) {
  
  if (_scriptDisabled) {
    return Promise.reject(new Error(_g(66)))
  }
  
  quality = _0x6b09(quality)
  
  var candidates = []
  for (var i = 0; i < _0x6b00.length; i++) {
    if (_0x6b00[i].sources.indexOf(source) !== -1) {
      candidates.push(_0x6b00[i])
    }
  }
  if (candidates.length === 0) {
    return Promise.reject(new Error(_g(81) + source))
  }
  
  candidates = _0x6b0a(candidates, source)
  
  var healthy = []
  for (var h = 0; h < candidates.length; h++) {
    if (!_0x6b1a(candidates[h].name)) healthy.push(candidates[h])
  }
  if (healthy.length > 0) candidates = healthy
  
  
  if (source === _g(100)) {
    var tier1 = []
    var tier2 = []
    for (var j = 0; j < candidates.length; j++) {
      if (candidates[j].txTier === 1) tier1.push(candidates[j])
      else tier2.push(candidates[j])
    }
    return _0x6b03(tier1, tier2, source, musicInfo, quality).then(function(url) {
      return _0x6a09(url)
    })
  }
  return _0x6b02(candidates, source, musicInfo, quality).then(function(url) {
    return _0x6a09(url)
  })
}

const _0x6b10 = {
  [_g(103)]: {
    [_g(98)]: function(musicInfo, quality) {
      return _0x6b01('kw', musicInfo, quality)
    },
  },
  [_g(99)]: {
    [_g(98)]: function(musicInfo, quality) {
      return _0x6b01('kg', musicInfo, quality)
    },
  },
  [_g(100)]: {
    [_g(98)]: function(musicInfo, quality) {
      return _0x6b01('tx', musicInfo, quality)
    },
  },
  [_g(102)]: {
    [_g(98)]: function(musicInfo, quality) {
      return _0x6b01('wy', musicInfo, quality)
    },
  },
  [_g(101)]: {
    [_g(98)]: function(musicInfo, quality) {
      return _0x6b01('mg', musicInfo, quality)
    },
  },
}

on(EVENT_NAMES.request, function(params) {
  try {
    var source = params ? params.source : ''
    var action = params ? params.action : ''
    var info = (params && params.info) || {}
    switch (action) {
      case _g(98): {
        var api = _0x6b10[source]
        if (!api || typeof api[_g(98)] !== 'function') {
          return Promise.reject(new Error(_g(82) + source))
        }
        if (!info.musicInfo) {
          return Promise.reject(new Error(_g(67)))
        }
        return api[_g(98)](info.musicInfo, info.type).catch(function(err) {
          _0x6b0f(err)
          return Promise.reject(err)
        })
      }
      default:
        _0x6b0e('action(' + action + ') not support')
        return Promise.reject(new Error(_g(68)))
    }
  } catch (e) {
    return Promise.reject(e)
  }
})

var SCRIPT_VERSION = 'v2.2.2-261031-fix'

var _parseVersion = function(v) {
  var s = String(v || '').trim().replace(/^v/i, '')
  var m = /^(\d+(?:\.\d+)*)(?:RC\d+)?(?:-(\d{6}))?(-fix)?$/i.exec(s)
  if (!m) return { nums: [], date: 0, fix: 0 }
  return {
    nums: m[1].split('.').map(function(n) { return parseInt(n, 10) || 0 }),
    date: m[2] ? parseInt(m[2], 10) : 0,
    fix: m[3] ? 1 : 0
  }
}

var _compareVersion = function(v1, v2) {
  var a = _parseVersion(v1)
  var b = _parseVersion(v2)
  var len = Math.max(a.nums.length, b.nums.length)
  for (var i = 0; i < len; i++) {
    var na = a.nums[i] || 0
    var nb = b.nums[i] || 0
    if (na > nb) return 1
    if (na < nb) return -1
  }
  if (a.date !== b.date) return a.date > b.date ? 1 : -1
  if (a.fix !== b.fix) return a.fix > b.fix ? 1 : -1
  return 0
}

var _pendingMsgs = []

var _alertSent = false
var _0x6b0b = function(text) {
  if (!text) return
  
  if (_alertSent) return
  _pendingMsgs.push(String(text))
}

var _0x6b0c = function(updateUrl) {
  if (_alertSent) {
    _pendingMsgs = []
    return false
  }
  if (_pendingMsgs.length === 0) return false
  var log = _pendingMsgs.join('\n\n')
  if (log.length > 1024) log = log.substring(0, 1024)
  _pendingMsgs = []
  
  _alertSent = true
  
  var data = { log: log, updateUrl: updateUrl || '' }
  if (typeof send !== 'function') {
    _0x6b16('fail', '\u5ba2\u6237\u7aef\u4e0d\u652f\u6301 updateAlert')
    return true
  }
  try {
    var ret = send(EVENT_NAMES.updateAlert, data)
    
    if (ret && typeof ret.then === 'function') {
      ret.then(function() {
        _0x6b16('ok')
      }, function(e) {
        _0x6b16('fail', e && e.message ? e.message : e)
      })
    } else {
      _0x6b16('ok')
    }
  } catch (e) {
    _0x6b16('fail', e && e.message ? e.message : e)
  }
  return true
}

var _maxQuality = ''

var _EXTRA_QUALITYS = ['192k', 'hires', 'dolby', 'atmos', 'atmos_plus', 'jyeffect', 'sky', 'jymaster', 'master']

var _qualityRank = { standard: 0, '128k': 1, '192k': 2, '320k': 3, 'flac': 4, 'hires': 5, 'flac24bit': 6, dolby: 7, atmos: 7, atmos_plus: 7, jyeffect: 7, sky: 7, jymaster: 8, master: 8 }
var _0x6b09 = function(quality) {
  if (!_maxQuality) return quality
  var q = String(quality || '128k').toLowerCase()
  var cap = String(_maxQuality).toLowerCase()
  var rq = _qualityRank[q]
  var rc = _qualityRank[cap]
  
  if (rq === undefined || rc === undefined || rq <= rc) return quality
  return cap
}

var _scriptDisabled = false

var _sourcePriority = {}

var _0x6b0a = function(candidates, source) {
  var order = _sourcePriority ? _sourcePriority[source] : null
  if (!order || order.length === 0) return candidates
  var idx = {}
  for (var i = 0; i < order.length; i++) idx[order[i]] = i
  return candidates.slice().sort(function(a, b) {
    var ia = idx[a.name] !== undefined ? idx[a.name] : 9999
    var ib = idx[b.name] !== undefined ? idx[b.name] : 9999
    return ia - ib
  })
}

var _isOn = function(v) {
  if (v === true) return true
  if (v === false || v === null || v === undefined) return false
  if (typeof v === 'number') return v !== 0
  var s = String(v).toLowerCase()
  return s !== '' && s !== '0' && s !== 'false' && s !== 'off' && s !== 'no'
}

var _panelBusy = false
var _panelPolled = false
var _panelTimer = null
var _panelRetried = false
var _checkFailReported = false

var _0x6b18 = function(msg) {
  if (_checkFailReported) return
  _checkFailReported = true
  _0x6b16('fail', _g(114) + String(msg || '').substring(0, 160))
}

var _0x6b1d = function() {
  if (_panelRetried) return
  _panelRetried = true
  if (typeof setTimeout !== 'function') return
  setTimeout(function() {
    try { _0x6b0d() } catch (e) {}
  }, 8000)
}

var _0x6b0d = function() {
  if (!PANEL_REPORT_URL) return
  if (_panelBusy) return
  
  var apiUrl = PANEL_REPORT_URL.replace(/\/report\.php.*$/, _g(83))
  if (apiUrl === PANEL_REPORT_URL) return
  
  apiUrl += _g(88) + encodeURIComponent(_userId || '')
  if (_clientType) apiUrl += '&client_type=' + encodeURIComponent(_clientType)
  if (_cachedClientIp) apiUrl += '&client_ip=' + encodeURIComponent(_cachedClientIp)
  if (_deviceFp) apiUrl += _g(106) + encodeURIComponent(_deviceFp)
  
  if (_panelPolled) apiUrl += '&no_notify=1'
  _panelBusy = true
  _0x6a02(apiUrl, { method: 'GET', timeout: 5000 }).then(function(raw) {
    _panelBusy = false
    var body = raw
    
    if (typeof body === 'string') {
      try { body = JSON.parse(body) } catch (e) { body = null }
    }
    if (!body || typeof body !== 'object') {
      _0x6b0f('[HeiMusic] \u9762\u677f\u54cd\u5e94\u65e0\u6cd5\u89e3\u6790\uff0c\u8df3\u8fc7\u672c\u6b21\u66f4\u65b0\u68c0\u67e5')
      _0x6b18('\u9762\u677f\u54cd\u5e94\u65e0\u6cd5\u89e3\u6790')
      _0x6b1d()
      return
    }
    _panelPolled = true
    _panelRetried = false
    _checkFailReported = false
    
    if (body.userId) _userId = String(body.userId)
    
    _pushUserIdOn = _isOn(body.push_user_id)
    
    if (_pushUserIdOn && _userId) {
      _0x6b0b('\u4f60\u7684\u7528\u6237ID\uff1a' + _userId + '\n\uff08\u8bf7\u52ff\u6cc4\u9732ID\uff0c\u5728\u6c47\u62a5\u95ee\u9898\u65f6\u8bf7\u5e26\u4e0a\u6b64ID\uff09')
    }
    
    _0x6b0b(body.broadcast)
    _0x6b0b(body.notify)
    
    if (body.max_quality !== undefined) _maxQuality = String(body.max_quality || '')
    
    if (body.source_priority && typeof body.source_priority === 'object') {
      _sourcePriority = body.source_priority
    }
    
    var disabled = body.disabled_versions
    var isDisabled = Object.prototype.toString.call(disabled) === '[object Array]' && disabled.indexOf(SCRIPT_VERSION) !== -1
    var below = body.disabled_below ? String(body.disabled_below) : ''
    if (!isDisabled && below && _compareVersion(SCRIPT_VERSION, below) < 0) isDisabled = true
    if (isDisabled) {
      _scriptDisabled = true
      _0x6b0b('\u60a8\u5f53\u524d\u4f7f\u7528\u7684\u7248\u672c ' + SCRIPT_VERSION + ' \u5df2\u88ab\u505c\u7528\uff0c\u8bf7\u5347\u7ea7\u5230\u6700\u65b0\u7248\u672c\u3002')
    }
    
    if (_isOn(body.blacklisted)) {
      _scriptDisabled = true
      _0x6b0b(_g(104))
    }
    
    var updateUrl = ''
    if (!isDisabled && body.version && _compareVersion(body.version, SCRIPT_VERSION) > 0) {
      _0x6b0b(body.log || ('\u53d1\u73b0\u65b0\u7248\u672c ' + body.version))
      updateUrl = body.updateUrl || ''
    }
    
    _0x6b0c(updateUrl)
  }).catch(function(e) {
    
    _panelBusy = false
    _0x6b0f('[HeiMusic] \u66f4\u65b0\u68c0\u67e5\u5931\u8d25\uff1a' + (e && e.message ? e.message : e))
    _0x6b18(e && e.message ? e.message : e)
    _0x6b1d()
  })
}

var _0x6b14 = function() {
  if (typeof setTimeout !== 'function') return
  
  if (typeof globalThis !== 'undefined' && globalThis.__HM_TEST__) return
  try { if (_panelTimer) clearTimeout(_panelTimer) } catch (e) {}
  _panelTimer = setTimeout(function() {
    try { _0x6b0d() } catch (e) {}
    _0x6b14()
  }, 55000 + Math.floor(Math.random() * 10000))
}

send(EVENT_NAMES.inited, {
  sources: {
    [_g(103)]: {
      name: '\u9177\u6211\u97f3\u4e50',
      type: 'music',
      actions: [_g(98)],
      qualitys: ['128k', '320k', 'flac', 'flac24bit'].concat(_EXTRA_QUALITYS),
    },
    [_g(99)]: {
      name: '\u9177\u72d7\u97f3\u4e50',
      type: 'music',
      actions: [_g(98)],
      qualitys: ['128k', '320k', 'flac', 'flac24bit'].concat(_EXTRA_QUALITYS),
    },
    [_g(100)]: {
      name: 'QQ\u97f3\u4e50',
      type: 'music',
      actions: [_g(98)],
      
      qualitys: ['128k', '320k', 'flac', 'flac24bit'].concat(_EXTRA_QUALITYS),
    },
    [_g(102)]: {
      name: '\u7f51\u6613\u4e91\u97f3\u4e50',
      type: 'music',
      actions: [_g(98)],
      qualitys: ['128k', '320k', 'flac', 'flac24bit'].concat(_EXTRA_QUALITYS),
    },
    [_g(101)]: {
      name: '\u54aa\u5495\u97f3\u4e50',
      type: 'music',
      actions: [_g(98)],
      qualitys: ['128k', '320k', 'flac', 'flac24bit'].concat(_EXTRA_QUALITYS),
    },
  },
})
try { _0x6b06() } catch (e) {}
try { _0x6b07() } catch (e) {}
try { _0x6b12() } catch (e) {}
try { _0x6b08() } catch (e) {}
try { _0x6b15() } catch (e) {}

try { _0x6b0d() } catch (e) {}
try { _0x6b14() } catch (e) {}

if (typeof globalThis !== 'undefined' && globalThis.__HM_TEST__) {
  globalThis.__hm_test = {
    version: SCRIPT_VERSION,
    API_SOURCES: _0x6b00,
    isValidUrl: _0x6a04,
    handleGetMusicUrl: _0x6b01,
    fetchVkeysV2: _0x6c05,
    fetchAaCabTx: _0x6c11,
    fetchOiapiMigu: _0x6c12,
    fetchKwMobi: _0x6c13,
    fetchNianxinKw: _0x6c02,
    fetchNianxinTx: _0x6c03,
    fetchNianxinKg: _0x6c06,
    normalizeUrl: _0x6a09,
    QUALITY_RANK: _qualityRank,
    EXTRA_QUALITYS: _EXTRA_QUALITYS,
    sortByPriority: function(c, s) { return _0x6b0a(c, s) },
    setPriority: function(p) { _sourcePriority = p },
    isDisabled: function() { return _scriptDisabled },
    handleReportResponse: _0x6b13,
    getUserId: function() { return _userId },
    getDeviceFp: function() { return _deviceFp },
    refreshPanel: _0x6b0d,
    compareVersion: _compareVersion,
    reportIp: _0x6b15,
    isSourceCooling: _0x6b1a,
    markSourceHealth: _0x6b1b,
    raceCandidates: _0x6b02,
    hasAlertSent: function() { return _alertSent },
    isPushIdOn: _isOn,
  }
}
})()
