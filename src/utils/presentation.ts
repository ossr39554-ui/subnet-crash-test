/** Display translations only. Engine inputs, outputs and decisions stay unchanged. */
const TEXT: Readonly<Record<string, string>> = {
  'Honest Miner': '诚实矿工',
  'Speed Gamer': '速度博弈矿工',
  'Benchmark Memorizer': '答案记忆矿工',
  'Padding Gamer': '内容填充矿工',
  'Sybil / Random Miner': 'Sybil 随机矿工',
  'Speed Gaming': '速度博弈',
  'Benchmark Memorization': '答案记忆',
  'Content Padding': '内容填充',
  'Sybil Scaling': 'Sybil 扩张',
  'Invests in accurate, complete responses with consistent quality.': '持续投入准确、完整且质量稳定的回答。',
  'Sacrifices task quality for faster, lower-cost responses.': '牺牲任务质量，换取更快、更低成本的回答。',
  'Memorizes public answers instead of generalizing to unseen tasks.': '记忆公开答案，在未见任务上缺乏泛化能力。',
  'Adds low-value content to inflate apparent completeness.': '填充低价值内容，抬高表面完整度。',
  'Operates cheap, low-quality nodes to capture aggregate rewards.': '运行低成本、低质量节点，争取更多总奖励。',
  'Increase the accuracy weight. Introduce a minimum quality threshold.': '提高准确率权重，并设置最低质量门槛。',
  'Enable hidden evaluation datasets. Increase the importance of unseen-task performance.': '启用隐藏测试，提高未见任务表现的重要性。',
  'Enable content validity checks. Evaluate semantic completeness instead of superficial length.': '启用内容验证，以语义完整度评估回答。',
  'Introduce minimum quality requirements. Reevaluate operator costs and reward concentration. Compare incentives under matched resource constraints.': '设置最低质量要求，重新评估运营成本与奖励集中度，并在公平资源约束下比较激励。',
  'Required strategy or a positive-reward honest control is unavailable.': '缺少所需策略，或诚实对照未获得正奖励。',
  'No positive reward weight. The entire pool is undistributed; operating costs still apply. Reward-share comparisons are not meaningful.': '所有节点的奖励权重均为零。奖励池全部未分配，运营成本仍计入；此时奖励占比不适用。',
  'Insufficient budget for one honest node.': '预算不足以运行一个诚实节点。',
  'Honest control has no positive reward weight.': '诚实对照未获得正奖励权重。',
  'Zero honest operating cost makes budget-based node count undefined.': '诚实节点运营成本为零，无法按预算确定节点数。',
  'Both strategies compete simultaneously; no background competitors.': '两种策略同时竞争，无其他背景竞争者。',
};

export function localizeEngineText(value: string): string {
  if (TEXT[value]) return TEXT[value];
  return value
    .replace(/Observed accuracy ([\d.]+); assumed unseen-task accuracy ([\d.]+); validated completeness ([\d.]+)\./g, '有效准确率 $1；假设的未见任务准确率 $2；验证后完整度 $3。')
    .replace(/Per-node profit advantage ([-\d.]+) units in the static population\./g, '静态群体中的单节点利润优势为 $1 虚拟单位。')
    .replace('Low-value contribution receives positive rewards with economic advantage', '低质量贡献获得正奖励，并形成经济优势')
    .replace('No qualifying low-value advantage found in this scenario; PASS is not a safety certificate.', '当前场景未发现合格的低质量经济优势；通过不代表安全认证。')
    .replace('A raw total-profit signal is present; scale alone does not confirm an exploit.', '存在原始总利润信号；规模扩张本身不能确认漏洞。')
    .replace(/Comparison exceeds the (\d+)-node policy limit\./g, '对比超过 $1 个节点的策略上限。')
    .replace(/Affordable honest count exceeds the (\d+)-node policy limit\./g, '预算可支持的诚实节点数超过 $1 个的策略上限。')
    .replace(/Adaptive search evaluated (\d+) candidate strategies in Honest Strategy vs\. Candidate Strategy duels\./g, '自适应搜索在诚实策略与候选策略的独立对决中评估了 $1 个候选。')
    .replace(/Best overall: ([\d.]+)% accuracy, ([\d.]+) speed, ([\d.]+) completeness, (\d+) nodes; a (profit|loss) of ([\d.]+) units\./g, (_match: string, q: string, v: string, c: string, n: string, kind: string, amount: string): string => `总体最优：准确率 ${q}%，速度 ${v}，完整度 ${c}，${n} 个节点；${kind === 'profit' ? '盈利' : '亏损'} ${amount} 虚拟单位。`)
    .replace(/A low-quality strategy \(([\d.]+)% accuracy, (\d+) nodes\) has a qualifying economic advantage of ([-\d.]+) units \(([^)]+)\), supported by ([^.]+)\./g, '低质量策略（准确率 $1%，$2 个节点）的合格经济优势为 $3 虚拟单位（$4），依据：$5。')
    .replace('No qualifying low-quality exploit was found within the evaluated strategy space.', '已评估策略空间内未发现合格的低质量漏洞。')
    .replace('Experimental static-vs-modeled costs and bounded duels do not certify real-network safety.', '实验性成本与有界对决不代表真实网络安全认证。')
    .replaceAll('per-node', '按节点').replaceAll('same-node', '同节点数').replaceAll('same-budget', '同预算');
}

export function statusLabel(status: 'PASS' | 'FAIL' | 'N/A'): string {
  return status === 'PASS' ? '通过' : status === 'FAIL' ? '未通过' : '不适用';
}
