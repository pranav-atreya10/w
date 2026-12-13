import { toolAuthorized } from './_lib/auth.js';

async function gql(query, variables = {}) {
  const r = await fetch('https://api.linear.app/graphql', {
    method: 'POST',
    headers: { Authorization: process.env.LINEAR_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables })
  });
  const j = await r.json();
  if (j.errors?.length) throw new Error(j.errors[0].message);
  return j.data;
}

const slim = (i) => ({
  id: i.identifier,
  title: i.title,
  due: i.dueDate || null,
  status: i.state?.name,
  labels: i.labels?.nodes?.map((l) => l.name) || []
});
const ISSUE = 'identifier title dueDate state { name } labels { nodes { name } }';

async function myTeam() {
  const d = await gql('{ viewer { id teams(first: 1) { nodes { id } } } }');
  return { userId: d.viewer.id, teamId: d.viewer.teams.nodes[0]?.id };
}

async function labelId(teamId, name) {
  const d = await gql(
    'query($n:String!){ issueLabels(filter:{ name:{ eqIgnoreCase:$n } }, first: 5){ nodes { id team { id } } } }',
    { n: name }
  );
  const hit = d.issueLabels.nodes.find((l) => !l.team || l.team.id === teamId);
  if (hit) return hit.id;
  const c = await gql('mutation($i:IssueLabelCreateInput!){ issueLabelCreate(input:$i){ issueLabel { id } } }', {
    i: { name, teamId }
  });
  return c.issueLabelCreate.issueLabel.id;
}

async function list({ search }) {
  const filter = { assignee: { isMe: { eq: true } }, state: { type: { nin: ['completed', 'canceled'] } } };
  if (search) filter.title = { containsIgnoreCase: search };
  const d = await gql(
    `query($f:IssueFilter){ issues(filter:$f, first: 30, orderBy: updatedAt){ nodes { ${ISSUE} } } }`,
    { f: filter }
  );
  const items = d.issues.nodes.map(slim).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
  return { count: items.length, tasks: items.slice(0, 12) };
}

async function create({ title, due, label, notes }) {
  if (!title) throw new Error('Missing title');
  const { userId, teamId } = await myTeam();
  const input = { title, teamId, assigneeId: userId };
  if (due) input.dueDate = due;
  if (notes) input.description = notes;
  if (label) input.labelIds = [await labelId(teamId, label)];
  const d = await gql(`mutation($i:IssueCreateInput!){ issueCreate(input:$i){ issue { ${ISSUE} } } }`, { i: input });
  return { created: slim(d.issueCreate.issue) };
}

async function update({ task, done, due, title }) {
  if (!task) throw new Error('Missing task id or title');
  let issueId = task;
  if (!/^[A-Z]+-\d+$/i.test(task)) {
    const hits = (await list({ search: task })).tasks;
    if (hits.length !== 1) return { error: hits.length ? 'More than one task matches; ask which one.' : 'No open task matches that.', matches: hits };
    issueId = hits[0].id;
  }
  const input = {};
  if (title) input.title = title;
  if (due) input.dueDate = due;
  if (done) {
    const d = await gql(
      'query($id:String!){ issue(id:$id){ team { states(filter:{ type:{ eq:"completed" } }){ nodes { id } } } } }',
      { id: issueId }
    );
    input.stateId = d.issue.team.states.nodes[0]?.id;
  }
  const d = await gql(`mutation($id:String!,$i:IssueUpdateInput!){ issueUpdate(id:$id, input:$i){ issue { ${ISSUE} } } }`, {
    id: issueId,
    i: input
  });
  return { updated: slim(d.issueUpdate.issue) };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!toolAuthorized(req)) return res.status(401).json({ error: 'Unauthorized' });
  const { action, ...args } = req.body || {};
  try {
    const fn = { list, create, update }[action];
    if (!fn) return res.status(400).json({ error: 'Unknown action' });
    return res.status(200).json(await fn(args));
  } catch (e) {
    return res.status(200).json({ error: e.message });
  }
}
