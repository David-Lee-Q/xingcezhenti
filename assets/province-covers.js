/**
 * 省份封面主题：宣纸儒风。
 * 每套卷按地区（省 / 国考 / 深圳市考）匹配：宣纸底纹 + 省份地标墨影 + 竖排省名 + 朱红简称印。
 * 这里只负责封面美术层（SVG），立体书壳结构由 papers.css 负责。
 */
(function () {
  var PROVINCES = {};

  function add(name, abbr, accent, group, motif) {
    PROVINCES[name] = { name: name, abbr: abbr, accent: accent, group: group, motif: motif };
  }

  // 底纹：不同地域气质用不同淡墨纹样铺底（透明度很低，不抢标题）
  var PATTERNS = {
    wave: '<path d="M0 26 A 17 13 0 0 1 34 26" fill="none" stroke="var(--wash)" stroke-opacity=".16" stroke-width="1"/>' +
      '<path d="M-17 13 A 17 13 0 0 1 17 13" fill="none" stroke="var(--wash)" stroke-opacity=".12" stroke-width="1"/>' +
      '<path d="M17 13 A 17 13 0 0 1 51 13" fill="none" stroke="var(--wash)" stroke-opacity=".12" stroke-width="1"/>',
    cloud: '<path d="M4 22 q6 -10 14 -4 q6 -7 13 -1 q7 0 6 6 H4 Z" fill="none" stroke="var(--wash)" stroke-opacity=".16" stroke-width="1.1"/>' +
      '<path d="M26 34 q4 -6 9 -2 q5 -4 9 1" fill="none" stroke="var(--wash)" stroke-opacity=".12" stroke-width="1"/>',
    ridge: '<path d="M0 30 L14 12 L26 26 L40 8 L54 30" fill="none" stroke="var(--wash)" stroke-opacity=".1" stroke-width="1" stroke-linejoin="round"/>',
    dune: '<path d="M0 14 C 12 6 24 22 36 14 S 54 6 60 14" fill="none" stroke="var(--wash)" stroke-opacity=".16" stroke-width="1.1"/>' +
      '<path d="M0 34 C 12 26 24 42 36 34 S 54 26 60 34" fill="none" stroke="var(--wash)" stroke-opacity=".12" stroke-width="1"/>',
    diamond: '<path d="M0 16 L16 0 L32 16 L16 32 Z" fill="none" stroke="var(--wash)" stroke-opacity=".16" stroke-width="1.1"/>' +
      '<path d="M16 22 L28 16 L16 10 L4 16 Z" fill="var(--wash)" fill-opacity=".07"/>'
  };

  var PATTERN_SIZE = { wave: [34, 26], cloud: [56, 40], ridge: [54, 30], dune: [60, 40], diamond: [32, 32] };

  // 无匹配地区时的通用纹样（书卷 + 远山）
  var DEFAULT_ART = {
    name: '全国',
    abbr: '行',
    accent: '#3f5f7a',
    group: 'cloud',
    motif: '<g fill="var(--accent)" fill-opacity=".5">' +
      '<path d="M58 314 Q92 288 126 300 Q118 286 98 284 Q128 274 150 296 L150 340 L58 340 Z"/>' +
      '<path d="M150 296 Q184 274 210 288 Q190 288 180 302 Q214 296 242 316 L242 340 L150 340 Z"/>' +
      '<rect x="84" y="322" width="132" height="8" rx="1"/>' +
      '<path d="M104 322 Q150 300 196 322 L188 310 Q150 294 112 310 Z"/></g>'
  };

  var PROVINCE_ORDER = ['内蒙古', '黑龙江', '新疆', '西藏', '宁夏', '广西', '北京', '天津', '上海', '重庆', '河北', '山西', '辽宁', '吉林', '江苏', '浙江', '安徽', '福建', '江西', '山东', '河南', '湖北', '湖南', '广东', '海南', '四川', '贵州', '云南', '陕西', '甘肃', '青海', '深圳市考', '国考'];

  function parseProvince(text) {
    var s = String(text || '');
    if (/深圳市考|深圳/.test(s)) return '深圳市考';
    if (/国家公务员|国考/.test(s)) return '国考';
    for (var i = 0; i < PROVINCE_ORDER.length; i += 1) {
      if (PROVINCE_ORDER[i] !== '深圳市考' && PROVINCE_ORDER[i] !== '国考' && s.indexOf(PROVINCE_ORDER[i]) >= 0) return PROVINCE_ORDER[i];
    }
    return '';
  }

  var seq = 0;
  function register(name, entry) {
    seq += 1;
    entry.code = 'p' + seq;
    PROVINCES[name] = entry;
  }

  // 根据地区与卷名解析出封面主题；找不到时回落到通用纹样
  function resolve(exam, book) {
    var region = (book && book.region) || '';
    var name = PROVINCES[region] ? region : parseProvince(exam);
    var entry = PROVINCES[name] || DEFAULT_ART;
    return {
      name: region || entry.name,
      shortName: entry.name,
      abbr: entry.abbr,
      accent: entry.accent,
      wash: entry.wash || entry.accent,
      code: entry.code || 'pd',
      group: entry.group,
      motif: entry.motif
    };
  }

  function verticalName(name) {
    var chars = String(name || '').split('');
    var start = 86;
    return chars.map(function (ch, i) {
      return '<text x="268" y="' + (start + i * 15) + '">' + ch + '</text>';
    }).join('');
  }

  // 生成封面 SVG：宣纸底 + 竹简竖纹 + 双线框 + 省份底纹 + 淡墨大简称 + 地标墨影 + 竖排省名
  function svg(theme) {
    var id = theme.code;
    var size = PATTERN_SIZE[theme.group] || PATTERN_SIZE.cloud;
    var patternBody = PATTERNS[theme.group] || PATTERNS.cloud;
    var accent = theme.accent || '#3f5f7a';
    var out = '<svg class="book-art" viewBox="0 0 300 410" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<defs>' +
      '<linearGradient id="pg-' + id + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#faf4e6"/><stop offset=".5" stop-color="#f1e6cf"/><stop offset="1" stop-color="#e0cfae"/>' +
      '</linearGradient>' +
      '<pattern id="bt-' + id + '" width="32" height="410" patternUnits="userSpaceOnUse">' +
      '<path d="M16 0 V410" stroke="#8a6a3f" stroke-opacity=".1" stroke-width="1"/>' +
      '</pattern>' +
      '<pattern id="pt-' + id + '" width="' + size[0] + '" height="' + size[1] + '" patternUnits="userSpaceOnUse">' + patternBody + '</pattern>' +
      '</defs>' +
      '<rect width="300" height="410" fill="url(#pg-' + id + ')"/>' +
      '<rect width="300" height="410" fill="url(#bt-' + id + ')"/>' +
      '<rect width="300" height="410" fill="url(#pt-' + id + ')"/>' +
      '<g stroke="#9b7a4a" stroke-opacity=".1" stroke-width=".8" fill="none">' +
      '<path d="M12 44 C 40 40 60 52 92 46"/><path d="M180 222 C 210 218 232 228 266 224"/>' +
      '<path d="M24 150 C 54 144 76 154 108 148"/><path d="M168 196 C 200 192 226 200 262 194"/>' +
      '</g>' +
      '<rect x="16" y="16" width="268" height="378" rx="2" fill="none" stroke="#8a6a3f" stroke-opacity=".45"/>' +
      '<rect x="21" y="21" width="258" height="368" fill="none" stroke="#8a6a3f" stroke-opacity=".25"/>' +
      '<text x="34" y="360" font-size="188" font-weight="700" font-family="Songti SC, Noto Serif CJK SC, SimSun, serif" fill="var(--accent)" fill-opacity=".07">' + theme.abbr + '</text>' +
      '<g fill="#5f6b63" fill-opacity=".13">' +
      '<path d="M0 322 L48 284 L84 304 L126 262 L168 302 L208 276 L252 310 L300 286 L300 410 L0 410 Z"/>' +
      '</g>' +
      theme.motif +
      '<g fill="var(--accent)" fill-opacity=".68" font-size="10" font-family="Songti SC, Noto Serif CJK SC, SimSun, serif" text-anchor="middle">' +
      verticalName(theme.name) +
      '</g>' +
      '</svg>';
    // 美术层内部统一用 --accent/--wash 占位，这里按省份主色直接落色，避免依赖外部 CSS 变量
    return out.replace(/var\(--accent\)/g, accent).replace(/var\(--wash\)/g, theme.wash || accent);
  }

  // 省份登记表（地标视窗 300x410，剪影集中在 y 236~352，避开标题与底部题量）
  /* __PROVINCES__ */
  // 北京：天坛祈年殿
  add('北京', '京', '#8c2f2a', 'cloud', '<g fill="var(--accent)" fill-opacity=".5">' +
    '<rect x="64" y="338" width="172" height="8" rx="1"/><rect x="82" y="328" width="136" height="10"/><rect x="104" y="316" width="92" height="12"/>' +
    '<rect x="124" y="278" width="52" height="38"/>' +
    '<g fill="#f1e6cf" fill-opacity=".55"><rect x="130" y="286" width="4" height="30"/><rect x="142" y="286" width="4" height="30"/><rect x="154" y="286" width="4" height="30"/><rect x="166" y="286" width="4" height="30"/></g>' +
    '<path d="M84 282 Q150 262 216 282 L202 268 Q150 252 98 268 Z"/><path d="M98 262 Q150 242 202 262 L190 248 Q150 232 110 248 Z"/>' +
    '<path d="M114 240 Q150 220 186 240 L176 228 Q150 212 124 228 Z"/><path d="M142 218 L150 196 L158 218 Z"/><circle cx="150" cy="212" r="4"/></g>');

  // 天津：天津之眼与永乐桥
  add('天津', '津', '#2c5f8a', 'wave', '<g fill="none" stroke="var(--accent)" stroke-opacity=".55" stroke-width="4.5">' +
    '<circle cx="150" cy="204" r="60"/><path d="M150 204 L108 298 M150 204 L192 298" stroke-width="5"/>' +
    '<g stroke-width="2" stroke-opacity=".38"><path d="M150 144 V264 M90 204 H210 M108 162 L192 246 M192 162 L108 246"/></g></g>' +
    '<g fill="var(--accent)" fill-opacity=".52"><circle cx="150" cy="204" r="7"/><circle cx="150" cy="144" r="5"/><circle cx="210" cy="204" r="5"/><circle cx="150" cy="264" r="5"/><circle cx="90" cy="204" r="5"/>' +
    '<circle cx="108" cy="162" r="4"/><circle cx="192" cy="162" r="4"/><circle cx="192" cy="246" r="4"/><circle cx="108" cy="246" r="4"/>' +
    '<rect x="46" y="298" width="208" height="9" rx="2"/><path d="M58 340 Q150 304 242 340 L242 346 H58 Z"/></g>');

  // 河北：赵州桥
  add('河北', '冀', '#6b5334', 'ridge', '<g fill="var(--accent)" fill-opacity=".52">' +
    '<rect x="48" y="272" width="204" height="10" rx="1"/>' +
    '<g fill-opacity=".4"><rect x="58" y="262" width="3" height="10"/><rect x="84" y="262" width="3" height="10"/><rect x="110" y="262" width="3" height="10"/><rect x="136" y="262" width="3" height="10"/><rect x="162" y="262" width="3" height="10"/><rect x="188" y="262" width="3" height="10"/><rect x="214" y="262" width="3" height="10"/><rect x="240" y="262" width="3" height="10"/></g>' +
    '<path d="M54 346 Q150 236 246 346 L246 350 H210 Q188 292 150 292 Q112 292 90 350 H54 Z"/>' +
    '<g fill="#f1e6cf" fill-opacity=".72"><circle cx="84" cy="304" r="11"/><circle cx="216" cy="304" r="11"/><circle cx="114" cy="282" r="9"/><circle cx="186" cy="282" r="9"/></g></g>');

  // 山西：应县木塔
  add('山西', '晋', '#7a4a2a', 'ridge', '<g fill="var(--accent)" fill-opacity=".52">' +
    '<rect x="96" y="336" width="108" height="8" rx="1"/><rect x="112" y="318" width="76" height="18"/><path d="M94 320 Q150 306 206 320 L192 308 H108 Z"/>' +
    '<rect x="120" y="292" width="60" height="20"/><path d="M104 294 Q150 280 196 294 L184 282 H116 Z"/>' +
    '<rect x="126" y="268" width="48" height="18"/><path d="M112 270 Q150 258 188 270 L178 258 H122 Z"/>' +
    '<rect x="132" y="246" width="36" height="16"/><path d="M120 248 Q150 236 180 248 L172 236 H128 Z"/>' +
    '<rect x="138" y="226" width="24" height="14"/><path d="M126 228 Q150 214 174 228 L166 216 H134 Z"/><path d="M150 196 L158 218 H142 Z"/></g>');

  // 内蒙古：草原蒙古包
  add('内蒙古', '蒙', '#2f6a78', 'cloud', '<g fill="var(--accent)" fill-opacity=".5">' +
    '<path d="M104 340 L104 300 Q104 270 150 268 Q196 270 196 300 L196 340 Z"/>' +
    '<path d="M98 304 Q150 258 202 304 L194 288 Q150 246 106 288 Z"/>' +
    '<ellipse cx="150" cy="263" rx="19" ry="5" fill="#f1e6cf" fill-opacity=".55"/>' +
    '<path d="M138 340 V314 Q150 304 162 314 V340 Z" fill="#f1e6cf" fill-opacity=".62"/>' +
    '<path d="M106 322 H194" stroke="#f1e6cf" stroke-opacity=".38" stroke-width="2.2" fill="none"/>' +
    '<path d="M150 246 V222" stroke="var(--accent)" stroke-width="2.4" fill="none"/><path d="M150 222 L172 228 L150 234 Z"/></g>');

  // 辽宁：沈阳故宫大政殿
  add('辽宁', '辽', '#5a4a7a', 'cloud', '<g fill="var(--accent)" fill-opacity=".52">' +
    '<rect x="86" y="340" width="128" height="8" rx="1"/><rect x="100" y="330" width="100" height="10"/><rect x="108" y="288" width="84" height="42"/>' +
    '<g fill="#f1e6cf" fill-opacity=".55"><rect x="116" y="294" width="5" height="34"/><rect x="132" y="294" width="5" height="34"/><rect x="148" y="294" width="5" height="34"/><rect x="164" y="294" width="5" height="34"/><rect x="180" y="294" width="5" height="34"/></g>' +
    '<path d="M64 290 Q104 268 116 258 L150 214 L184 258 Q196 268 236 290 Q192 282 150 282 Q108 282 64 290 Z"/><circle cx="150" cy="196" r="4"/></g>');

  // 吉林：长白山天池
  add('吉林', '吉', '#3f6a5a', 'ridge', '<g fill="var(--accent)" fill-opacity=".5">' +
    '<path d="M36 342 L84 260 L106 292 L132 232 L156 284 L182 250 L214 300 L240 272 L268 342 Z"/></g>' +
    '<g fill="#f6efdd" fill-opacity=".82"><path d="M132 232 L146 258 L138 264 L128 254 Z"/><path d="M84 260 L96 278 L86 282 L78 272 Z"/><path d="M182 250 L196 274 L186 278 L176 266 Z"/><path d="M240 272 L250 288 L242 292 L234 282 Z"/></g>' +
    '<ellipse cx="150" cy="343" rx="52" ry="7" fill="var(--accent)" fill-opacity=".26"/>');
  // 黑龙江：圣索菲亚教堂洋葱顶
  add('黑龙江', '黑', '#3b5a80', 'ridge', '<g fill="var(--accent)" fill-opacity=".52">' +
    '<path d="M68 342 V304 L90 286 L112 304 V342 Z"/><path d="M188 342 V304 L210 286 L232 304 V342 Z"/>' +
    '<rect x="108" y="292" width="84" height="50"/>' +
    '<path d="M150 172 C 192 202 194 246 150 266 C 106 246 108 202 150 172 Z"/><rect x="112" y="278" width="76" height="16"/>' +
    '<path d="M150 146 V174 M141 156 H159" stroke="var(--accent)" stroke-width="3" fill="none"/>' +
    '<path d="M86 296 V314 M214 296 V314" stroke="#f1e6cf" stroke-opacity=".5" stroke-width="6"/></g>' +
    '<g fill="#f1e6cf" fill-opacity=".62"><path d="M139 342 V318 Q150 306 161 318 V342 Z"/>' +
    '<circle cx="124" cy="316" r="4"/><circle cx="176" cy="316" r="4"/></g>');

  // 上海：东方明珠
  add('上海', '沪', '#3b4a7a', 'wave', '<g fill="var(--accent)" fill-opacity=".52">' +
    '<rect x="66" y="340" width="168" height="8" rx="1"/><rect x="146" y="206" width="8" height="134"/>' +
    '<path d="M150 330 L104 344 L94 344 Q122 320 144 292 Z"/><path d="M150 330 L196 344 L206 344 Q178 320 156 292 Z"/>' +
    '<circle cx="150" cy="300" r="22"/><circle cx="150" cy="252" r="15"/><circle cx="150" cy="204" r="6"/><rect x="148" y="158" width="4" height="42"/>' +
    '<g fill="#f1e6cf" fill-opacity=".55"><circle cx="150" cy="300" r="9"/><circle cx="150" cy="252" r="6"/></g></g>');

  // 江苏：苏州园林花窗与梅枝
  add('江苏', '苏', '#4a6b7a', 'cloud', '<g fill="none" stroke="var(--accent)" stroke-opacity=".5">' +
    '<circle cx="150" cy="298" r="58" stroke-width="7"/><circle cx="150" cy="298" r="49" stroke-width="1.5" stroke-opacity=".35"/>' +
    '<g stroke-width="1.6" stroke-opacity=".35"><path d="M150 249 V347 M120 254 V342 M180 254 V342 M101 298 H199 M97 276 H203 M97 320 H203"/></g>' +
    '<path d="M74 232 Q104 236 128 250" stroke-width="2.6"/></g>' +
    '<g fill="var(--accent)" fill-opacity=".55"><circle cx="92" cy="234" r="4.2"/><circle cx="112" cy="242" r="3.6"/><circle cx="128" cy="250" r="3.2"/><circle cx="82" cy="242" r="3"/></g>');

  // 浙江：西湖与雷峰塔
  add('浙江', '浙', '#2f6b6a', 'wave', '<g fill="var(--accent)" fill-opacity=".42">' +
    '<path d="M24 346 Q78 316 122 324 Q150 302 186 318 Q230 312 276 346 Z"/></g>' +
    '<g fill="var(--accent)" fill-opacity=".54"><rect x="120" y="314" width="60" height="10"/>' +
    '<rect x="128" y="292" width="44" height="22"/><path d="M114 294 Q150 282 186 294 L176 282 H124 Z"/>' +
    '<rect x="132" y="270" width="36" height="20"/><path d="M120 272 Q150 260 180 272 L172 260 H128 Z"/>' +
    '<rect x="136" y="248" width="28" height="20"/><path d="M124 250 Q150 238 176 250 L168 238 H132 Z"/>' +
    '<rect x="140" y="228" width="20" height="18"/><path d="M128 230 Q150 218 172 230 L164 218 H136 Z"/><path d="M146 206 L150 192 L154 206 Z"/></g>');

  // 安徽：黄山迎客松
  add('安徽', '皖', '#4a5f3f', 'ridge', '<g fill="var(--accent)" fill-opacity=".42">' +
    '<path d="M24 344 L72 268 L98 304 L126 244 L152 292 L182 262 L214 310 L246 280 L280 344 Z"/></g>' +
    '<g fill="none" stroke="var(--accent)" stroke-opacity=".62" stroke-linecap="round">' +
    '<path d="M150 344 C 148 318 142 300 152 282 C 160 268 168 262 176 250" stroke-width="5"/>' +
    '<path d="M154 286 Q132 276 118 282" stroke-width="3"/><path d="M162 270 Q186 262 200 268" stroke-width="3"/>' +
    '<path d="M170 256 Q150 246 140 250" stroke-width="2.6"/></g>' +
    '<g fill="var(--accent)" fill-opacity=".52"><path d="M102 280 q14 -12 32 -4 q16 -10 34 0 q12 -4 20 4 q-18 8 -44 4 q-24 4 -42 -4 Z"/>' +
    '<path d="M182 264 q14 -10 30 -2 q10 -4 18 4 q-16 6 -30 2 q-12 2 -18 -4 Z"/>' +
    '<path d="M118 248 q12 -8 28 -2 q10 -4 16 4 q-14 6 -26 2 q-10 2 -18 -4 Z"/></g>');

  // 福建：客家土楼
  add('福建', '闽', '#8a4a2f', 'cloud', '<g fill="var(--accent)" fill-opacity=".52">' +
    '<path fill-rule="evenodd" d="M150 250 A 86 48 0 1 0 150 346 A 86 48 0 1 0 150 250 Z M150 274 A 50 24 0 1 1 150 322 A 50 24 0 1 1 150 274 Z"/>' +
    '<ellipse cx="150" cy="298" rx="32" ry="12" fill="var(--accent)" fill-opacity=".3"/></g>' +
    '<g fill="#f1e6cf" fill-opacity=".65"><circle cx="96" cy="322" r="2.4"/><circle cx="114" cy="332" r="2.4"/><circle cx="132" cy="338" r="2.4"/>' +
    '<circle cx="168" cy="338" r="2.4"/><circle cx="186" cy="332" r="2.4"/><circle cx="204" cy="322" r="2.4"/></g>');

  // 江西：滕王阁
  add('江西', '赣', '#5a3f6a', 'cloud', '<g fill="var(--accent)" fill-opacity=".52">' +
    '<rect x="70" y="338" width="160" height="8" rx="1"/><rect x="92" y="316" width="116" height="22"/>' +
    '<path d="M62 320 Q150 300 238 320 L216 304 Q150 288 84 304 Z"/>' +
    '<rect x="104" y="282" width="92" height="24"/><path d="M78 286 Q150 268 222 286 L202 270 Q150 254 98 270 Z"/>' +
    '<rect x="116" y="248" width="68" height="24"/><path d="M94 252 Q150 236 206 252 L188 236 Q150 220 112 236 Z"/>' +
    '<rect x="138" y="222" width="24" height="16"/><path d="M126 224 Q150 208 174 224 L162 208 H138 Z"/></g>');
  // 山东：曲阜孔庙大成殿与银杏
  add('山东', '鲁', '#6b4a30', 'cloud', '<g fill="var(--accent)" fill-opacity=".52">' +
    '<rect x="58" y="342" width="184" height="10" rx="1"/><rect x="84" y="330" width="132" height="12"/><rect x="96" y="302" width="108" height="28"/>' +
    '<path d="M78 306 Q150 284 222 306 L210 290 Q150 272 90 290 Z"/><path d="M96 286 Q150 264 204 286 L194 272 Q150 256 106 272 Z"/>' +
    '<path d="M118 266 Q150 254 182 266 L176 260 Q150 250 124 260 Z"/>' +
    '<g fill="#f1e6cf" fill-opacity=".55"><rect x="104" y="306" width="5" height="24"/><rect x="122" y="306" width="5" height="24"/>' +
    '<rect x="140" y="306" width="5" height="24"/><rect x="158" y="306" width="5" height="24"/><rect x="176" y="306" width="5" height="24"/><rect x="194" y="306" width="5" height="24"/></g></g>' +
    '<g fill="#b08a4a" fill-opacity=".45"><path d="M48 176 q-12 -18 6 -24 q16 8 6 24 q-7 4 -12 0 Z"/><path d="M66 190 q-8 -12 4 -16 q11 5 4 16 q-5 3 -8 0 Z"/></g>');

  // 河南：龙门石窟卢舍那大佛
  add('河南', '豫', '#7a5a2a', 'ridge', '<g fill="var(--accent)" fill-opacity=".46">' +
    '<path d="M84 344 V276 Q150 224 216 276 V344 Z"/></g>' +
    '<g fill="#f4ead4" fill-opacity=".85"><path d="M104 344 V288 Q150 250 196 288 V344 Z"/></g>' +
    '<g fill="var(--accent)" fill-opacity=".55"><circle cx="150" cy="286" r="15"/>' +
    '<path d="M128 344 Q130 310 150 306 Q170 310 172 344 Z"/><ellipse cx="150" cy="347" rx="36" ry="6"/></g>' +
    '<g fill="var(--accent)" fill-opacity=".35"><path d="M56 344 V302 Q62 284 70 302 V344 Z"/><path d="M230 344 V302 Q238 284 244 302 V344 Z"/></g>');

  // 湖北：黄鹤楼
  add('湖北', '鄂', '#3f5f7a', 'wave', '<g fill="var(--accent)" fill-opacity=".52">' +
    '<rect x="80" y="340" width="140" height="8" rx="1"/><path d="M110 340 L116 300 L184 300 L190 340 Z"/>' +
    '<path d="M58 304 Q150 282 242 304 L214 286 Q150 270 86 286 Z"/>' +
    '<rect x="122" y="272" width="56" height="18"/><path d="M88 274 Q150 254 212 274 L192 260 Q150 244 108 260 Z"/>' +
    '<rect x="130" y="248" width="40" height="14"/><path d="M102 250 Q150 232 198 250 L182 238 Q150 222 118 238 Z"/>' +
    '<rect x="138" y="228" width="24" height="12"/><path d="M118 230 Q150 212 182 230 L170 214 Q150 200 130 214 Z"/>' +
    '<rect x="148" y="176" width="4" height="22"/><circle cx="150" cy="174" r="4"/></g>');

  // 湖南：岳阳楼盔顶
  add('湖南', '湘', '#7a3a3a', 'cloud', '<g fill="var(--accent)" fill-opacity=".52">' +
    '<rect x="72" y="340" width="156" height="8" rx="1"/><rect x="96" y="312" width="108" height="28"/>' +
    '<path d="M70 316 Q150 298 230 316 L206 300 Q150 286 94 300 Z"/>' +
    '<rect x="110" y="286" width="80" height="18"/><path d="M88 290 Q150 272 212 290 L194 276 Q150 264 106 276 Z"/>' +
    '<rect x="124" y="260" width="52" height="18"/><path d="M100 264 Q150 246 200 264 L184 250 Q150 240 116 250 Z"/>' +
    '<path d="M112 250 Q118 228 150 222 Q182 228 188 250 Q150 242 112 250 Z"/>' +
    '<rect x="148" y="198" width="4" height="12"/><circle cx="150" cy="198" r="4"/></g>' +
    '<g fill="#f1e6cf" fill-opacity=".5"><rect x="106" y="318" width="5" height="22"/><rect x="126" y="318" width="5" height="22"/><rect x="146" y="318" width="5" height="22"/><rect x="166" y="318" width="5" height="22"/><rect x="186" y="318" width="5" height="22"/></g>');

  // 广东：广州塔
  add('广东', '粤', '#8a3f2f', 'wave', '<g fill="none" stroke="var(--accent)" stroke-opacity=".55" stroke-width="4">' +
    '<path d="M118 342 Q152 286 138 216 Q134 200 136 188"/><path d="M182 342 Q148 286 162 216 Q166 200 164 188"/>' +
    '<path d="M150 188 V158" stroke-width="3"/>' +
    '<g stroke-width="2" stroke-opacity=".34"><path d="M126 318 Q150 312 174 318 M133 288 Q150 282 167 288 M139 258 Q150 252 161 258 M143 230 Q150 226 157 230"/>' +
    '<path d="M132 300 L168 300 M138 270 L162 270 M141 242 L159 242" stroke-opacity=".2"/></g></g>' +
    '<g fill="var(--accent)" fill-opacity=".52"><rect x="92" y="342" width="116" height="6" rx="1"/><circle cx="150" cy="156" r="4"/></g>');

  // 海南：椰风海韵
  add('海南', '琼', '#2f7a6a', 'wave', '<g fill="var(--accent)" fill-opacity=".24"><circle cx="214" cy="200" r="20"/></g>' +
    '<g fill="none" stroke="var(--accent)" stroke-opacity=".58" stroke-width="5" stroke-linecap="round">' +
    '<path d="M118 344 Q124 288 154 248"/><path d="M198 344 Q190 302 166 260"/></g>' +
    '<g fill="var(--accent)" fill-opacity=".52">' +
    '<path d="M154 248 Q112 226 78 244 Q112 246 152 260 Z"/><path d="M154 248 Q196 222 232 240 Q196 242 156 260 Z"/>' +
    '<path d="M154 248 Q126 204 88 198 Q122 216 150 258 Z"/><path d="M154 248 Q184 204 222 200 Q190 216 158 258 Z"/>' +
    '<path d="M154 248 Q150 208 150 184 Q162 214 158 250 Z"/>' +
    '<path d="M166 260 Q196 242 226 252 Q198 252 172 266 Z"/><path d="M166 260 Q144 236 114 234 Q142 246 164 264 Z"/>' +
    '<circle cx="146" cy="255" r="4"/><circle cx="158" cy="253" r="4"/>' +
    '<path d="M62 346 Q150 338 238 346 L238 350 H62 Z"/></g>');

  // 广西：桂林峰林倒影
  add('广西', '桂', '#4a6f4a', 'wave', '<g fill="var(--accent)" fill-opacity=".46">' +
    '<path d="M28 344 Q38 292 56 262 Q70 238 82 262 Q90 290 98 344 Z"/>' +
    '<path d="M100 344 Q112 280 138 232 Q156 202 172 236 Q186 284 198 344 Z"/>' +
    '<path d="M202 344 Q212 300 228 270 Q240 248 250 272 Q258 300 266 344 Z"/></g>' +
    '<g fill="none" stroke="var(--accent)" stroke-opacity=".3" stroke-width="1.5"><path d="M66 338 V296 M148 338 V270 M236 338 V296"/></g>' +
    '<g fill="none" stroke="var(--accent)" stroke-opacity=".38" stroke-width="1.6" stroke-linecap="round"><path d="M44 352 H104 M122 352 H184 M204 352 H258 M72 360 H166"/></g>');
  // 重庆：洪崖洞吊脚楼
  add('重庆', '渝', '#8a3a2a', 'ridge', '<g fill="var(--accent)" fill-opacity=".4"><path d="M26 344 Q70 302 108 318 Q150 292 194 316 Q232 304 274 344 Z"/></g>' +
    '<g fill="var(--accent)" fill-opacity=".56">' +
    '<rect x="62" y="300" width="52" height="30"/><path d="M52 304 Q88 288 124 304 L114 292 H62 Z"/>' +
    '<rect x="70" y="274" width="36" height="22"/><path d="M60 278 Q88 264 116 278 L106 266 H70 Z"/>' +
    '<rect x="186" y="300" width="52" height="30"/><path d="M176 304 Q212 288 248 304 L238 292 H186 Z"/>' +
    '<rect x="106" y="280" width="88" height="52"/><path d="M94 284 Q150 264 206 284 L190 270 H110 Z"/>' +
    '<rect x="118" y="244" width="64" height="30"/><path d="M106 248 Q150 230 194 248 L180 234 H120 Z"/>' +
    '<rect x="132" y="216" width="36" height="24"/><path d="M120 220 Q150 202 180 220 L168 206 H132 Z"/></g>' +
    '<g fill="none" stroke="var(--accent)" stroke-opacity=".55" stroke-width="3"><path d="M68 330 V344 M92 330 V344 M112 332 V344 M188 332 V344 M210 330 V344 M234 330 V344"/></g>' +
    '<g fill="#f1e6cf" fill-opacity=".6"><rect x="78" y="284" width="4" height="6"/><rect x="90" y="284" width="4" height="6"/><rect x="120" y="292" width="5" height="7"/><rect x="134" y="292" width="5" height="7"/><rect x="160" y="292" width="5" height="7"/><rect x="176" y="292" width="5" height="7"/><rect x="200" y="308" width="5" height="7"/><rect x="216" y="308" width="5" height="7"/></g>');

  // 四川：大熊猫与竹
  add('四川', '川', '#3f6a4a', 'ridge', '<g stroke="var(--accent)" stroke-opacity=".5" stroke-width="4" fill="none" stroke-linecap="round">' +
    '<path d="M214 344 V238"/><path d="M214 300 q18 -6 28 -18"/><path d="M214 274 q18 -6 28 -18"/></g>' +
    '<g fill="var(--accent)" fill-opacity=".45"><path d="M242 282 q16 -4 22 8 q-16 2 -22 -8 Z"/><path d="M242 258 q16 -4 22 8 q-16 2 -22 -8 Z"/></g>' +
    '<g fill="var(--accent)" fill-opacity=".55"><ellipse cx="150" cy="322" rx="40" ry="27"/>' +
    '<ellipse cx="116" cy="326" rx="13" ry="21" transform="rotate(26 116 326)"/><ellipse cx="184" cy="326" rx="13" ry="21" transform="rotate(-26 184 326)"/>' +
    '<ellipse cx="130" cy="344" rx="16" ry="10"/><ellipse cx="170" cy="344" rx="16" ry="10"/>' +
    '<circle cx="124" cy="244" r="11"/><circle cx="176" cy="244" r="11"/><circle cx="150" cy="274" r="27"/>' +
    '<ellipse cx="140" cy="274" rx="6" ry="8" transform="rotate(-16 140 274)"/><ellipse cx="160" cy="274" rx="6" ry="8" transform="rotate(16 160 274)"/></g>' +
    '<g fill="#f6efdd" fill-opacity=".78"><ellipse cx="138" cy="274" rx="3.4" ry="4.6"/><ellipse cx="162" cy="274" rx="3.4" ry="4.6"/><ellipse cx="150" cy="287" rx="13" ry="9"/><ellipse cx="150" cy="326" rx="22" ry="17"/></g>' +
    '<g fill="var(--accent)" fill-opacity=".75"><ellipse cx="150" cy="284" rx="5" ry="4"/><ellipse cx="139" cy="274" rx="2.2" ry="3"/><ellipse cx="161" cy="274" rx="2.2" ry="3"/></g>');

  // 贵州：黄果树瀑布
  add('贵州', '贵', '#4a5f6a', 'ridge', '<g fill="var(--accent)" fill-opacity=".48">' +
    '<path d="M28 344 L28 268 Q56 250 84 268 L84 344 Z"/><path d="M216 344 L216 264 Q244 246 272 264 L272 344 Z"/>' +
    '<path d="M74 274 Q150 240 226 274 L226 258 Q150 224 74 258 Z"/></g>' +
    '<g fill="#f6efdd" fill-opacity=".86"><path d="M88 272 Q150 250 212 272 L212 338 Q150 348 88 338 Z"/></g>' +
    '<g stroke="var(--accent)" stroke-opacity=".3" stroke-width="1.6" fill="none"><path d="M104 274 V336 M122 270 V336 M140 268 V336 M160 268 V336 M178 270 V336 M196 274 V336"/></g>' +
    '<g fill="var(--accent)" fill-opacity=".3"><ellipse cx="150" cy="346" rx="86" ry="7"/></g>');

  // 云南：大理崇圣寺三塔
  add('云南', '滇', '#6a4f6c', 'cloud', '<g fill="var(--accent)" fill-opacity=".4"><path d="M24 344 Q78 316 124 326 Q150 306 178 322 Q226 312 276 344 Z"/></g>' +
    '<g fill="var(--accent)" fill-opacity=".55">' +
    '<rect x="132" y="318" width="36" height="10"/><path d="M136 318 V298 H164 V318 Z"/><path d="M130 300 H170 L164 290 H136 Z"/>' +
    '<path d="M140 290 V274 H160 V290 Z"/><path d="M134 276 H166 L159 266 H141 Z"/>' +
    '<path d="M143 266 V252 H157 V266 Z"/><path d="M138 254 H162 L155 244 H145 Z"/><path d="M147 244 V234 H153 V244 Z"/><path d="M150 234 V218" stroke="var(--accent)" stroke-width="2.4" fill="none"/>' +
    '<g><path d="M78 346 V330 H106 V346 Z"/><path d="M76 332 H108 L102 322 H82 Z"/><rect x="86" y="316" width="12" height="8"/><path d="M80 318 H104 L99 310 H85 Z"/><rect x="89" y="302" width="6" height="10"/><path d="M92 302 V290" stroke="var(--accent)" stroke-width="2" fill="none"/>' +
    '<g transform="translate(116 0)"><path d="M78 346 V330 H106 V346 Z"/><path d="M76 332 H108 L102 322 H82 Z"/><rect x="86" y="316" width="12" height="8"/><path d="M80 318 H104 L99 310 H85 Z"/><rect x="89" y="302" width="6" height="10"/><path d="M92 302 V290" stroke="var(--accent)" stroke-width="2" fill="none"/></g></g></g>');

  // 西藏：布达拉宫
  add('西藏', '藏', '#6a4a6a', 'diamond', '<g fill="var(--accent)" fill-opacity=".46">' +
    '<path d="M40 344 L40 306 L84 306 L84 286 L120 286 L120 270 L180 270 L180 286 L216 286 L216 306 L260 306 L260 344 Z"/></g>' +
    '<g fill="var(--accent)" fill-opacity=".6"><rect x="122" y="250" width="56" height="30"/><path d="M114 252 H186 L178 240 H122 Z"/>' +
    '<path d="M136 240 L146 224 L156 240 Z"/><path d="M156 240 L166 222 L176 240 Z"/><circle cx="146" cy="222" r="2.4"/><circle cx="166" cy="220" r="2.4"/></g>' +
    '<g fill="#f6efdd" fill-opacity=".62"><rect x="50" y="320" width="4" height="9"/><rect x="64" y="320" width="4" height="9"/><rect x="96" y="320" width="4" height="9"/><rect x="110" y="320" width="4" height="9"/>' +
    '<rect x="132" y="262" width="4" height="9"/><rect x="148" y="262" width="4" height="9"/><rect x="164" y="262" width="4" height="9"/><rect x="186" y="320" width="4" height="9"/><rect x="200" y="320" width="4" height="9"/><rect x="230" y="320" width="4" height="9"/><rect x="242" y="320" width="4" height="9"/></g>');

  // 陕西：大雁塔
  add('陕西', '陕', '#6a4a2f', 'ridge', '<g fill="var(--accent)" fill-opacity=".54">' +
    '<rect x="104" y="334" width="92" height="10" rx="1"/><rect x="112" y="314" width="76" height="20"/><path d="M108 316 H192 L186 308 H114 Z"/>' +
    '<rect x="120" y="296" width="60" height="18"/><path d="M116 298 H184 L178 290 H122 Z"/><rect x="126" y="278" width="48" height="18"/><path d="M122 280 H178 L172 272 H128 Z"/>' +
    '<rect x="132" y="262" width="36" height="16"/><path d="M128 264 H172 L166 256 H134 Z"/><rect x="137" y="246" width="26" height="16"/><path d="M133 248 H167 L162 240 H138 Z"/>' +
    '<rect x="142" y="230" width="16" height="16"/><path d="M138 232 H162 L157 224 H143 Z"/><path d="M146 224 L150 206 L154 224 Z"/></g>' +
    '<g fill="#f1e6cf" fill-opacity=".45"><rect x="120" y="322" width="5" height="9"/><rect x="134" y="322" width="5" height="9"/><rect x="148" y="322" width="5" height="9"/><rect x="162" y="322" width="5" height="9"/><rect x="176" y="322" width="5" height="9"/></g>');

  // 甘肃：月牙泉与鸣沙山
  add('甘肃', '甘', '#8a6a3a', 'dune', '<g fill="var(--accent)" fill-opacity=".42"><path d="M22 344 Q70 272 130 300 Q170 286 214 292 Q246 296 278 344 Z"/></g>' +
    '<g fill="none" stroke="var(--accent)" stroke-opacity=".28" stroke-width="1.6"><path d="M42 322 Q96 280 150 300 M164 286 Q212 290 256 326"/></g>' +
    '<ellipse cx="112" cy="334" rx="50" ry="14" fill="#f6efdd" fill-opacity=".86"/>' +
    '<circle cx="122" cy="326" r="17" fill="var(--accent)" fill-opacity=".42"/>' +
    '<g fill="var(--accent)" fill-opacity=".56"><rect x="192" y="330" width="46" height="14"/><rect x="200" y="310" width="28" height="20"/>' +
    '<path d="M190 312 Q214 300 238 312 L228 300 H200 Z"/><rect x="206" y="294" width="16" height="16"/><path d="M198 296 Q214 286 230 296 L222 286 H206 Z"/><path d="M210 286 L214 270 L218 286 Z"/></g>');

  // 青海：青海湖雪山与白塔
  add('青海', '青', '#3f6a8a', 'ridge', '<g fill="var(--accent)" fill-opacity=".42">' +
    '<path d="M28 318 L84 240 L112 278 L144 228 L176 282 L204 250 L240 296 L262 318 Z"/></g>' +
    '<g fill="#f6efdd" fill-opacity=".84"><path d="M144 228 L158 254 L150 260 L138 248 Z"/><path d="M84 240 L96 260 L86 264 L78 252 Z"/><path d="M204 250 L218 274 L210 278 L198 268 Z"/></g>' +
    '<g fill="var(--accent)" fill-opacity=".32"><rect x="24" y="318" width="252" height="30" rx="6"/></g>' +
    '<g fill="none" stroke="#f6efdd" stroke-opacity=".5" stroke-width="1.8"><path d="M48 330 H120 M150 336 H232 M72 342 H178"/></g>' +
    '<g fill="var(--accent)" fill-opacity=".56"><rect x="204" y="306" width="30" height="12"/><path d="M208 306 Q219 286 230 306 Z"/><rect x="217" y="276" width="4" height="12"/><circle cx="219" cy="274" r="3"/></g>');
  // 宁夏：西夏王陵与贺兰山
  add('宁夏', '宁', '#7a5a3a', 'dune', '<g fill="var(--accent)" fill-opacity=".32">' +
    '<path d="M20 318 L62 268 L94 290 L130 256 L176 294 L214 272 L256 300 L282 318 Z"/></g>' +
    '<g fill="var(--accent)" fill-opacity=".55"><path d="M116 344 L128 286 L150 262 L172 286 L184 344 Z"/>' +
    '<path d="M58 344 L66 316 L76 302 L86 316 L94 344 Z"/><path d="M204 344 L211 320 L219 308 L227 320 L234 344 Z"/></g>' +
    '<g stroke="#f6efdd" stroke-opacity=".3" stroke-width="1.5" fill="none"><path d="M122 316 H178 M126 302 H174 M131 288 H169"/></g>' +
    '<g fill="none" stroke="var(--accent)" stroke-opacity=".3" stroke-width="1.5"><path d="M40 350 H112 M176 350 H266"/></g>');

  // 新疆：穹顶清真寺与宣礼塔
  add('新疆', '新', '#8a5a3a', 'dune', '<g fill="var(--accent)" fill-opacity=".52">' +
    '<rect x="76" y="306" width="148" height="38"/><path d="M150 242 C 190 252 194 280 194 306 H106 C 106 280 110 252 150 242 Z"/>' +
    '<path d="M150 232 V242" stroke="var(--accent)" stroke-width="2.6" fill="none"/>' +
    '<path d="M146 230 a6.5 6.5 0 1 0 8 0 a5.2 5.2 0 1 1 -8 0 Z"/>' +
    '<rect x="218" y="270" width="14" height="74"/><path d="M213 272 H237 L225 248 Z"/><circle cx="225" cy="244" r="4"/>' +
    '<path d="M138 344 V316 Q150 300 162 316 V344 Z" fill="#f6efdd" fill-opacity=".72"/>' +
    '<g fill="#f6efdd" fill-opacity=".55"><circle cx="92" cy="322" r="4"/><circle cx="112" cy="322" r="4"/><circle cx="188" cy="322" r="4"/><circle cx="208" cy="322" r="4"/></g></g>');

  // 深圳市考：春笋与平安金融中心
  add('深圳市考', '深', '#2f5f7a', 'wave', '<g fill="var(--accent)" fill-opacity=".5">' +
    '<rect x="76" y="344" width="148" height="6" rx="1"/>' +
    '<path d="M158 344 Q166 300 168 250 Q170 216 174 194 Q178 216 180 250 Q182 300 190 344 Z"/>' +
    '<path d="M96 344 L102 240 L110 200 L118 240 L124 344 Z"/>' +
    '<path d="M206 344 L210 292 L218 270 L226 292 L230 344 Z"/>' +
    '<g fill="none" stroke="#f6efdd" stroke-opacity=".35" stroke-width="1.3"><path d="M162 330 H186 M164 312 H184 M166 294 H182 M168 276 H180 M170 258 H178"/></g>' +
    '<g fill="none" stroke="var(--accent)" stroke-width="2.2"><path d="M110 200 V170 M218 270 V244"/></g></g>');

  // 国考：天安门城楼
  add('国考', '国', '#8c2f2a', 'cloud', '<g fill="var(--accent)" fill-opacity=".52">' +
    '<rect x="44" y="296" width="212" height="48"/><rect x="86" y="258" width="128" height="38"/>' +
    '<path d="M62 262 Q150 244 238 262 L218 246 H82 Z"/><rect x="104" y="226" width="92" height="20"/>' +
    '<path d="M70 230 Q150 210 230 230 L206 210 H94 Z"/><rect x="128" y="204" width="44" height="8" rx="2"/>' +
    '<g fill="#f6efdd" fill-opacity=".6"><path d="M76 344 V330 Q84 318 92 330 V344 Z"/><path d="M108 344 V330 Q116 318 124 330 V344 Z"/>' +
    '<path d="M142 344 V330 Q150 318 158 330 V344 Z"/><path d="M176 344 V330 Q184 318 192 330 V344 Z"/><path d="M208 344 V330 Q216 318 224 330 V344 Z"/>' +
    '<rect x="104" y="266" width="6" height="28"/><rect x="122" y="266" width="6" height="28"/><rect x="140" y="266" width="6" height="28"/><rect x="158" y="266" width="6" height="28"/><rect x="176" y="266" width="6" height="28"/><rect x="194" y="266" width="6" height="28"/></g></g>' +
    '<g fill="var(--accent)" fill-opacity=".46"><rect x="30" y="248" width="7" height="96" rx="2"/><path d="M22 262 q12 -10 16 0 q-10 5 -16 0 Z"/><circle cx="33.5" cy="244" r="4"/>' +
    '<rect x="263" y="248" width="7" height="96" rx="2"/><path d="M262 262 q10 -10 16 0 q-8 5 -16 0 Z"/><circle cx="266.5" cy="244" r="4"/></g>');

  Object.keys(PROVINCES).forEach(function (name) { register(name, PROVINCES[name]); });

  window.ZhijinProvinceCovers = { resolve: resolve, svg: svg, regions: Object.keys(PROVINCES) };
})();
