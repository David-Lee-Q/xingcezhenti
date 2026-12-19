import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'dist-demo', 'data');
fs.mkdirSync(output, { recursive: true });

const moduleInfo = [
  ['politics', '政治理论'],
  ['common', '常识判断'],
  ['verbal', '言语理解与表达'],
  ['math', '数量关系'],
  ['logic', '判断推理'],
  ['data', '资料分析'],
];

function question(module, chapter, number, stem, optionTexts, answer, analysis, material = '') {
  return {
    id: `demo-${module}-${number}`,
    number,
    module: moduleInfo.find(([id]) => id === module)[1],
    chapter,
    exam: '知津原创演示题 · 2026',
    year: 2026,
    region: '原创',
    stem,
    options: optionTexts.map((text, index) => ({ label: String.fromCharCode(65 + index), text })),
    answer,
    analysis,
    material,
    source: '知津原创示例，无外部题库内容',
  };
}

const questions = {
  politics: [
    question('politics', '科学决策', 1, '某市在作出重大行政决策前，公开草案并邀请市民、专家参与论证。这一做法最直接体现了行政决策的哪项要求？', ['封闭决策', '公众参与', '事后追责', '层级审批'], 'B', '公开草案并听取市民、专家意见，直接体现了公众参与决策过程，有助于提升决策的科学性与民主性。故正确答案为B。'),
    question('politics', '依法行政', 2, '行政执法人员在执法过程中记录关键环节，有助于明确责任、规范执法行为。（　　）', [], 'A', '本题为判断题。记录执法关键环节能够保留过程信息，为监督与责任追溯提供依据，有助于规范执法行为，故表述正确，选择A“正确”。'),
  ],
  common: [
    question('common', '科技常识', 1, '下列能源中，属于可再生能源的有：', ['太阳能', '风能', '煤炭', '天然气'], 'AB', '本题为多选题。太阳能和风能能够在自然界中持续补充，属于可再生能源；煤炭和天然气属于化石能源，短期内不可再生。故正确答案为AB。'),
    question('common', '科技常识', 2, '光纤通信能够让光信号在细长纤维中向前传播，主要利用了什么物理现象？', ['光的折射', '光的色散', '光的全反射', '光的干涉'], 'C', '光纤利用光在纤维内部的全反射，使光信号沿纤维传播并减少逸出。折射、色散和干涉都不是光纤传导信号的主要原理。故正确答案为C。'),
  ],
  verbal: [
    question('verbal', '逻辑填空', 1, '城市更新不是对旧街区的简单涂抹，也不是对历史肌理的________。只有尊重居民的生活习惯，保留街巷中沉淀的记忆，新空间才能真正融入城市、________。', ['割裂　焕发生机', '延续　彰显个性', '记录　传承文脉', '复刻　承载历史'], 'A', '第一空，根据“不是对旧街区的简单涂抹”和“尊重历史记忆”的语境，应体现对历史肌理的破坏，“割裂”恰当。第二空，新空间融入城市并获得新的活力，“焕发生机”搭配自然。故正确答案为A。'),
    question('verbal', '中心理解', 2, '阅读工具可以帮助我们快速标记、归档和检索信息，但工具并不会自动带来理解。真正决定阅读质量的，仍然是读者能否主动提出问题、建立联系，并在复盘中修正自己的认识。这段文字主要强调：', ['阅读工具已经取代传统阅读', '信息归档比阅读内容更重要', '阅读质量取决于工具与主动思考的结合，尤其不能忽视思考', '只有放弃工具才能提升理解能力'], 'C', '文段先肯定工具的作用，随后通过“但”强调工具不会自动带来理解，并指出主动提问、建立联系和复盘的重要性。C项准确概括转折后的重点，且没有否定工具价值。故正确答案为C。'),
  ],
  math: [
    question('math', '利润问题', 1, '某商品按每件120元出售，每天售出m件。若降价10%，日销量提高50%，单日利润与降价前相同，则该商品成本为多少元/件？', ['72', '80', '84', '90'], 'C', '设成本为x元/件。降价前单件利润为120-x；降价后售价为120×90%=108元，销量为1.5m。根据总利润不变，可列式：(120-x)m=(108-x)×1.5m。化简得120-x=162-1.5x，解得x=84。故正确答案为C。'),
    question('math', '工程问题', 2, '一项工作，甲单独完成需要12天，乙单独完成需要18天。两人合作3天后甲离开，剩余工作由乙单独完成，还需要多少天？', ['9', '10', '10.5', '12'], 'C', '甲、乙每天分别完成总工作的1/12和1/18，合作效率为5/36。合作3天完成5/12，剩余7/12。乙单独完成剩余工作需要(7/12)÷(1/18)=10.5天。故正确答案为C。'),
  ],
  logic: [
    question('logic', '翻译推理', 1, '只有完成信息登记，才能参加线下活动。已知小王参加了线下活动，由此可以推出：', ['小王没有完成信息登记', '小王完成了信息登记', '完成信息登记的人一定都参加了活动', '未参加活动的人都没有登记'], 'B', '“只有完成信息登记，才能参加活动”可翻译为：参加活动→完成登记。小王参加了活动，根据肯定前件即可推出小王完成了信息登记。完成登记只是必要条件，不能反推一定参加活动。故正确答案为B。'),
    question('logic', '定义判断', 2, '“即时反馈”是指学习者在完成一项任务后，能够迅速获得关于任务结果的明确信息。下列属于即时反馈的是：', ['月末收到本月学习总评', '答题后立即显示正确答案与解析', '学期末收到教师统一评语', '考试前浏览教材目录'], 'B', '定义的关键信息是“完成任务后”“迅速获得”“结果明确”。B项在答题后立即提供答案和解析，三个条件均满足。A、C反馈周期较长，D没有任务结果反馈。故正确答案为B。'),
  ],
};

const material = '<p>2025年，某市数字阅读用户达到120万人，比上年增长20%。其中，青年用户为54万人，比上年增长12.5%。全市数字阅读人均阅读量为18本，比上年增加2本。</p>';
questions.data = [
  question('data', '基期量', 1, '2024年，该市数字阅读用户约为多少万人？', ['80', '96', '100', '104'], 'C', '根据材料，2025年用户为120万人，同比增长20%。基期量=现期量÷（1+增长率）=120÷1.2=100万人。故正确答案为C。', material),
  question('data', '现期比重', 2, '2025年，该市青年数字阅读用户占全部数字阅读用户的比重为：', ['40%', '42%', '45%', '48%'], 'C', '根据材料，青年用户为54万人，全部用户为120万人。所求比重=54÷120×100%=45%。故正确答案为C。', material),
];

const modules = moduleInfo.map(([id, name]) => {
  const items = questions[id];
  fs.writeFileSync(path.join(output, `questions-${id}.json`), `${JSON.stringify(items, null, 2)}\n`);
  const chapters = [...new Set(items.map((item) => item.chapter))].map((chapter) => ({ name: chapter, count: items.filter((item) => item.chapter === chapter).length }));
  return { id, name, dir: '原创演示', total: items.length, paperCount: 1, file: `questions-${id}.json`, chapters, years: [2026] };
});

const catalog = { demo: true, generatedAt: new Date().toISOString(), total: modules.reduce((sum, module) => sum + module.total, 0), modules };
fs.writeFileSync(path.join(output, 'catalog.json'), `${JSON.stringify(catalog, null, 2)}\n`);
console.log(`公开演示数据已生成：${catalog.total} 道原创题，未包含完整真题或外部题目图片。`);
