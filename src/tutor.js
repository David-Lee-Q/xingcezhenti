const cleanText = (value = '') => value
  .replace(/<img[^>]*>/g, '［公式／图表］')
  .replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/&gt;/g, '>')
  .replace(/&lt;/g, '<')
  .replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ')
  .trim();

const escapeHtml = (value = '') => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#039;');

const sentencesOf = (value) => cleanText(value)
  .replace(/故正确答案为[A-Z]+。?/g, '')
  .match(/[^。！？]+[。！？]?/g)?.map((item) => item.trim()).filter(Boolean) || [];

const boundaries = {
  '言语理解与表达': '不能只看词语是否眼熟。若尚未核对搭配对象、语义轻重和上下文逻辑，不宜直接凭语感入选。',
  '数量关系': '公式成立前要核对单位、总量和限制条件；选项接近或条件有整除限制时，不能只做粗略估算。',
  '资料分析': '现期量替代基期量只适合部分快速比较；增速接近或要求精确值时，应回到原始数据列式。',
  '判断推理': '不能把“可能”当成“必然”，也不能把日常因果直接等同于逻辑加强或削弱。',
  '常识判断': '记忆结论要同时核对主体、时间与适用范围；过于绝对的表述需要回到题干情境判断。',
  '政治理论': '理论表述要核对原始语境与具体指向，不能脱离题干材料只凭关键词机械匹配。',
};

const triggers = {
  '言语理解与表达': '出现“最恰当”“主要说明”“意在强调”等设问时，先判断题型，再寻找语境对应或文段重点。',
  '数量关系': '出现比例、倍数、平均值或“至少”等限制时，先找不变量，再决定方程、比例或代入排除。',
  '资料分析': '出现“同比”“占比”“增长量”“多少倍”时，先确认时间与统计口径，再匹配增长、比重或平均数模型。',
  '判断推理': '出现“由此推出”“最能加强／削弱”或图形规律设问时，先分清论证、翻译推理与规律识别。',
  '常识判断': '遇到政策、科技、人文或法律表述时，先定位知识领域，再逐项核验主体和时间。',
  '政治理论': '遇到理论论断与材料结合题，先抓取核心概念，再判断选项是否准确复述并能解释材料。',
};

export function distillQuestion(question) {
  if (!question) return null;
  const sentences = sentencesOf(question.analysis);
  const evidence = sentences.filter((sentence) => /根据|可知|定位|结合|由题意|题干/.test(sentence)).slice(0, 3);
  const reasoning = (evidence.length ? evidence : sentences.slice(0, 3)).slice(0, 3);
  const methodTwo = cleanText(question.analysis).match(/方法二[：:](.*?)(?:故正确答案|$)/)?.[1];
  const fastSentence = sentences.find((sentence) => /口诀|代入排除|观察选项|最快|倍数|尾数|估算/.test(sentence));
  const fastest = cleanText(methodTwo || fastSentence || reasoning[reasoning.length - 1] || '先识别题型，再用选项反向验证。').slice(0, 280);
  const pitfalls = sentences.filter((sentence) => /排除|不符|错误|不能|注意|易错/.test(sentence)).slice(0, 2);
  const questionSentence = cleanText(question.stem).split(/[？?。]/).filter(Boolean).pop() || '';
  return {
    r: question.chapter,
    i: `识别为「${question.module} · ${question.chapter}」。${triggers[question.module] || '先读设问，再提取题干条件。'}`,
    a2: questionSentence ? `典型问法：“${questionSentence.slice(0, 70)}？”` : '先读设问，确认题目要求的判断方向。',
    e: reasoning.length ? reasoning : ['官方解析未提供可拆分的文字步骤，请结合原题与图表核对。'],
    fastest,
    b: boundaries[question.module] || '方法使用前要先核对题干条件，不能脱离材料机械套用。',
    pitfalls: pitfalls.length ? pitfalls : ['不要跳过设问中的否定词、范围词与时间限制。'],
    source: `${question.exam} · 第 ${question.number} 题 · qid ${question.id}`,
  };
}

function distillationHtml(question) {
  const card = distillQuestion(question);
  const steps = card.e.map((step, index) => `<li><span>${index + 1}</span><p>${escapeHtml(step)}</p></li>`).join('');
  return `<div class="tutor-message-label">RIA++ 单题蒸馏 · 官方答案 ${escapeHtml(question.answer)}</div>
    <p>我先把这道题拆成可调用的考点卡，不只告诉你选什么。</p>
    <div class="distill-block"><b>R / I · 考点与触发</b><p>${escapeHtml(card.i)}</p><small>${escapeHtml(card.a2)}</small></div>
    <div class="distill-block"><b>E · 推理链</b><ol class="reasoning-list">${steps}</ol></div>
    <div class="distill-block fast-block"><b>考场最快解法</b><p>${escapeHtml(card.fastest)}</p></div>
    <div class="distill-block boundary-block"><b>B · 适用边界</b><p>${escapeHtml(card.b)}</p><small>易错提醒：${escapeHtml(card.pitfalls.join(' '))}</small></div>
    <div class="tutor-source">原题溯源 · ${escapeHtml(card.source)}</div>`;
}

function statsSummary(answers, modules) {
  const records = Object.values(answers);
  if (!records.length) return '你还没有答题记录。先完成 10 题，我就能按模块识别正确率与耗时短板。';
  const accuracy = Math.round(records.filter((item) => item.correct).length / records.length * 100);
  const stats = modules.map((module) => {
    const items = records.filter((item) => item.moduleId === module.id);
    return { ...module, count: items.length, accuracy: items.length ? Math.round(items.filter((item) => item.correct).length / items.length * 100) : 0 };
  }).filter((item) => item.count > 0);
  const weakest = [...stats].sort((a, b) => a.accuracy - b.accuracy)[0];
  return `目前共练 ${records.length} 题，整体正确率 ${accuracy}%。${weakest ? `现阶段优先关注「${weakest.name}」，已练 ${weakest.count} 题，正确率 ${weakest.accuracy}%。建议先复盘错题中的考点定位，再做一组同类题验证。` : ''}`;
}

export function buildTutorReply(query, context) {
  const text = query.trim();
  const { question, answers = {}, modules = [], tasks = [], today = '' } = context;
  if (/计划|安排|任务|复习/.test(text)) {
    const todayTasks = tasks.filter((task) => task.date === today && !task.done);
    return `<p>${todayTasks.length ? `今天还有 <b>${todayTasks.length} 项</b>待完成：` : '今天的计划已经清空，可以安排一组轻量复习。'}</p>
      ${todayTasks.length ? `<ul class="tutor-task-list">${todayTasks.slice(0, 4).map((task) => `<li><span>${escapeHtml(task.time || '待定')}</span>${escapeHtml(task.title)}</li>`).join('')}</ul>` : ''}
      <div class="distill-block fast-block"><b>小津建议</b><p>优先完成一组 15–20 题的专项练习，再用 5 分钟复盘错题。任务不在于堆满，而在于每组都留下可复用的方法。</p></div>`;
  }
  if (/统计|正确率|薄弱|评估|进度|成绩/.test(text)) {
    return `<div class="tutor-message-label">学习数据诊断</div><p>${escapeHtml(statsSummary(answers, modules))}</p><p>样本较少时，评估只用于安排复习，不代表稳定能力水平。</p>`;
  }
  if (question && /这题|当前|解析|为什么|怎么|思路|答案|考点|错/.test(text)) {
    return distillationHtml(question);
  }
  const cachedQuestions = context.cachedQuestions || [];
  const keywords = text.replace(/[，。！？、\s]/g, '').match(/[\u4e00-\u9fa5]{2,4}|[A-Za-z0-9]+/g) || [];
  const matched = cachedQuestions.find((item) => keywords.some((keyword) => `${item.chapter}${cleanText(item.stem)}`.includes(keyword)));
  if (matched) return `<p>我在当前章节找到一道相关真题（${escapeHtml(matched.chapter)}），用它来说明：</p>${distillationHtml(matched)}`;
  return `<p>我可以围绕当前题库做三类事：</p><ul class="tutor-capabilities"><li><b>拆题</b>：按考点、推理链、最快解法与适用边界讲解。</li><li><b>诊断</b>：结合你的答题记录寻找薄弱模块。</li><li><b>规划</b>：根据今日待办安排复盘顺序。</li></ul><p>打开一道题后问我“这题怎么做”，回答会附上原题来源。你也可以直接问“我的薄弱点是什么”。</p>`;
}

export function initialTutorMessage() {
  return `<div class="tutor-welcome"><b>我是小津，你的行测答疑老师。</b><p>我会把真题蒸馏成「考点 → 推理 → 快解 → 边界」，每一步都能回到原题解析。</p></div>`;
}

export { escapeHtml, cleanText };
